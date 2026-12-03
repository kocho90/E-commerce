const Customer = require('../models/Customer');
const Staff = require('../models/Staff');
const HttpError = require('../utils/HttpError');

async function list() {
    return Customer.find().sort({ createdAt: -1 });
}

async function getById(id) {
    return Customer.findById(id);
}

async function create(data) {
    return Customer.create({
        name: data.name,
        email: data.email,
        phone: data.phone,
        addresses: data.addresses
    });
}

async function getMine(id) {
    return Customer.findById(id);
}

async function createMine(id, data) {
    const existing = await Customer.findById(id);
    if (existing) throw new HttpError(409, 'Customer profile already exists');
    return Customer.create({
        _id: id,
        name: data.name,
        email: data.email,
        phone: data.phone
    });
}

async function update(id, data) {
    const account = await Staff.findById(id);
    if (account) {
        if (data.email !== undefined) {
            const email = String(data.email).trim().toLowerCase();
            if (!email || await Staff.exists({ email, _id: { $ne: id } })) {
                throw new HttpError(409, 'That email address is not available');
            }
            account.email = email;
        }
        if (typeof data.name === 'string') account.name = data.name;
        if (data.email !== undefined || data.name !== undefined) await account.save();
    }
    return Customer.findByIdAndUpdate(
        id,
        { $set: Object.fromEntries(['name', 'email', 'phone', 'addresses'].filter((key) => data[key] !== undefined).map((key) => [key, key === 'email' ? String(data[key]).trim().toLowerCase() : data[key]])) },
        { new: true, runValidators: true }
    );
}

async function remove(id) {
    return Customer.findByIdAndDelete(id);
}

module.exports = { list, getById, create, getMine, createMine, update, remove };
