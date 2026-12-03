const service = require('./service');
const HttpError = require('../utils/HttpError');

exports.list = async (req, res) => res.json(await service.list(req.query));

exports.get = async (req, res, next) => {
    const product = await service.getById(req.params.id);
    if (!product) return next(new HttpError(404, 'Product not found'));
    return res.json({ product });
};

exports.create = async (req, res) => {
    const vendorId = req.user.role === 'seller' ? req.user.id : null;
    res.status(201).json({ product: await service.create(req.body || {}, vendorId) });
};

exports.update = async (req, res, next) => {
    const vendorId = req.user.role === 'seller' ? req.user.id : null;
    const product = await service.update(req.params.id, req.body || {}, vendorId);
    if (!product) return next(new HttpError(404, 'Product not found'));
    return res.json({ product });
};

exports.remove = async (req, res, next) => {
    const vendorId = req.user.role === 'seller' ? req.user.id : null;
    const product = await service.archive(req.params.id, vendorId);
    if (!product) return next(new HttpError(404, 'Product not found'));
    return res.json({ message: 'Product archived', product });
};
