const mongoose = require('mongoose');

const staffSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: true
    },
    name: {
        type: String,
        default: 'New User'
    },
    department: {
        type: String,
        default: 'Unassigned'
    },
    role: {
        type: String,
        default: 'student'
    },
    checkedIn: {
        type: Boolean,
        default: false
    },
    passwordResetTokenHash: {
        type: String,
        select: false,
        default: null
    },
    passwordResetExpires: {
        type: Date,
        select: false,
        default: null
    },
    phone: {
        type: String,
        default: '',
        trim: true
    }
});

module.exports = mongoose.model('Staff', staffSchema);