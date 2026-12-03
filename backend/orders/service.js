const Cart = require('../models/Cart');
const Inventory = require('../models/Inventory');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Payment = require('../models/Payment');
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
    if (!address || !address.name) throw new HttpError(400, 'A contact name is required');
    const cart = await Cart.findOne({ customerId }).populate('items.productId');
    if (!cart || cart.items.length === 0) throw new HttpError(400, 'Your cart is empty');

    const items = [];
    for (const cartItem of cart.items) {
        const product = cartItem.productId;
        if (!product || !product.isActive) throw new HttpError(409, 'A product in your cart is no longer available');
        items.push({
            productId: product._id,
            name: product.name,
            productType: product.productType || 'physical',
            unitPrice: product.price,
            quantity: cartItem.quantity
        });
    }
    const hasPhysicalItems = items.some((item) => item.productType !== 'service');
    if (hasPhysicalItems && (!address.address || !address.city)) {
        throw new HttpError(400, 'A delivery address and city are required for physical goods');
    }

    const reservations = [];
    let order;
    try {
        for (const item of items) {
            if (item.productType === 'service') continue;
            const inventory = await Inventory.findOneAndUpdate(
                { productId: item.productId, quantity: { $gte: item.quantity } },
                { $inc: { quantity: -item.quantity, reserved: item.quantity } },
                { new: true }
            );
            if (!inventory) throw new HttpError(409, `Not enough inventory for ${item.name}`);
            reservations.push(item);
        }

        const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
        const shipping = !hasPhysicalItems || subtotal >= 5000 ? 0 : 300;
        order = await Order.create({
            customerId,
            items,
            shippingAddress: {
                name: address.name,
                address: address.address || 'Service delivery',
                city: address.city || 'Online',
                email: address.email || '',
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
    if (status === 'confirmed') return confirmPaidOrder(orderId);

    const order = await Order.findById(orderId);
    if (!order) return null;
    if (order.status === status) return order;
    if (status === 'cancelled') {
        if (order.status !== 'pending') throw new HttpError(409, 'Only pending orders can be cancelled');
        await Promise.all(order.items.filter((item) => item.productType !== 'service').map((item) => Inventory.updateOne(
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
    }
    order.status = status;
    await order.save();
    return order;
}

async function confirmPaidOrder(orderId) {
    const payment = await Payment.findOne({ orderId, status: 'paid' });
    if (!payment) throw new HttpError(409, 'An order can only be confirmed after payment is received');

    await Order.updateOne({ _id: orderId }, { $set: { paymentStatus: 'paid' } });
    const order = await Order.findOneAndUpdate(
        { _id: orderId, status: 'pending', paymentStatus: 'paid' },
        { $set: { status: 'confirmed' } },
        { new: true }
    );
    if (!order) return Order.findById(orderId);

    await Promise.all(order.items.filter((item) => item.productType !== 'service').map((item) => Inventory.updateOne(
        { productId: item.productId },
        { $inc: { reserved: -item.quantity } }
    )));
    return order;
}

module.exports = { list, getById, checkout, updateStatus, confirmPaidOrder };
