const Category = require('../models/Category');

async function list() {
    return Category.find({ isActive: true }).sort({ name: 1 });
}

async function create(data) {
    return Category.create({ name: data.name, description: data.description });
}

async function update(id, data) {
    return Category.findOneAndUpdate(
        { _id: id, isActive: true },
        { $set: { name: data.name, description: data.description } },
        { new: true, runValidators: true }
    );
}

async function archive(id) {
    return Category.findOneAndUpdate({ _id: id, isActive: true }, { $set: { isActive: false } }, { new: true });
}

module.exports = { list, create, update, archive };
