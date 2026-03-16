const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { User } = require('../models_sql');

const router = require('express').Router();

// register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, shopId } = req.body;
    if (!email || !password || !name) return res.status(400).json({ error: 'Missing fields' });
    const existing = await User.findOne({ where: { email } });
    if (existing) return res.status(400).json({ error: 'User exists' });
    const hash = await bcrypt.hash(password, 10);
    const created = await User.create({ name, email, passwordHash: hash, role: role || 'shop', shopId: shopId || null });
    res.json({ ok: true, user: { id: created.id, name: created.name, email: created.email } });
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Missing fields' });
    const user = await User.findOne({ where: { email } });
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });
    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) return res.status(400).json({ error: 'Invalid credentials' });
    const token = jwt.sign({ id: user.id, role: user.role, shop: user.shopId }, process.env.JWT_SECRET || 'jwt-secret', { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, name: user.name, role: user.role, shopId: user.shopId } });
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
});

module.exports = router;
