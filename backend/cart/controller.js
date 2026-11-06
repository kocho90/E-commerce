const service = require('./service');

exports.get = async (req, res) => res.json({ cart: await service.get(req.user.id) });
exports.addItem = async (req, res) => {
    const cart = await service.addItem(req.user.id, req.body && req.body.productId, req.body && req.body.quantity);
    res.status(200).json({ cart });
};
exports.updateItem = async (req, res) => {
    const cart = await service.updateItem(req.user.id, req.params.productId, req.body && req.body.quantity);
    res.json({ cart });
};
exports.removeItem = async (req, res) => res.json({ cart: await service.removeItem(req.user.id, req.params.productId) });
exports.clear = async (req, res) => res.json({ cart: await service.clear(req.user.id) });
