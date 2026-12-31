const ApiResponse = require('../utils/ApiResponse');
const userService = require('../services/user.service');

const getUsers = async (req, res, next) => {
  try {
    const users = await userService.listScopedUsers(req.user);
    return res
      .status(200)
      .json(new ApiResponse(200, { users }, 'Users fetched successfully'));
  } catch (error) {
    return next(error);
  }
};

const createUser = async (req, res, next) => {
  try {
    const user = await userService.createUser(req.body);
    return res
      .status(201)
      .json(new ApiResponse(201, { user }, 'User created successfully'));
  } catch (error) {
    return next(error);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const user = await userService.updateUser(req.params.id, req.body);
    return res
      .status(200)
      .json(new ApiResponse(200, { user }, 'User updated successfully'));
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getUsers,
  createUser,
  updateUser,
};
