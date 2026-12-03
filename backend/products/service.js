const Product = require('../models/Product');
const Category = require('../models/Category');
const Inventory = require('../models/Inventory');
const HttpError = require('../utils/HttpError');

async function list({ q, category, page = 1, limit = 20 }) {
    const filter = { isActive: true };
    if (category) filter.category = category;
    if (q) filter.$text = { $search: q };
    const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20));
    const [items, total] = await Promise.all([
        Product.find(filter).sort({ createdAt: -1 }).skip((safePage - 1) * safeLimit).limit(safeLimit).populate('category', 'name'),
        Product.countDocuments(filter)
    ]);
    return { items, page: safePage, limit: safeLimit, total };
}

async function getById(id) {
    return Product.findOne({ _id: id, isActive: true }).populate('category', 'name');
}

async function create(data, vendorId = null) {
    const quantity = data.quantity === undefined ? 0 : data.quantity;
    if (!Number.isInteger(quantity) || quantity < 0) {
        throw new HttpError(400, 'Quantity must be a non-negative whole number');
    }
    if (data.category && !await Category.exists({ _id: data.category, isActive: true })) {
        throw new HttpError(400, 'The selected category does not exist');
    }
    const product = await Product.create({
        name: data.name,
        description: data.description,
        category: data.category || null,
        vendorId,
        productType: data.productType === 'service' ? 'service' : 'physical',
        price: data.price,
        imageUrl: data.imageUrl
    });
    if (product.productType === 'physical') await Inventory.create({ productId: product._id, quantity });
    return product;
}

async function update(id, data, vendorId = null) {
    const filter = { _id: id, isActive: true };
    if (vendorId) filter.vendorId = vendorId;
    return Product.findOneAndUpdate(
        filter,
        { $set: { name: data.name, description: data.description, category: data.category, productType: data.productType, price: data.price, imageUrl: data.imageUrl } },
        { new: true, runValidators: true }
    );
}

async function archive(id, vendorId = null) {
    const filter = { _id: id, isActive: true };
    if (vendorId) filter.vendorId = vendorId;
    return Product.findOneAndUpdate(filter, { $set: { isActive: false } }, { new: true });
}

module.exports = { list, getById, create, update, archive };
