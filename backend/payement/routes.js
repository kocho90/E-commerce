const express = require('express');
const controller = require('./controller');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);
router.post('/:orderId/intent', controller.createIntent);
router.get('/order/:orderId', controller.getByOrder);

module.exports = router;
