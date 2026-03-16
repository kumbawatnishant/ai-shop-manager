const router = require('express').Router();
const { Product } = require('../models_sql');
const { Op } = require('sequelize');

// GET /api/products?q=search
router.get('/', async (req, res) => {
  const { q } = req.query;
  const where = q ? { [Op.or]: [ { brand: { [Op.like]: `%${q}%` } }, { name: { [Op.like]: `%${q}%` } } ] } : {};
  const items = await Product.findAll({ where, limit: 200 });
  res.json(items.map(i => i.toJSON()));
});

router.post('/', async (req, res) => {
  const p = await Product.create(req.body);
  res.json(p.toJSON());
});

router.get('/:id', async (req, res) => {
  const p = await Product.findByPk(req.params.id);
  res.json(p ? p.toJSON() : null);
});

router.put('/:id', async (req, res) => {
  const p = await Product.findByPk(req.params.id);
  if (!p) return res.status(404).json({ error: 'Not found' });
  await p.update(req.body);
  res.json(p.toJSON());
});

module.exports = router;
