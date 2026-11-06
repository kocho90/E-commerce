const service = require('./service');
const HttpError = require('../utils/HttpError');

exports.createIntent = async (req, res) => {
    const result = await service.createIntent(req.params.orderId, req.user.id);
    res.status(201).json({
        message: 'Demo payment intent created; no payment was collected',
        ...result
    });
};

exports.getByOrder = async (req, res, next) => {
    const payment = await service.getByOrder(req.params.orderId, req.user.id);
    if (!payment) return next(new HttpError(404, 'Payment intent not found'));
    return res.json({ payment, simulated: true });
};
