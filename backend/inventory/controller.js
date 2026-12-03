const service = require('./service');
const HttpError = require('../utils/HttpError');

exports.list = async (req, res) => res.json({ inventory: await service.list(req.user.role === 'seller' ? req.user.id : null) });

exports.get = async (req, res, next) => {
    const inventory = await service.getByProduct(req.params.productId);
    if (!inventory) return next(new HttpError(404, 'Inventory record not found'));
    return res.json({ inventory });
};

exports.setQuantity = async (req, res) => {
    const vendorId = req.user.role === 'seller' ? req.user.id : null;
    const inventory = await service.setQuantity(req.params.productId, req.body && req.body.quantity, vendorId);
    res.json({ inventory });
};
