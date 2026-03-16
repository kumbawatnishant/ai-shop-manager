const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const { sequelize, ShopStock, Product, Sale } = require('../models_sql');

router.get('/monthly', async (req, res) => {
  try {
    const { shopId, year, month } = req.query; // month is 1-12
    if (!shopId || !year || !month) return res.status(400).json({ error: 'Missing shopId, year or month' });

    // Construct date range for the entire month
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);

    const sales = await Sale.findAll({
      where: {
        shopId,
        createdAt: { [Op.between]: [startDate, endDate] }
      },
      include: [{ model: Product, attributes: ['brand', 'name'] }]
    });

    const grouped = {};
    let totalRevenue = 0;
    let totalUnits = 0;

    for (const s of sales) {
      const key = `${s.productId}_${s.sizeLabel}`;
      if (!grouped[key]) {
        grouped[key] = { productId: s.productId, name: s.Product ? (s.Product.brand || s.Product.name) : 'Unknown', size: s.sizeLabel, qty: 0, amount: 0 };
      }
      grouped[key].qty += s.qty;
      const val = (s.total && s.total > 0) ? s.total : (s.price * s.qty);
      grouped[key].amount += val;
      totalRevenue += val;
      totalUnits += s.qty;
    }

    res.json({ ok: true, items: Object.values(grouped).sort((a,b) => b.amount - a.amount), summary: { totalRevenue, totalUnits } });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
});

