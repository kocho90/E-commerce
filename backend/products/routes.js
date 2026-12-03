const express = require('express');
const controller = require('./controller');
const { protect } = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/authorizeRoles');

const router = express.Router();
router.get('/', controller.list);
router.get('/:id', controller.get);
router.post('/', protect, authorizeRoles('admin', 'seller'), controller.create);
router.patch('/:id', protect, authorizeRoles('admin', 'seller'), controller.update);
router.delete('/:id', protect, authorizeRoles('admin', 'seller'), controller.remove);

module.exports = router;
