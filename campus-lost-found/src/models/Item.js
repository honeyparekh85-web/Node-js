const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, minlength: 3, maxlength: 100 },
  description: { type: String, required: true, trim: true, minlength: 10, maxlength: 2000 },
  category: { type: String, required: true, trim: true, maxlength: 50 },
  location: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
  date: { type: Date, required: true },
  status: { type: String, enum: ['Lost', 'Found', 'Returned'], required: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

itemSchema.index({ status: 1, category: 1, date: -1 });
itemSchema.index({ title: 'text', description: 'text', location: 'text' });

module.exports = mongoose.model('Item', itemSchema);
