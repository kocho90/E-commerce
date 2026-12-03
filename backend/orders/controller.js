const service = require('./service');
const HttpError = require('../utils/HttpError');

exports.list = async (req, res) => {
    const orders = await service.list(req.user.id, ['admin', 'super_admin'].includes(req.user.role));
    res.json({ orders });
};

exports.get = async (req, res, next) => {
    const order = await service.getById(req.params.id, req.user.id, ['admin', 'super_admin'].includes(req.user.role));
    if (!order) return next(new HttpError(404, 'Order not found'));
    return res.json({ order });
};

exports.checkout = async (req, res) => {
    const order = await service.checkout(req.user.id, req.body && req.body.shippingAddress);
    res.status(201).json({ order });
};

exports.updateStatus = async (req, res, next) => {
    const order = await service.updateStatus(req.params.id, req.body && req.body.status);
    if (!order) return next(new HttpError(404, 'Order not found'));
    return res.json({ order });
};
