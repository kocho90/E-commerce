const mongoose = require('mongoose');

const paymentAttemptSchema = new mongoose.Schema({
    reference: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'KES', uppercase: true },
    status: { type: String, enum: ['pending', 'paid', 'failed', 'cancelled'], default: 'pending' },
    phone: { type: String, default: '' },
    merchantRequestId: { type: String, default: '' },
    checkoutRequestId: { type: String, default: '' },
    receiptNumber: { type: String, default: '' },
    resultCode: { type: Number, default: null },
    resultDescription: { type: String, default: '' }
}, { timestamps: true });

const paymentSchema = new mongoose.Schema({
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, unique: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'KES', uppercase: true },
    status: { type: String, enum: ['pending', 'paid', 'failed', 'cancelled'], default: 'pending' },
    reference: { type: String, required: true, unique: true },
    phone: { type: String, default: '' },
    merchantRequestId: { type: String, default: '' },
    checkoutRequestId: { type: String, default: '', index: true },
    receiptNumber: { type: String, default: '' },
    resultCode: { type: Number, default: null },
    resultDescription: { type: String, default: '' },
    attempts: { type: [paymentAttemptSchema], default: [] }
}, { timestamps: true });

paymentSchema.index({ 'attempts.checkoutRequestId': 1 });

module.exports = mongoose.model('Payment', paymentSchema);
