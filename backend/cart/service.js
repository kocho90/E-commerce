const Cart = require('../models/Cart');
const Product = require('../models/Product');
const HttpError = require('../utils/HttpError');

async function get(customerId) {
    let cart = await Cart.findOne({ customerId }).populate('items.productId', 'name price imageUrl isActive');
    if (!cart) cart = { items: [] };
    const items = cart.items.filter((item) => item.productId && item.productId.isActive !== false);
    const subtotal = items.reduce((sum, item) => sum + item.productId.price * item.quantity, 0);
    return { items, subtotal, itemCount: items.reduce((sum, item) => sum + item.quantity, 0) };
}

async function addItem(customerId, productId, quantity) {
    if (!Number.isInteger(quantity) || quantity < 1) throw new HttpError(400, 'Quantity must be a positive whole number');
    const product = await Product.findOne({ _id: productId, isActive: true });
    if (!product) throw new HttpError(404, 'Product not found');
    const cart = await Cart.findOneAndUpdate(
        { customerId, 'items.productId': product._id },
        { $inc: { 'items.$.quantity': quantity } },
        { new: true }
    );
    if (cart) return Cart.findById(cart._id).populate('items.productId', 'name price imageUrl');
    return Cart.findOneAndUpdate(
        { customerId },
        { $setOnInsert: { customerId }, $push: { items: { productId: product._id, quantity } } },
        { new: true, upsert: true, setDefaultsOnInsert: true }
    ).populate('items.productId', 'name price imageUrl');
}

async function updateItem(customerId, productId, quantity) {
    if (!Number.isInteger(quantity) || quantity < 0) throw new HttpError(400, 'Quantity must be a non-negative whole number');
    if (quantity === 0) return removeItem(customerId, productId);
    const cart = await Cart.findOneAndUpdate(
        { customerId, 'items.productId': productId },
        { $set: { 'items.$.quantity': quantity } },
        { new: true }
    ).populate('items.productId', 'name price imageUrl');
    if (!cart) throw new HttpError(404, 'Cart item not found');
    return cart;
}

async function removeItem(customerId, productId) {
    const cart = await Cart.findOneAndUpdate(
        { customerId },
        { $pull: { items: { productId } } },
        { new: true }
    ).populate('items.productId', 'name price imageUrl');
    return cart || { items: [] };
}

async function clear(customerId) {
    await Cart.findOneAndUpdate({ customerId }, { $set: { items: [] } });
    return { items: [] };
}

module.exports = { get, addItem, updateItem, removeItem, clear };
