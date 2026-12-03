const Inventory = require('../models/Inventory');
const Product = require('../models/Product');
const HttpError = require('../utils/HttpError');

async function list(vendorId = null) {
    const productFilter = vendorId ? { vendorId } : {};
    const products = await Product.find(productFilter).select('_id');
    return Inventory.find({ productId: { $in: products.map((product) => product._id) } }).sort({ updatedAt: -1 }).populate('productId', 'name price isActive');
}

async function getByProduct(productId) {
    return Inventory.findOne({ productId }).populate('productId', 'name price isActive');
}

async function setQuantity(productId, quantity, vendorId = null) {
    if (!Number.isInteger(quantity) || quantity < 0) {
        throw new HttpError(400, 'Quantity must be a non-negative whole number');
    }
    const productFilter = { _id: productId };
    if (vendorId) productFilter.vendorId = vendorId;
    if (!await Product.exists(productFilter)) throw new HttpError(404, 'Product not found');
    const inventory = await Inventory.findOneAndUpdate(
        { productId },
        { $set: { quantity } },
        { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    ).populate('productId', 'name price isActive');
    return inventory;
}

module.exports = { list, getByProduct, setQuantity };
