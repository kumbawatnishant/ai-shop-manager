const mongoose = require('mongoose');

const ShopSchema = new mongoose.Schema({
  name: { type: String, required: true },
  address: String,
  timezone: String,
  contactEmail: String
}, { timestamps: true });

module.exports = mongoose.model('Shop', ShopSchema);
