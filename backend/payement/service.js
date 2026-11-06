const crypto = require('crypto');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const HttpError = require('../utils/HttpError');

async function createIntent(orderId, customerId) {
    const order = await Order.findOne({ _id: orderId, customerId });
    if (!order) throw new HttpError(404, 'Order not found');
    if (order.status === 'cancelled') throw new HttpError(409, 'A cancelled order cannot be paid');

    const payment = await Payment.findOneAndUpdate(
        { orderId: order._id },
        {
            $setOnInsert: {
                orderId: order._id,
                customerId,
                amount: order.total,
                currency: 'USD',
                status: 'pending',
                reference: `demo_${crypto.randomUUID()}`
            }
        },
        { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    return { payment, simulated: true };
}

async function getByOrder(orderId, customerId) {
    return Payment.findOne({ orderId, customerId }).populate('orderId', 'total status');
}

module.exports = { createIntent, getByOrder };
