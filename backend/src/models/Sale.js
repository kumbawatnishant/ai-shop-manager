const mongoose = require('mongoose');

const SaleSchema = new mongoose.Schema({
  shop: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop' },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  sizeLabel: String,
  qty: Number,
  price: Number,
  total: Number,
  soldAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Sale', SaleSchema);
