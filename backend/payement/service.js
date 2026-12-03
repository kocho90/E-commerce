const crypto = require('crypto');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const orderService = require('../orders/service');
const HttpError = require('../utils/HttpError');

const darajaBaseUrl = () => process.env.MPESA_ENVIRONMENT === 'production'
    ? 'https://api.safaricom.co.ke'
    : 'https://sandbox.safaricom.co.ke';

function darajaConfig() {
    const { MPESA_CONSUMER_KEY, MPESA_CONSUMER_SECRET, MPESA_SHORTCODE, MPESA_PASSKEY, MPESA_CALLBACK_URL } = process.env;
    if (!MPESA_CONSUMER_KEY || !MPESA_CONSUMER_SECRET || !MPESA_SHORTCODE || !MPESA_PASSKEY || !MPESA_CALLBACK_URL) {
        throw new HttpError(503, 'M-Pesa payments are not configured');
    }
    if (!['sandbox', 'production'].includes(process.env.MPESA_ENVIRONMENT || 'sandbox')) {
        throw new HttpError(503, 'MPESA_ENVIRONMENT must be sandbox or production');
    }
    let callbackUrl;
    try {
        callbackUrl = new URL(MPESA_CALLBACK_URL);
    } catch (error) {
        throw new HttpError(503, 'MPESA_CALLBACK_URL must be a publicly reachable HTTPS URL');
    }
    if (callbackUrl.protocol !== 'https:') {
        throw new HttpError(503, 'MPESA_CALLBACK_URL must be a publicly reachable HTTPS URL');
    }
    return { MPESA_CONSUMER_KEY, MPESA_CONSUMER_SECRET, MPESA_SHORTCODE, MPESA_PASSKEY, MPESA_CALLBACK_URL };
}

async function darajaJson(url, options) {
    let response;
    try {
        response = await fetch(url, options);
    } catch (error) {
        throw new HttpError(502, 'Unable to reach Safaricom M-Pesa');
    }
    let data;
    try {
        data = await response.json();
    } catch (error) {
        throw new HttpError(502, 'Safaricom M-Pesa returned an invalid response');
    }
    return { response, data };
}

async function accessToken(config) {
    const credentials = Buffer.from(`${config.MPESA_CONSUMER_KEY}:${config.MPESA_CONSUMER_SECRET}`).toString('base64');
    const { response, data } = await darajaJson(`${darajaBaseUrl()}/oauth/v1/generate?grant_type=client_credentials`, {
        headers: { Authorization: `Basic ${credentials}` }
    });
    if (!response.ok || !data.access_token) throw new HttpError(502, 'Unable to authenticate with M-Pesa');
    return data.access_token;
}

function darajaTimestamp() {
    const date = new Date(Date.now() + 3 * 60 * 60 * 1000);
    return date.toISOString().replace(/[-T:.Z]/g, '').slice(0, 14);
}

function stkPassword(shortcode, passkey, timestamp) {
    return Buffer.from(`${shortcode}${passkey}${timestamp}`).toString('base64');
}

