const express = require('express');
const controller = require('./controller');
const { protect } = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/authorizeRoles');

const router = express.Router();
router.use(protect, authorizeRoles('admin', 'seller'));
router.get('/', controller.list);
router.get('/:productId', controller.get);
router.put('/:productId', controller.setQuantity);

module.exports = router;
