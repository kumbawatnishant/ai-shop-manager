const express = require('express');
const router = express.Router();
const { Expense } = require('../models_sql');
const { Op } = require('sequelize');

// Create a new expense
router.post('/', async (req, res) => {
  try {
    const { shopId, date, category, amount, description } = req.body;
    const expense = await Expense.create({ 
      shopId, 
      date: date ? new Date(date) : new Date(), 
      title: category, 
      amount, 
      note: description 
    });
    res.json({
      ...expense.toJSON(), category: expense.title, description: expense.note
    });
  } catch (error) {
    console.error('Expense create error:', error);
    res.status(500).json({ error: 'Failed to create expense' });
  }
});

// Get expenses with optional filters
router.get('/', async (req, res) => {
  try {
    const { shopId, startDate, endDate, category } = req.query;
    
    const whereClause = { shopId };
    if (startDate && endDate) {
      const startOfDay = new Date(startDate);
      startOfDay.setUTCHours(0, 0, 0, 0);
      const endOfDay = new Date(endDate);
      endOfDay.setUTCHours(23, 59, 59, 999);
      whereClause.date = { [Op.between]: [startOfDay, endOfDay] };
    }
    if (category && category !== 'All') {
      whereClause.title = category;
    }

    const expenses = await Expense.findAll({ where: whereClause, order: [['date', 'DESC']] });
    const mapped = expenses.map(e => ({
      ...e.toJSON(),
      category: e.title,
      description: e.note,
      date: e.date ? new Date(e.date).toISOString().split('T')[0] : ''
    }));
    res.json(mapped);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch expenses' });
  }
});

module.exports = router;