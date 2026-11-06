const authService = require('./service');

exports.register = async (req, res) => {
    const staff = await authService.register(req.body || {});
    res.status(201).json({ message: 'Registration successful', staff });
};

exports.login = async (req, res) => {
    const result = await authService.login(req.body || {});
    res.status(200).json({ message: 'Login successful', ...result });
};

exports.dashboard = (req, res) => {
    res.status(200).json({ message: `Welcome to the dashboard, instructor ${req.user.id}` });
};
