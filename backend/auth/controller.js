const authService = require('./service');

exports.register = async (req, res) => {
    const staff = await authService.register(req.body || {});
    res.status(201).json({ message: 'Registration successful', staff });
};

exports.login = async (req, res) => {
    const result = await authService.login(req.body || {});
    res.status(200).json({ message: 'Login successful', ...result });
};

exports.bootstrapAdmin = async (req, res) => {
    const user = await authService.bootstrapAdmin({
        ...(req.body || {}),
        setupKey: req.get('x-admin-setup-key')
    });
    res.status(201).json({ message: 'Super admin configured', user });
};

exports.changePassword = async (req, res) => {
    const result = await authService.changePassword(req.user.id, req.body || {});
    res.status(200).json(result);
};

exports.requestPasswordReset = async (req, res) => {
    const result = await authService.requestPasswordReset(req.body || {});
    res.status(200).json(result);
};

exports.resetPassword = async (req, res) => {
    const result = await authService.resetPassword(req.body || {});
    res.status(200).json(result);
};

exports.logout = async (req, res) => {
    res.status(200).json({ message: 'Logged out successfully' });
};

exports.dashboard = (req, res) => {
    res.status(200).json({ message: `Welcome to your dashboard, ${req.user.role} ${req.user.id}` });
};
