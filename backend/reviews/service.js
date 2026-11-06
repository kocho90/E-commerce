const Product = require('../models/Product');
const Review = require('../models/Review');
const HttpError = require('../utils/HttpError');

async function listForProduct(productId) {
    return Review.find({ productId }).sort({ createdAt: -1 }).populate('customerId', 'name');
}

async function create(customerId, data) {
    if (!await Product.exists({ _id: data.productId, isActive: true })) {
        throw new HttpError(404, 'Product not found');
    }
    return Review.create({
        productId: data.productId,
        customerId,
        rating: data.rating,
        comment: data.comment
    });
}

async function update(id, customerId, data, isAdmin) {
    const filter = isAdmin ? { _id: id } : { _id: id, customerId };
    return Review.findOneAndUpdate(
        filter,
        { $set: { rating: data.rating, comment: data.comment } },
        { new: true, runValidators: true }
    );
}

async function remove(id, customerId, isAdmin) {
    const filter = isAdmin ? { _id: id } : { _id: id, customerId };
    return Review.findOneAndDelete(filter);
}

module.exports = { listForProduct, create, update, remove };
