const express = require('express');
const controller = require('./controller');
const { protect } = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/authorizeRoles');

const router = express.Router();
router.use(protect);
router.get('/', controller.list);
router.post('/checkout', controller.checkout);
router.get('/:id', controller.get);
router.patch('/:id/status', authorizeRoles('admin'), controller.updateStatus);

module.exports = router;
