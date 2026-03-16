const cron = require('node-cron');
const nodemailer = require('nodemailer');
const db = require('../dbAdapter');
const { Shop, ShopStock, Notification } = require('../models_sql');

const router = require('express').Router();

// Simple endpoint to trigger stock check
router.post('/run-stock-check', async (req, res) => {
  try {
    const shops = await Shop.findAll();
    const results = [];
    for (const shop of shops) {
      const lowItems = await ShopStock.findAll({ where: { shopId: shop.id, qty: { [require('sequelize').Op.lt]: 10 } } });
      if (lowItems.length) {
        // attach product info
        const details = [];
        for (const i of lowItems) {
          const prod = await require('../models_sql').Product.findByPk(i.productId);
          details.push({ brand: prod ? prod.brand : 'unknown', sizeLabel: i.sizeLabel, qty: i.qty });
        }
        const message = `Low stock: ${details.map(d => `${d.brand} (${d.sizeLabel}): ${d.qty}`).join(', ')}`;
        await Notification.create({ shopId: shop.id, title: 'Low stock alert', message, type: 'low-stock', meta: { count: lowItems.length } });
        // send email if SMTP configured and shop has contact email
        if (process.env.SMTP_HOST && shop.contactEmail) {
          const transporter = nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT) || 587, secure: false, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
          await transporter.sendMail({ from: process.env.SMTP_USER, to: shop.contactEmail, subject: `Low stock alert - ${shop.name}`, text: message });
        }
        results.push({ shop: shop.id, count: lowItems.length });
      }
    }
    res.json({ ok: true, shopsChecked: shops.length, results });
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
});

// schedule cron every day at 08:00
cron.schedule('0 8 * * *', async () => {
  try {
    console.log('Running scheduled stock check...');
    const shops = await Shop.findAll();
    const axios = require('axios');
    for (const shop of shops) {
      const lowItems = await ShopStock.findAll({ where: { shopId: shop.id, qty: { [require('sequelize').Op.lt]: 10 } } });
      if (lowItems.length) {
        const details = [];
        for (const i of lowItems) {
          const prod = await require('../models_sql').Product.findByPk(i.productId);
          details.push({ brand: prod ? prod.brand : 'unknown', sizeLabel: i.sizeLabel, qty: i.qty });
        }
        const message = `Low stock: ${details.map(d => `${d.brand} (${d.sizeLabel}): ${d.qty}`).join(', ')}`;
        await Notification.create({ shopId: shop.id, title: 'Low stock alert', message, type: 'low-stock', meta: { count: lowItems.length } });
        if (process.env.SMTP_HOST && shop.contactEmail) {
          const transporter = nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT) || 587, secure: false, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
          await transporter.sendMail({ from: process.env.SMTP_USER, to: shop.contactEmail, subject: `Low stock alert - ${shop.name}`, text: message });
        }
      }
    }
    // schedule daily retraining of forecasts for each shop (batch)
    for (const shop of shops) {
      try {
        const endpoint = (process.env.SELF_BASE_URL || `http://localhost:${process.env.PORT||4000}`) + '/api/predict/batch';
        await axios.post(endpoint, { shopId: shop.id, daysBack: 180 }, { timeout: 5*60*1000 });
      } catch (e) { console.warn('Batch predict failed for shop', shop.id, e.message); }
    }
  } catch (err) { console.error('Cron error', err); }
});

module.exports = router;
