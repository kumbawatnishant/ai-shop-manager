const mongoose = require('mongoose');

const SizeSchema = new mongoose.Schema({
  sizeLabel: String, // e.g., 750ml
  qty: { type: Number, default: 0 },
  mrp: { type: Number, default: 0 }
});

const ProductSchema = new mongoose.Schema({
  brand: { type: String, required: true },
  name: String,
  category: String,
  code: { type: String, index: true },
  sizes: [SizeSchema],
  tags: [String]
}, { timestamps: true });

module.exports = mongoose.model('Product', ProductSchema);
