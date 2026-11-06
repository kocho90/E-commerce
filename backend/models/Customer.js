const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true, maxlength: 160 },
    email: { type: String, required: true, trim: true, lowercase: true, unique: true },
    phone: { type: String, default: '', trim: true },
    addresses: [{
        label: { type: String, default: 'Home', trim: true },
        name: { type: String, required: true, trim: true },
        address: { type: String, required: true, trim: true },
        city: { type: String, required: true, trim: true },
        phone: { type: String, default: '', trim: true }
    }]
}, { timestamps: true });

module.exports = mongoose.model('Customer', customerSchema);
