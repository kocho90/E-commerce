const HttpError = require('../utils/HttpError');

const authorizeRoles = (...roles) => (req, res, next) => {
    const role = req.user && req.user.role;
    const isAdmin = role === 'admin' || role === 'super_admin';
    if (!req.user || !(roles.includes(role) || (roles.includes('admin') && isAdmin))) {
        return next(new HttpError(403, 'You are not allowed to perform this action'));
    }
    return next();
};

module.exports = authorizeRoles;
