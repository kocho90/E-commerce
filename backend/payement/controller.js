const service = require('./service');
const HttpError = require('../utils/HttpError');

exports.createIntent = async (req, res) => {
    const result = await service.createIntent(req.params.orderId, req.user.id, req.body && req.body.phone);
    res.status(201).json({
        ...result
    });
};

exports.getByOrder = async (req, res, next) => {
    const payment = await service.getByOrder(req.params.orderId, req.user.id);
    if (!payment) return next(new HttpError(404, 'Payment intent not found'));
    return res.json({ payment });
};

exports.getHistory = async (req, res) => {
    const payments = await service.getHistory(req.params.orderId, req.user.id);
    return res.json({ payments });
};

exports.callback = async (req, res, next) => {
    try {
        await service.processCallback(req.body);
        return res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
    } catch (error) {
        return next(error);
    }
};
