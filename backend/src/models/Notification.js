const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
  shop: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop' },
  title: String,
  message: String,
  type: { type: String, default: 'info' },
  meta: Object,
  seen: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('Notification', NotificationSchema);