async function createIntent(orderId, customerId, phone) {
    const order = await Order.findOne({ _id: orderId, customerId });
    if (!order) throw new HttpError(404, 'Order not found');
    if (order.status === 'cancelled') throw new HttpError(409, 'A cancelled order cannot be paid');
    if (order.paymentStatus === 'paid') throw new HttpError(409, 'This order has already been paid');
    if (!/^254[17]\d{8}$/.test(String(phone || ''))) throw new HttpError(400, 'A valid Kenyan M-Pesa phone number is required');
    const config = darajaConfig();
    const amount = Math.ceil(order.total);
    if (amount < 1 || amount > 150000) throw new HttpError(400, 'M-Pesa checkout supports amounts from KES 1 to KES 150,000');

    const token = await accessToken(config);
    const timestamp = darajaTimestamp();
    const reference = `mpesa_${crypto.randomUUID()}`;
    const attemptDetails = { reference, amount, currency: 'KES', status: 'pending', phone };
    const paymentDetails = {
        customerId,
        amount,
        currency: 'KES',
        status: 'pending',
        phone,
        reference,
        checkoutRequestId: '',
        merchantRequestId: '',
        receiptNumber: '',
        resultCode: null,
        resultDescription: ''
    };
    let payment = await Payment.findOne({ orderId: order._id });
    if (payment) {
        payment = await Payment.findOneAndUpdate(
            {
                _id: payment._id,
                $or: [
                    { status: { $nin: ['pending', 'paid'] }, 'attempts.status': { $ne: 'paid' } },
                    { status: 'pending', checkoutRequestId: '', 'attempts.status': { $nin: ['pending', 'paid'] } }
                ]
            },
            { $set: paymentDetails, $push: { attempts: attemptDetails } },
            { new: true, runValidators: true }
        );
        if (!payment) throw new HttpError(409, 'An M-Pesa payment request is already in progress for this order');
    } else {
        try {
            payment = await Payment.create({
                orderId: order._id,
                ...paymentDetails,
                attempts: [attemptDetails]
            });
        } catch (error) {
            if (error.code === 11000) throw new HttpError(409, 'An M-Pesa payment request is already in progress for this order');
            throw error;
        }
    }

    let response;
    let result;
    try {
        ({ response, data: result } = await darajaJson(`${darajaBaseUrl()}/mpesa/stkpush/v1/processrequest`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
            BusinessShortCode: config.MPESA_SHORTCODE,
            Password: stkPassword(config.MPESA_SHORTCODE, config.MPESA_PASSKEY, timestamp),
            Timestamp: timestamp,
            TransactionType: 'CustomerPayBillOnline',
            Amount: amount,
            PartyA: phone,
            PartyB: config.MPESA_SHORTCODE,
            PhoneNumber: phone,
            CallBackURL: config.MPESA_CALLBACK_URL,
            AccountReference: `ORD-${String(order._id).slice(-10)}`,
            TransactionDesc: 'E-commerce order payment'
        })
        }));
    } catch (error) {
        payment.status = 'failed';
        payment.resultDescription = error.message;
        const attempt = payment.attempts.find((entry) => entry.reference === reference);
        if (attempt) {
            attempt.status = 'failed';
            attempt.resultDescription = error.message;
        }
        await payment.save();
        throw error;
    }
    if (!response.ok || result.ResponseCode !== '0' || !result.CheckoutRequestID) {
        const message = result.errorMessage || result.ResponseDescription || 'M-Pesa could not start the payment request';
        payment.status = 'failed';
        payment.resultDescription = message;
        const attempt = payment.attempts.find((entry) => entry.reference === reference);
        if (attempt) {
            attempt.status = 'failed';
            attempt.resultDescription = message;
        }
        await payment.save();
        throw new HttpError(502, message);
    }
    payment.checkoutRequestId = result.CheckoutRequestID;
    payment.merchantRequestId = result.MerchantRequestID || '';
    const attempt = payment.attempts.find((entry) => entry.reference === reference);
    if (attempt) {
        attempt.checkoutRequestId = payment.checkoutRequestId;
        attempt.merchantRequestId = payment.merchantRequestId;
    }
    await payment.save();
    return { payment, message: result.CustomerMessage || 'STK push sent. Enter your M-Pesa PIN on your phone.' };
}

async function getByOrder(orderId, customerId) {
    return Payment.findOne({ orderId, customerId }).populate('orderId', 'total status');
}

async function getHistory(orderId, customerId) {
    const order = await Order.findOne({ _id: orderId, customerId }).select('_id');
    if (!order) throw new HttpError(404, 'Order not found');
    const payment = await Payment.findOne({ orderId: order._id, customerId })
        .select('attempts reference amount currency status phone receiptNumber resultCode resultDescription createdAt');
    if (!payment) return [];
    if (!payment.attempts.length) {
        return [{
            reference: payment.reference,
            amount: payment.amount,
            currency: payment.currency,
            status: payment.status,
            phone: payment.phone,
            receiptNumber: payment.receiptNumber,
            resultCode: payment.resultCode,
            resultDescription: payment.resultDescription,
            createdAt: payment.createdAt
        }];
    }
    return payment.attempts.slice().sort((left, right) => right.createdAt - left.createdAt);
}

