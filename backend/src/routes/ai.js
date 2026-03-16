const express = require('express');
const router = express.Router();
const { Sale, Product, ShopStock } = require('../models_sql');
const { Op } = require('sequelize');
const { OpenAI } = require('openai');

// Use Groq API which is compatible with the OpenAI SDK structure
const groq = new OpenAI({
  apiKey: process.env.GROQ_API_KEY || 'dummy',
  baseURL: "https://api.groq.com/openai/v1"
});

router.get('/predict-stock', async (req, res) => {
  try {
    const { shopId } = req.query;
    
    // 1. Fetch current stock
    const stocks = await ShopStock.findAll({
      where: { shopId },
      include: [{ model: Product }]
    });

    // 2. Fetch sales from the last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentSales = await Sale.findAll({
      where: { shopId, createdAt: { [Op.gte]: thirtyDaysAgo } },
      include: [{ model: Product, attributes: ['name'] }]
    });

    // 3. Fetch sales from the exact same period last year
    const lastYearStart = new Date(thirtyDaysAgo);
    lastYearStart.setFullYear(lastYearStart.getFullYear() - 1);
    const lastYearEnd = new Date();
    lastYearEnd.setFullYear(lastYearEnd.getFullYear() - 1);

    const lastYearSales = await Sale.findAll({
      where: { shopId, createdAt: { [Op.between]: [lastYearStart, lastYearEnd] } },
      include: [{ model: Product }]
    });

    const salesSummary = {};
    
    stocks.forEach(st => {
      if (!st.Product) return;
      const key = `${st.Product.name} (${st.sizeLabel})`;
      salesSummary[key] = { stock: st.qty, recentSales: 0, lastYearSales: 0 };
    });

    recentSales.forEach(sale => {
      if (!sale.Product) return;
      const key = `${sale.Product.name} (${sale.sizeLabel})`;
      if (!salesSummary[key]) salesSummary[key] = { stock: 0, recentSales: 0, lastYearSales: 0 };
      salesSummary[key].recentSales += sale.qty;
    });

    lastYearSales.forEach(sale => {
      if (!sale.Product) return;
      const key = `${sale.Product.name} (${sale.sizeLabel})`;
      if (!salesSummary[key]) salesSummary[key] = { stock: 0, recentSales: 0, lastYearSales: 0 };
      salesSummary[key].lastYearSales += sale.qty;
    });

    // Filter out inactive items to save tokens
    const activeItems = Object.entries(salesSummary)
      .filter(([k, v]) => v.stock > 0 || v.recentSales > 0 || v.lastYearSales > 0)
      .reduce((obj, [k, v]) => { obj[k] = v; return obj; }, {});

    let predictions = [];

    try {
      if (!process.env.GROQ_API_KEY || process.env.GROQ_API_KEY === 'dummy') {
        throw new Error("Missing GROQ_API_KEY");
      }

      const prompt = `
        You are an expert retail inventory analyst. 
        Based on the following inventory and sales data for a shop (current stock, sales in the last 30 days, and sales in the same 30-day period last year):
        ${JSON.stringify(activeItems)}
        
        Analyze the run rate. 
        - "Low Stock 7 Days": If current stock will run out in <= 7 days.
        - "Low Stock 15 Days": If current stock will run out in 8-15 days.
        - "Potential Dead Stock": If current stock will take more than 90 days to sell out.
        - "Dead Stock": If current stock will take more than 365 days to sell out, or has zero sales but high stock.
        - "Healthy": Otherwise.

        Return the result STRICTLY as a JSON object with a single key "predictions" which contains an array of objects. Each object must have "productName" (string), "status" (string), and "predictedDaysLeft" (number or string). Do not include any markdown formatting or extra text.
      `;

      const completion = await groq.chat.completions.create({
        model: "llama3-70b-8192",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" }
      });

      const parsed = JSON.parse(completion.choices[0].message.content);
      predictions = parsed.predictions || [];
    } catch (apiError) {
      console.warn("Groq API failed. Using local fallback prediction.", apiError.message);
      predictions = Object.keys(activeItems).map(productName => {
        const data = activeItems[productName];
        // Weighted daily run rate
        const dailyRate = ((data.recentSales * 0.7) + (data.lastYearSales * 0.3)) / 30;
        
        let daysLeft = 999;
        if (dailyRate > 0) daysLeft = Math.floor(data.stock / dailyRate);

        let status = "Healthy";
        if (data.stock === 0) status = "Out of Stock";
        else if (daysLeft <= 7) status = "Low Stock 7 Days";
        else if (daysLeft <= 15) status = "Low Stock 15 Days";
        else if (daysLeft > 365) status = "Dead Stock";
        else if (daysLeft > 90) status = "Potential Dead Stock";

        return {
          productName,
          status,
          predictedDaysLeft: daysLeft > 1000 ? "999+" : daysLeft
        };
      });
    }

    res.json(predictions);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to generate predictions' });
  }
});

module.exports = router;