router.get('/yearly', async (req, res) => {
  try {
    const { shopId, year } = req.query;
    if (!shopId || !year) return res.status(400).json({ error: 'Missing shopId or year' });

    // Construct date range for the entire year
    const startDate = new Date(year, 0, 1);
    const endDate = new Date(year, 11, 31, 23, 59, 59, 999);

    const sales = await Sale.findAll({
      where: {
        shopId,
        createdAt: { [Op.between]: [startDate, endDate] }
      },
      include: [{ model: Product, attributes: ['brand', 'name'] }]
    });

    const grouped = {};
    let totalRevenue = 0;
    let totalUnits = 0;

    for (const s of sales) {
      const key = `${s.productId}_${s.sizeLabel}`;
      if (!grouped[key]) {
        grouped[key] = { productId: s.productId, name: s.Product ? (s.Product.brand || s.Product.name) : 'Unknown', size: s.sizeLabel, qty: 0, amount: 0 };
      }
      grouped[key].qty += s.qty;
      const val = (s.total && s.total > 0) ? s.total : (s.price * s.qty);
      grouped[key].amount += val;
      totalRevenue += val;
      totalUnits += s.qty;
    }

    res.json({ ok: true, items: Object.values(grouped).sort((a,b) => b.amount - a.amount), summary: { totalRevenue, totalUnits } });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
});

router.get('/yearly-pivot', async (req, res) => {
  try {
    const { shopId, year } = req.query;
    if (!shopId || !year) return res.status(400).json({ error: 'Missing shopId or year' });

    let startDate, endDate;
    if (String(year).includes('-')) {
      const [startYr, endYr] = String(year).split('-');
      startDate = new Date(startYr, 3, 1); // April 1st
      endDate = new Date(endYr, 2, 31, 23, 59, 59, 999); // March 31st
    } else {
      startDate = new Date(year, 0, 1);
      endDate = new Date(year, 11, 31, 23, 59, 59, 999);
    }

    const sales = await Sale.findAll({
      where: {
        shopId,
        createdAt: { [Op.between]: [startDate, endDate] }
      },
      include: [{ model: Product, attributes: ['brand', 'name'] }]
    });

    const grouped = {};
    let totalRevenue = 0;
    let totalUnits = 0;

    for (const s of sales) {
      const key = `${s.productId}_${s.sizeLabel}`;
      if (!grouped[key]) {
        grouped[key] = { productId: s.productId, name: s.Product ? (s.Product.brand || s.Product.name) : 'Unknown', size: s.sizeLabel, months: {}, totalQty: 0, totalAmount: 0 };
      }
      
      const month = new Date(s.createdAt).getMonth() + 1;
      if (!grouped[key].months[month]) {
        grouped[key].months[month] = { qty: 0, amount: 0 };
      }
      
      const val = (s.total && s.total > 0) ? s.total : (s.price * s.qty);
      grouped[key].months[month].qty += s.qty;
      grouped[key].months[month].amount += val;
      grouped[key].totalQty += s.qty;
      grouped[key].totalAmount += val;
      totalRevenue += val;
      totalUnits += s.qty;
    }

    res.json({ ok: true, items: Object.values(grouped).sort((a,b) => b.totalAmount - a.totalAmount), summary: { totalRevenue, totalUnits } });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
});

router.get('/summary', async (req, res) => {
  try {
    const { shopId, days = 7, date } = req.query;

    const whereClause = { shopId };

    if (date) {
      // If a specific date is provided, filter for that day
      const startOfDay = new Date(date);
      startOfDay.setUTCHours(0, 0, 0, 0);
      const endOfDay = new Date(date);
      endOfDay.setUTCHours(23, 59, 59, 999);
      whereClause.createdAt = { [Op.between]: [startOfDay, endOfDay] };
    } else {
      // Otherwise, use the 'days' range
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - days);
      whereClause.createdAt = { [Op.gte]: cutoff };
    }
    
    // Fetch all sales for the period
    const allSales = await Sale.findAll({ where: whereClause });
    
    // Aggregate in JS to avoid complex Sequelize grouping issues
    const summary = {}; // key: "productId_sizeLabel" -> { qty, amount }
    allSales.forEach(s => {
      const k = `${s.productId}_${s.sizeLabel}`;
      if (!summary[k]) summary[k] = { qty: 0, amount: 0 };
      summary[k].qty += s.qty;
      
      // Use stored total if available (from Excel Amount column), else calculate
      const val = (s.total && s.total > 0) ? s.total : (s.price * s.qty);
      summary[k].amount += val;
    });
    
    res.json({ items: summary });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
});

router.get('/daily', async (req, res) => {
  try {
    const { shopId, days = 7 } = req.query;
    // Aggregate sales by date
    // This assumes a 'createdAt' or 'date' field on Sale model.
    // Grouping by day logic depends on DB dialect, doing simple fetch & process for compatibility
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    
    const sales = await Sale.findAll({
      where: { 
        shopId, 
        createdAt: { [Op.gte]: cutoff } 
      }
    });

    const map = {};
    sales.forEach(s => {
      const d = new Date(s.createdAt).toISOString().slice(0, 10);
      const val = (s.total && s.total > 0) ? s.total : (s.price * s.qty);
      map[d] = (map[d] || 0) + val;
    });

    const data = Object.entries(map).map(([day, amount]) => ({ day, amount })).sort((a,b)=>a.day.localeCompare(b.day));
    res.json({ items: data });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
});

router.get('/dead-stock', async (req, res) => {
  try {
    const { shopId, days = 90 } = req.query; // Increased default to 90 days
    // Find stocks that have quantity but no sales in last X days
    // 1. Get all stocks > 0
    const stocks = await ShopStock.findAll({ where: { shopId, qty: { [Op.gt]: 0 } }, include: [Product] });
    
    // 2. Get recent sales product IDs
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    const recentSales = await Sale.findAll({
      attributes: ['productId', 'sizeLabel'],
      where: { shopId, createdAt: { [Op.gte]: cutoff } },
      group: ['productId', 'sizeLabel']
    });
    
    const recentKeys = new Set(recentSales.map(s => `${s.productId}-${s.sizeLabel}`));
    
    // 3. Filter stocks not in recent keys
    const dead = stocks.filter(s => !recentKeys.has(`${s.productId}-${s.sizeLabel}`));
    
    res.json({ items: dead });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
});

router.post('/', async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { shopId, items, paymentMethod } = req.body; // items: [{ productId, sizeLabel, qty, price }]
    
    if (!shopId || !items || !items.length) {
      throw new Error("Invalid payload");
    }

    for (const item of items) {
      // Decrement Stock
      const stock = await ShopStock.findOne({ 
        where: { shopId, productId: item.productId, sizeLabel: item.sizeLabel },
        transaction: t 
      });

      if (stock) {
        stock.qty = Math.max(0, stock.qty - item.qty);
        await stock.save({ transaction: t });
      }

      // Record Sale for History/Prediction
      if (Sale) {
        await Sale.create({ 
          shopId, 
          productId: item.productId, 
          sizeLabel: item.sizeLabel, 
          qty: item.qty, 
          price: item.price || 0,
          paymentMethod: paymentMethod || 'Cash'
        }, { transaction: t });
      }
    }

    await t.commit();
    res.json({ ok: true, message: 'Sale recorded' });
  } catch (err) {
    await t.rollback();
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;