async function updatePaidOrder(orderId) {
    await orderService.confirmPaidOrder(orderId);
}

async function processCallback(callback) {
    const metadata = callback && callback.Body && callback.Body.stkCallback;
    if (!metadata || !metadata.CheckoutRequestID) return;
    const payment = await Payment.findOne({
        $or: [
            { checkoutRequestId: metadata.CheckoutRequestID },
            { 'attempts.checkoutRequestId': metadata.CheckoutRequestID }
        ]
    });
    if (!payment) return;
    const attempt = payment.attempts.find((entry) => entry.checkoutRequestId === metadata.CheckoutRequestID);
    if (attempt && attempt.status === 'paid') {
        await updatePaidOrder(payment.orderId);
        return;
    }

    const config = darajaConfig();
    const token = await accessToken(config);
    const timestamp = darajaTimestamp();
    const { response, data: result } = await darajaJson(`${darajaBaseUrl()}/mpesa/stkpushquery/v1/query`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
            BusinessShortCode: config.MPESA_SHORTCODE,
            Password: stkPassword(config.MPESA_SHORTCODE, config.MPESA_PASSKEY, timestamp),
            Timestamp: timestamp,
            CheckoutRequestID: metadata.CheckoutRequestID
        })
    });
    if (!response.ok || result.ResultCode === undefined) {
        throw new HttpError(502, 'Unable to verify the M-Pesa transaction with Safaricom');
    }
    const resultCode = Number(result.ResultCode);
    if (!Number.isInteger(resultCode)) throw new HttpError(502, 'Safaricom returned an invalid M-Pesa transaction result');
    const items = metadata.CallbackMetadata && metadata.CallbackMetadata.Item || [];
    const callbackValue = (name) => items.find((item) => item.Name === name)?.Value;
    const receipt = callbackValue('MpesaReceiptNumber');
    const callbackAmount = Number(callbackValue('Amount'));
    const callbackPhone = String(callbackValue('PhoneNumber') || '');
    if (resultCode === 0 && (!receipt || callbackAmount !== (attempt || payment).amount || callbackPhone !== (attempt || payment).phone)) {
        throw new HttpError(409, 'M-Pesa callback details do not match the payment request');
    }

    const status = resultCode === 0 ? 'paid' : 'failed';
    const description = result.ResultDesc || metadata.ResultDesc || '';
    if (attempt) {
        attempt.resultCode = resultCode;
        attempt.resultDescription = description;
        attempt.status = status;
        attempt.receiptNumber = status === 'paid' ? String(receipt) : '';
    }
    const successfulAttempt = payment.attempts.find((entry) => entry.status === 'paid');
    if (payment.checkoutRequestId === metadata.CheckoutRequestID || !attempt) {
        payment.resultCode = resultCode;
        payment.resultDescription = description;
        payment.status = successfulAttempt ? 'paid' : status;
        payment.receiptNumber = successfulAttempt ? successfulAttempt.receiptNumber : '';
        if (successfulAttempt) {
            payment.resultCode = successfulAttempt.resultCode;
            payment.resultDescription = successfulAttempt.resultDescription;
        }
    } else if (successfulAttempt) {
        payment.status = 'paid';
        payment.resultCode = successfulAttempt.resultCode;
        payment.resultDescription = successfulAttempt.resultDescription;
        payment.receiptNumber = successfulAttempt.receiptNumber;
    }
    await payment.save();
    if (status === 'paid') await updatePaidOrder(payment.orderId);
}

module.exports = { createIntent, getByOrder, getHistory, processCallback };
