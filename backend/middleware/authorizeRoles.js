const HttpError = require('../utils/HttpError');

const authorizeRoles = (...roles) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
        return next(new HttpError(403, 'You are not allowed to perform this action'));
    }
    return next();
};

module.exports = authorizeRoles;
