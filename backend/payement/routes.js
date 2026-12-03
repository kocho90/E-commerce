const express = require('express');
const controller = require('./controller');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
router.post('/mpesa/callback', controller.callback);
router.use(protect);
router.post('/:orderId/mpesa', controller.createIntent);
router.get('/order/:orderId/history', controller.getHistory);
router.get('/order/:orderId', controller.getByOrder);

module.exports = router;
