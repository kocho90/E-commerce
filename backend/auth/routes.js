const express = require('express');
const controller = require('./controller');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', controller.register);
router.post('/login', controller.login);
router.get('/dashboard', protect, controller.dashboard);

module.exports = router;
