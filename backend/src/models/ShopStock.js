const mongoose = require('mongoose');

const ShopStockSchema = new mongoose.Schema({
  shop: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true, index: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  sizeLabel: { type: String, required: true },
  qty: { type: Number, default: 0 },
  mrp: { type: Number, default: 0 },
  lastUpdated: { type: Date, default: Date.now }
}, { timestamps: true });

ShopStockSchema.index({ shop: 1, product: 1, sizeLabel: 1 }, { unique: true });

module.exports = mongoose.model('ShopStock', ShopStockSchema);
