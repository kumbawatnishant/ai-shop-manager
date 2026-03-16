const mongoose = require('mongoose');

const ForecastSchema = new mongoose.Schema({
  shop: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true, index: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  sizeLabel: { type: String },
  generatedAt: { type: Date, default: Date.now },
  horizonDays: { type: Number, default: 30 },
  forecast7: { type: Array, default: [] },
  forecast30: { type: Array, default: [] }
}, { timestamps: true });

ForecastSchema.index({ shop: 1, product: 1, sizeLabel: 1 }, { unique: true });

module.exports = mongoose.model('Forecast', ForecastSchema);
