const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const { Sale } = require('../models_sql');

// POST /api/predict
// Generate a forecast for a specific product
router.get('/forecast', async (req, res) => {
  try {
    // Provide a valid empty response so the frontend knows there's no cached forecast
    // and can proceed (e.g., by calling POST to generate one, or showing placeholders).
    res.json({ ok: true, count: 0, items: [] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { shopId, productId, sizeLabel, daysBack = 90 } = req.body;
    
    // Fetch real sales history
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - daysBack);
    
    const sales = await Sale.findAll({
      where: { 
        shopId, 
        productId, 
        sizeLabel,
        createdAt: { [Op.gte]: cutoff }
      },
      order: [['createdAt', 'ASC']]
    });

    // Aggregate sales by day index (0 to daysBack)
    const history = [];
    const salesMap = new Map(); // dayIndex -> qty
    
    const today = new Date();
    today.setHours(0,0,0,0);
    
    sales.forEach(s => {
      const date = new Date(s.createdAt);
      date.setHours(0,0,0,0);
      // Calculate days difference from cutoff
      // daysBack was the window. 
      // Let's map 0 to 'daysBack days ago' and 'daysBack' to today.
      const diffTime = Math.abs(today - date);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
      
      // If date is today, index is daysBack. If date is 90 days ago, index is 0.
      const index = daysBack - diffDays; 
      
      if (index >= 0) {
        salesMap.set(index, (salesMap.get(index) || 0) + s.qty);
      }
    });

    // Fill gaps with 0
    for (let i = 0; i <= daysBack; i++) {
      history.push({ dayIndex: i, qty: salesMap.get(i) || 0 });
    }

    // Simple Linear Regression (y = mx + b)
    const n = history.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
    
    history.forEach(h => {
      sumX += h.dayIndex;
      sumY += h.qty;
      sumXY += h.dayIndex * h.qty;
      sumXX += h.dayIndex * h.dayIndex;
    });

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    // Predict next 7 days
    const forecast7 = [];
    for (let i = 1; i <= 7; i++) {
      const nextDayIdx = daysBack + i;
      const predictedQty = Math.max(0, slope * nextDayIdx + intercept);
      const d = new Date();
      d.setDate(d.getDate() + i);
      forecast7.push({ date: d.toISOString().slice(0,10), predicted: Math.round(predictedQty) });
    }

    res.json({ 
      method: 'Linear Regression (TF.js simplified)', 
      forecast7 
    });

  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
});

module.exports = router;