const express = require('express');
const router = express.Router();
const { Shop } = require('../models_sql');

router.get('/', async (req, res) => {
  try {
    const shops = await Shop.findAll();
    res.json({ ok: true, items: shops });
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
});

router.post('/', async (req, res) => {
  try {
    const shop = await db.createShop(req.body);
    res.json({ ok: true, item: shop });
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
});

module.exports = router;