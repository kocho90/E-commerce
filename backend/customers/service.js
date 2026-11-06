const Customer = require('../models/Customer');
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
    return Customer.findByIdAndUpdate(
        id,
        { $set: { name: data.name, email: data.email, phone: data.phone, addresses: data.addresses } },
        { new: true, runValidators: true }
    );
}

async function remove(id) {
    return Customer.findByIdAndDelete(id);
}

module.exports = { list, getById, create, getMine, createMine, update, remove };
