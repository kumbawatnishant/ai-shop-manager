const mongoose = require('mongoose');

const ExpenseSchema = new mongoose.Schema({
  shop: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop' },
  title: String,
  amount: Number,
  note: String,
  date: { type: Date, default: Date.now },
  proof: String // file path or URL to uploaded proof (optional)
});

module.exports = mongoose.model('Expense', ExpenseSchema);
