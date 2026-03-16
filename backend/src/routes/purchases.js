const express = require('express');
const router = express.Router();
const { Purchase, Product } = require('../models_sql');

router.get('/', async (req, res) => {
  try {
    const { shopId } = req.query;
    if (!shopId) return res.status(400).json({ error: 'Missing shopId' });

    const purchases = await Purchase.findAll({
      where: { shopId },
      include: [{ model: Product, attributes: ['brand', 'name'] }],
      order: [['purchasedAt', 'DESC'], ['createdAt', 'DESC']]
    });

    res.json({ ok: true, items: purchases });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;