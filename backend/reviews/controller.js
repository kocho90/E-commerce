const service = require('./service');
const HttpError = require('../utils/HttpError');

exports.listForProduct = async (req, res) => res.json({ reviews: await service.listForProduct(req.params.productId) });
exports.create = async (req, res) => res.status(201).json({ review: await service.create(req.user.id, req.body || {}) });

exports.update = async (req, res, next) => {
    const review = await service.update(req.params.id, req.user.id, req.body || {}, req.user.role === 'admin');
    if (!review) return next(new HttpError(404, 'Review not found'));
    return res.json({ review });
};

exports.remove = async (req, res, next) => {
    const review = await service.remove(req.params.id, req.user.id, req.user.role === 'admin');
    if (!review) return next(new HttpError(404, 'Review not found'));
    return res.status(204).end();
};
