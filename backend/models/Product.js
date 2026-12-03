const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, default: '', trim: true, maxlength: 4000 },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff', default: null, index: true },
    productType: { type: String, enum: ['physical', 'service'], default: 'physical', index: true },
    price: { type: Number, required: true, min: 0 },
    imageUrl: { type: String, default: '' },
    isActive: { type: Boolean, default: true }
}, { timestamps: true });

productSchema.index({ name: 'text', description: 'text' });

module.exports = mongoose.model('Product', productSchema);
