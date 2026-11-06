const express = require('express');
const controller = require('./controller');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
router.get('/product/:productId', controller.listForProduct);
router.post('/', protect, controller.create);
router.patch('/:id', protect, controller.update);
router.delete('/:id', protect, controller.remove);

module.exports = router;
