const Inventory = require('../models/Inventory');
const Product = require('../models/Product');
const HttpError = require('../utils/HttpError');

async function list() {
    return Inventory.find().sort({ updatedAt: -1 }).populate('productId', 'name price isActive');
}

async function getByProduct(productId) {
    return Inventory.findOne({ productId }).populate('productId', 'name price isActive');
}

async function setQuantity(productId, quantity) {
    if (!Number.isInteger(quantity) || quantity < 0) {
        throw new HttpError(400, 'Quantity must be a non-negative whole number');
    }
    if (!await Product.exists({ _id: productId })) throw new HttpError(404, 'Product not found');
    const inventory = await Inventory.findOneAndUpdate(
        { productId },
        { $set: { quantity } },
        { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    ).populate('productId', 'name price isActive');
    return inventory;
}

module.exports = { list, getByProduct, setQuantity };
