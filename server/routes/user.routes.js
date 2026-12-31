const express = require('express');
const userController = require('../controllers/user.controller');
const { authenticate, csrfProtect } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');
const validate = require('../middleware/validate.middleware');
const {
  userIdParamSchema,
  createUserSchema,
  updateUserSchema,
} = require('../validators/user.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', userController.getUsers);
router.post(
  '/',
  csrfProtect,
  authorizeRoles('admin'),
  validate(createUserSchema),
  userController.createUser
);
router.patch(
  '/:id',
  csrfProtect,
  authorizeRoles('admin'),
  validate(userIdParamSchema, 'params'),
  validate(updateUserSchema),
  userController.updateUser
);

module.exports = router;
