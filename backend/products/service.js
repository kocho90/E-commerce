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

async function create(data) {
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
        price: data.price,
        imageUrl: data.imageUrl
    });
    await Inventory.create({ productId: product._id, quantity });
    return product;
}

async function update(id, data) {
    return Product.findOneAndUpdate(
        { _id: id, isActive: true },
        { $set: { name: data.name, description: data.description, category: data.category, price: data.price, imageUrl: data.imageUrl } },
        { new: true, runValidators: true }
    );
}

async function archive(id) {
    return Product.findOneAndUpdate({ _id: id, isActive: true }, { $set: { isActive: false } }, { new: true });
}

module.exports = { list, getById, create, update, archive };
