const express = require('express');
const controller = require('./controller');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', controller.register);
router.post('/login', controller.login);
router.post('/forgot-password', controller.requestPasswordReset);
router.post('/reset-password', controller.resetPassword);
router.post('/logout', protect, controller.logout);
router.post('/bootstrap-admin', controller.bootstrapAdmin);
router.get('/dashboard', protect, controller.dashboard);
router.post('/change-password', protect, controller.changePassword);

module.exports = router;
