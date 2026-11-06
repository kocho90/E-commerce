const express = require('express');
const controller = require('./controller');
const { protect } = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/authorizeRoles');

const router = express.Router();
router.use(protect);
router.get('/me', controller.getMine);
router.post('/me', controller.createMine);
router.patch('/me', controller.updateMine);
router.get('/', authorizeRoles('admin'), controller.list);
router.post('/', authorizeRoles('admin'), controller.create);
router.get('/:id', authorizeRoles('admin'), controller.get);
router.patch('/:id', authorizeRoles('admin'), controller.update);
router.delete('/:id', authorizeRoles('admin'), controller.remove);

module.exports = router;
