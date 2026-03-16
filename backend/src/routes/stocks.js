const router = require('express').Router();
const db = require('../dbAdapter');

// GET /api/stocks/shop/:shopId - get all stocks for a shop
router.get('/shop/:shopId', async (req, res) => {
  try {
    const rows = await db.listShopStock(req.params.shopId);
    res.json(rows);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
});

// PUT /api/stocks/upsert - upsert a stock record (shop, product, sizeLabel)
router.put('/upsert', async (req, res) => {
  try {
    const { shopId, productId, sizeLabel, qty, mrp } = req.body;
    if (!shopId || !productId || !sizeLabel) return res.status(400).json({ error: 'Missing fields' });
    const row = await db.upsertShopStock(shopId, productId, sizeLabel, qty, mrp);
    res.json(row);
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
});

module.exports = router;
