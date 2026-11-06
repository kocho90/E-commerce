const service = require('./service');
const HttpError = require('../utils/HttpError');

exports.list = async (req, res) => res.json({ customers: await service.list() });

exports.get = async (req, res, next) => {
    const customer = await service.getById(req.params.id);
    if (!customer) return next(new HttpError(404, 'Customer not found'));
    return res.json({ customer });
};

exports.create = async (req, res) => res.status(201).json({ customer: await service.create(req.body || {}) });

exports.getMine = async (req, res) => res.json({ customer: await service.getMine(req.user.id) });
exports.createMine = async (req, res) => res.status(201).json({ customer: await service.createMine(req.user.id, req.body || {}) });

exports.updateMine = async (req, res, next) => {
    const customer = await service.update(req.user.id, req.body || {});
    if (!customer) return next(new HttpError(404, 'Customer profile not found'));
    return res.json({ customer });
};

exports.update = async (req, res, next) => {
    const customer = await service.update(req.params.id, req.body || {});
    if (!customer) return next(new HttpError(404, 'Customer not found'));
    return res.json({ customer });
};

exports.remove = async (req, res, next) => {
    const customer = await service.remove(req.params.id);
    if (!customer) return next(new HttpError(404, 'Customer not found'));
    return res.status(204).end();
};
