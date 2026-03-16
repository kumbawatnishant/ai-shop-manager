const express = require('express');
const { Notification } = require('../models_sql');

const router = require('express').Router();

// GET /api/notifications?shopId=1
router.get('/', async (req, res) => {
  try {
    const { shopId, limit = 100 } = req.query;
    if (!shopId) return res.status(400).json({ error: 'shopId required' });
    const rows = await Notification.findAll({ where: { shopId: Number(shopId) }, order: [['createdAt','DESC']], limit: Number(limit) });
    res.json({ ok: true, count: rows.length, items: rows.map(r => r.toJSON()) });
  } catch (err) { console.error('Notifications fetch error', err); res.status(500).json({ error: err.message }); }
});

// POST /api/notifications/mark-seen { id }
router.post('/mark-seen', async (req, res) => {
  try {
    const { id } = req.body;
    if (!id) return res.status(400).json({ error: 'id required' });
    const n = await Notification.findByPk(id);
    if (!n) return res.status(404).json({ error: 'Notification not found' });
    n.seen = true; await n.save();
    res.json({ ok: true, item: n.toJSON() });
  } catch (err) { console.error('Mark seen error', err); res.status(500).json({ error: err.message }); }
});

module.exports = router;
