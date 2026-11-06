const Cart = require('../models/Cart');
const Inventory = require('../models/Inventory');
const Order = require('../models/Order');
const Product = require('../models/Product');
const HttpError = require('../utils/HttpError');

async function list(customerId, isAdmin) {
    const filter = isAdmin ? {} : { customerId };
    return Order.find(filter).sort({ createdAt: -1 }).populate('items.productId', 'name imageUrl');
}

async function getById(orderId, customerId, isAdmin) {
    const filter = isAdmin ? { _id: orderId } : { _id: orderId, customerId };
    return Order.findOne(filter).populate('items.productId', 'name imageUrl');
}

async function checkout(customerId, address) {
    if (!address || !address.name || !address.address || !address.city) {
        throw new HttpError(400, 'Shipping name, address, and city are required');
    }

    const cart = await Cart.findOne({ customerId }).populate('items.productId');
    if (!cart || cart.items.length === 0) throw new HttpError(400, 'Your cart is empty');

    const items = [];
    for (const cartItem of cart.items) {
        const product = cartItem.productId;
        if (!product || !product.isActive) throw new HttpError(409, 'A product in your cart is no longer available');
        items.push({
            productId: product._id,
            name: product.name,
            unitPrice: product.price,
            quantity: cartItem.quantity
        });
    }

    const reservations = [];
    let order;
    try {
        for (const item of items) {
            const inventory = await Inventory.findOneAndUpdate(
                { productId: item.productId, quantity: { $gte: item.quantity } },
                { $inc: { quantity: -item.quantity, reserved: item.quantity } },
                { new: true }
            );
            if (!inventory) throw new HttpError(409, `Not enough inventory for ${item.name}`);
            reservations.push(item);
        }

        const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
        const shipping = subtotal >= 50 ? 0 : 6;
        order = await Order.create({
            customerId,
            items,
            shippingAddress: {
                name: address.name,
                address: address.address,
                city: address.city,
                phone: address.phone || ''
            },
            subtotal,
            shipping,
            total: subtotal + shipping
        });
        await Cart.updateOne({ customerId }, { $set: { items: [] } });
        return order;
    } catch (error) {
        if (order) await Order.deleteOne({ _id: order._id });
        await Promise.all(reservations.map((item) => Inventory.updateOne(
            { productId: item.productId },
            { $inc: { quantity: item.quantity, reserved: -item.quantity } }
        )));
        throw error;
    }
}

async function updateStatus(orderId, status) {
    const allowed = ['confirmed', 'shipped', 'delivered', 'cancelled'];
    if (!allowed.includes(status)) throw new HttpError(400, 'Invalid order status');
    const order = await Order.findById(orderId);
    if (!order) return null;
    if (status === 'cancelled') {
        if (order.status !== 'pending') throw new HttpError(409, 'Only pending orders can be cancelled');
        await Promise.all(order.items.map((item) => Inventory.updateOne(
            { productId: item.productId },
            { $inc: { quantity: item.quantity, reserved: -item.quantity } }
        )));
    } else {
        const validTransitions = {
            pending: ['confirmed'],
            confirmed: ['shipped'],
            shipped: ['delivered'],
            delivered: [],
            cancelled: []
        };
        if (!validTransitions[order.status].includes(status)) {
            throw new HttpError(409, `Cannot change an order from ${order.status} to ${status}`);
        }
        if (status === 'confirmed') {
            await Promise.all(order.items.map((item) => Inventory.updateOne(
                { productId: item.productId },
                { $inc: { reserved: -item.quantity } }
            )));
        }
    }
    order.status = status;
    await order.save();
    return order;
}

module.exports = { list, getById, checkout, updateStatus };
