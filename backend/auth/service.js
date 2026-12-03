const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const Staff = require('../models/Staff');
const Customer = require('../models/Customer');
const HttpError = require('../utils/HttpError');

async function register({ email, password, confirmPassword, name, phone = '', role = 'customer' }) {
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || password.length < 8) {
        throw new HttpError(400, 'A valid email and a password of at least 8 characters are required');
    }
    if (confirmPassword !== undefined && password !== confirmPassword) {
        throw new HttpError(400, 'Passwords do not match');
    }
    if (typeof name !== 'string' || !name.trim()) {
        throw new HttpError(400, 'Full name is required');
    }
    if (!['customer', 'seller'].includes(role)) {
        throw new HttpError(400, 'Role must be customer or seller');
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (await Staff.exists({ email: normalizedEmail })) {
        throw new HttpError(409, 'User already exists');
    }

    const staff = await Staff.create({
        email: normalizedEmail,
        password: await bcrypt.hash(password, 10),
        name: typeof name === 'string' && name.trim() ? name.trim() : 'New User',
        role,
        phone: typeof phone === 'string' ? phone.trim() : ''
    });
    if (role === 'customer') {
        await Customer.create({ _id: staff._id, name: staff.name, email: staff.email, phone: staff.phone });
    }

    return { id: staff._id, email: staff.email, name: staff.name, role: staff.role };
}

async function login({ email, password }) {
    if (typeof email !== 'string' || typeof password !== 'string') {
        throw new HttpError(400, 'Email and password are required');
    }

    const staff = await Staff.findOne({ email: email.trim().toLowerCase() });
    if (!staff || !await bcrypt.compare(password, staff.password)) {
        throw new HttpError(401, 'Invalid credentials');
    }

    const token = jwt.sign(
        { id: staff._id, role: staff.role },
        process.env.JWT_SECRET || 'supersecretkey',
        { expiresIn: '1d' }
    );

    const user = { id: staff._id, email: staff.email, name: staff.name, role: staff.role };
    return { token, user, staff: user };
}

async function changePassword(userId, { currentPassword, newPassword }) {
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || newPassword.length < 8) {
        throw new HttpError(400, 'Current password and a new password of at least 8 characters are required');
    }
    const staff = await Staff.findById(userId);
    if (!staff || !await bcrypt.compare(currentPassword, staff.password)) {
        throw new HttpError(401, 'Current password is incorrect');
    }
    staff.password = await bcrypt.hash(newPassword, 10);
    await staff.save();
    return { message: 'Password updated successfully' };
}

async function requestPasswordReset({ email }) {
    if (typeof email !== 'string' || !email.trim()) {
        throw new HttpError(400, 'Email address is required');
    }
    const normalizedEmail = email.trim().toLowerCase();
    const staff = await Staff.findOne({ email: normalizedEmail }).select('+passwordResetTokenHash +passwordResetExpires');
    if (!staff) {
        return { message: 'If an account exists for that email, a reset link has been sent.' };
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    staff.passwordResetTokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    staff.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000);
    await staff.save();

    const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');
    const resetLink = `${frontendUrl}/reset-password/${rawToken}`;
    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
        const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: Number(process.env.SMTP_PORT || 587),
            secure: process.env.SMTP_SECURE === 'true',
            auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        });
        await transporter.sendMail({
            from: process.env.SMTP_FROM || process.env.SMTP_USER,
            to: normalizedEmail,
            subject: 'Reset your Kocho account password',
            text: `Use this link to reset your password: ${resetLink}\nThis link expires in 1 hour.`,
            html: `<p>Use this link to reset your Kocho password:</p><p><a href="${resetLink}">Reset password</a></p><p>This link expires in 1 hour.</p>`
        });
    }
    return { message: 'If an account exists for that email, a reset link has been sent.', resetLink: process.env.NODE_ENV === 'development' ? resetLink : undefined };
}

async function resetPassword({ token, password, confirmPassword }) {
    if (typeof token !== 'string' || typeof password !== 'string' || password.length < 8) {
        throw new HttpError(400, 'A valid reset token and password of at least 8 characters are required');
    }
    if (confirmPassword !== undefined && password !== confirmPassword) {
        throw new HttpError(400, 'Passwords do not match');
    }
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const staff = await Staff.findOne({
        passwordResetTokenHash: tokenHash,
        passwordResetExpires: { $gt: new Date() }
    }).select('+passwordResetTokenHash +passwordResetExpires');
    if (!staff) {
        throw new HttpError(400, 'Reset link is invalid or has expired');
    }
    staff.password = await bcrypt.hash(password, 10);
    staff.passwordResetTokenHash = null;
    staff.passwordResetExpires = null;
    await staff.save();
    return { message: 'Password reset successful' };
}

async function bootstrapAdmin({ email, password, name, setupKey }) {
    const configuredKey = process.env.INITIAL_ADMIN_SETUP_KEY;
    if (!configuredKey || typeof setupKey !== 'string' || setupKey !== configuredKey) {
        throw new HttpError(403, 'Admin setup is not authorized');
    }
    if (await Staff.exists({ role: { $in: ['admin', 'super_admin'] } })) {
        throw new HttpError(409, 'A super admin has already been configured');
    }
    if (typeof email !== 'string' || typeof password !== 'string' || password.length < 12) {
        throw new HttpError(400, 'A valid email and a password of at least 12 characters are required');
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (await Staff.exists({ email: normalizedEmail })) {
        throw new HttpError(409, 'An account with that email already exists');
    }
    const staff = await Staff.create({
        email: normalizedEmail,
        password: await bcrypt.hash(password, 12),
        name: typeof name === 'string' && name.trim() ? name.trim() : 'Super Admin',
        role: 'super_admin'
    });
    return { id: staff._id, email: staff.email, name: staff.name, role: staff.role };
}

module.exports = { register, login, changePassword, bootstrapAdmin, requestPasswordReset, resetPassword };
