const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Staff = require('../models/Staff');
const HttpError = require('../utils/HttpError');

async function register({ email, password, name }) {
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || password.length < 8) {
        throw new HttpError(400, 'A valid email and a password of at least 8 characters are required');
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (await Staff.exists({ email: normalizedEmail })) {
        throw new HttpError(409, 'User already exists');
    }

    const staff = await Staff.create({
        email: normalizedEmail,
        password: await bcrypt.hash(password, 10),
        name: typeof name === 'string' && name.trim() ? name.trim() : 'New User',
        department: 'Data Annotation',
        role: 'instructor'
    });

    return { id: staff._id, email: staff.email, role: staff.role };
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

    return { token, staff: { id: staff._id, email: staff.email, role: staff.role } };
}

module.exports = { register, login };
