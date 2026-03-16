const { sequelize, Product, ShopStock, Sale, Expense, Forecast } = require('./models_sql');
const { Op } = require('sequelize');

// Helper: ensure numeric ids where appropriate
function toInt(v) { const n = Number(v); return Number.isNaN(n) ? v : n; }

module.exports = {
  // Create multiple sales and decrement stock in a transaction
  async createSales(shopId, items) {
    const t = await sequelize.transaction();
    try {
      const created = [];
      for (const it of items) {
        const productId = toInt(it.productId);
        const qty = Number(it.qty) || 0;
        const price = Number(it.price) || 0;
        const total = qty * price;
        const soldAt = it.soldAt ? new Date(it.soldAt) : new Date();

        const sale = await Sale.create({ shopId: Number(shopId), productId, sizeLabel: it.sizeLabel || 'standard', qty, price, total, soldAt }, { transaction: t });

        const stock = await ShopStock.findOne({ where: { shopId: Number(shopId), productId, sizeLabel: it.sizeLabel } , transaction: t });
        if (stock) {
          stock.qty = Math.max(0, (stock.qty || 0) - qty);
          await stock.save({ transaction: t });
        }
        created.push(sale.toJSON());
      }
      await t.commit();
      return created;
    } catch (e) {
      await t.rollback();
      throw e;
    }
  },

  async listSales(shopId, limit = 500) {
    const rows = await Sale.findAll({ where: { shopId: Number(shopId) }, order: [['soldAt','DESC']], limit });
    const out = [];
    for (const r of rows) {
      const prod = await Product.findByPk(r.productId);
      out.push(Object.assign({ product: prod ? { id: prod.id, brand: prod.brand, name: prod.name, code: prod.code } : null }, r.toJSON()));
    }
    return out;
  },

  async upsertShopStock(shopId, productId, sizeLabel, qty = 0, mrp = 0) {
    const where = { shopId: Number(shopId), productId: Number(productId), sizeLabel };
    let stock = await ShopStock.findOne({ where });
    if (stock) {
      stock.qty = Number(qty);
      stock.mrp = Number(mrp);
      await stock.save();
      return stock.toJSON();
    }
    const created = await ShopStock.create(Object.assign(where, { qty: Number(qty), mrp: Number(mrp) }));
    return created.toJSON();
  },

  async listShopStock(shopId) {
    const rows = await ShopStock.findAll({ where: { shopId: Number(shopId) } });
    const out = [];
    for (const r of rows) {
      const prod = await Product.findByPk(r.productId);
      out.push(Object.assign({ product: prod ? { id: prod.id, brand: prod.brand, name: prod.name, code: prod.code } : null }, r.toJSON()));
    }
    return out;
  },

  async createExpense({ shopId, title, amount, note, date, proof }) {
    const e = await Expense.create({ shopId: Number(shopId), title, amount: Number(amount)||0, note, date: date ? new Date(date) : new Date(), proof });
    return e.toJSON();
  },

  async listExpenses(shopId, limit = 500) {
    const rows = await Expense.findAll({ where: { shopId: Number(shopId) }, order: [['date','DESC']], limit });
    return rows.map(r => r.toJSON());
  },

  async findOrCreateProductByCodeOrBrand({ code, brand, name }) {
    if (code) {
      const p = await Product.findOne({ where: { code } });
      if (p) return p.toJSON();
    }
    if (brand) {
      const p = await Product.findOne({ where: { brand } });
      if (p) return p.toJSON();
    }
    const created = await Product.create({ brand: brand || name, name: name || brand, code });
    return created.toJSON();
  },

  async getProductByCodeOrBrand(code, brand) {
    let p = null;
    if (code) p = await Product.findOne({ where: { code } });
    if (!p && brand) p = await Product.findOne({ where: { brand } });
    return p ? p.toJSON() : null;
  },

  // aggregate daily series using raw SQL
  async buildDailySeries(shopId, productId, sizeLabel, daysBack = 365) {
    const start = new Date();
    start.setDate(start.getDate() - (daysBack - 1));
    start.setHours(0,0,0,0);
    let where = 'shopId = :shopId AND soldAt >= :start';
    if (productId) where += ' AND productId = :productId';
    if (sizeLabel) where += ' AND sizeLabel = :sizeLabel';
    const replacements = { shopId: Number(shopId), start };
    if (productId) replacements.productId = Number(productId);
    if (sizeLabel) replacements.sizeLabel = sizeLabel;
    const rows = await sequelize.query(`SELECT date(soldAt) as day, SUM(qty) as total FROM Sales WHERE ${where} GROUP BY day ORDER BY day ASC`, { replacements, type: sequelize.QueryTypes.SELECT });
    const map = new Map();
    rows.forEach(r => map.set(r.day, Number(r.total)));

    const dates = [];
    const series = [];
    const cur = new Date(start);
    for (let i = 0; i < daysBack; i++) {
      const dstr = cur.toISOString().slice(0,10);
      dates.push(dstr);
      series.push(map.get(dstr) || 0);
      cur.setDate(cur.getDate() + 1);
    }
    return { dates, series };
  },

  // build daily series between explicit start and end dates (inclusive)
  async buildDailySeriesRange(shopId, productId, sizeLabel, startIso, endIso) {
    const start = new Date(startIso);
    start.setHours(0,0,0,0);
    const end = new Date(endIso);
    end.setHours(0,0,0,0);
    if (end < start) throw new Error('end must be >= start');
    let where = 'shopId = :shopId AND date(soldAt) >= :start AND date(soldAt) <= :end';
    if (productId) where += ' AND productId = :productId';
    if (sizeLabel) where += ' AND sizeLabel = :sizeLabel';
    const replacements = { shopId: Number(shopId), start: start.toISOString().slice(0,10), end: end.toISOString().slice(0,10) };
    if (productId) replacements.productId = Number(productId);
    if (sizeLabel) replacements.sizeLabel = sizeLabel;
    const rows = await sequelize.query(`SELECT date(soldAt) as day, SUM(qty) as total FROM Sales WHERE ${where} GROUP BY day ORDER BY day ASC`, { replacements, type: sequelize.QueryTypes.SELECT });
    const map = new Map();
    rows.forEach(r => map.set(r.day, Number(r.total)));

    const dates = [];
    const series = [];
    const cur = new Date(start);
    while (cur <= end) {
      const dstr = cur.toISOString().slice(0,10);
      dates.push(dstr);
      series.push(map.get(dstr) || 0);
      cur.setDate(cur.getDate() + 1);
    }
    return { dates, series };
  },

  async getShopStockCombos(shopId) {
    const rows = await ShopStock.findAll({ where: { shopId: Number(shopId) } });
    const combos = [];
    for (const r of rows) combos.push({ productId: r.productId, sizeLabel: r.sizeLabel });
    return combos;
  },

  async persistForecast(shopId, productId, sizeLabel, forecast7, forecast30) {
    const existing = await Forecast.findOne({ where: { shopId: Number(shopId), productId: Number(productId), sizeLabel } });
    if (existing) {
      existing.forecast7 = forecast7; existing.forecast30 = forecast30; existing.generatedAt = new Date();
      await existing.save();
      return existing.toJSON();
    }
    const created = await Forecast.create({ shopId: Number(shopId), productId: Number(productId), sizeLabel, forecast7, forecast30, generatedAt: new Date() });
    return created.toJSON();
  },


  async listForecasts(shopId, productId = null, sizeLabel = null) {
    const where = { shopId: Number(shopId) };
    if (productId) where.productId = Number(productId);
    if (sizeLabel) where.sizeLabel = sizeLabel;
    const rows = await Forecast.findAll({ where, order: [['generatedAt','DESC']] });
    const out = [];
    for (const r of rows) {
      const prod = await require('./models_sql').Product.findByPk(r.productId);
      out.push(Object.assign({ product: prod ? { id: prod.id, brand: prod.brand, name: prod.name, code: prod.code } : null }, r.toJSON()));
    }
    return out;
  }
};
