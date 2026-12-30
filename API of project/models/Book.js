import mongoose from 'mongoose';

const bookSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 180 },
    author: { type: String, required: true, trim: true, maxlength: 120 },
    price: { type: Number, required: true, min: 0 },
    category: { type: String, required: true, trim: true, maxlength: 60 },
    stock: { type: Number, min: 0, default: 0, validate: Number.isInteger },
    published: { type: Boolean, required: true, default: false },
    rating: { type: Number, min: 0, max: 5, default: 0 }
  },
  { timestamps: true }
);

export default mongoose.model('Book', bookSchema);
