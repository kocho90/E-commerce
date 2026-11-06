const service = require('./service');
const HttpError = require('../utils/HttpError');

exports.list = async (req, res) => res.json({ categories: await service.list() });
exports.create = async (req, res) => res.status(201).json({ category: await service.create(req.body || {}) });

exports.update = async (req, res, next) => {
    const category = await service.update(req.params.id, req.body || {});
    if (!category) return next(new HttpError(404, 'Category not found'));
    return res.json({ category });
};

exports.remove = async (req, res, next) => {
    const category = await service.archive(req.params.id);
    if (!category) return next(new HttpError(404, 'Category not found'));
    return res.json({ message: 'Category archived', category });
};
