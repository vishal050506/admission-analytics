const env = require('../config/env');
const ApiResponse = require('../utils/ApiResponse');
const authService = require('../services/auth.service');
const {
  generateCsrfToken,
  getAuthCookieOptions,
  getCsrfCookieOptions,
} = require('../utils/generateToken');

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const { user, token } = await authService.loginWithCredentials({
      email,
      password,
    });

    const csrfToken = generateCsrfToken();

    res.cookie(env.cookieName, token, getAuthCookieOptions());
    res.cookie('csrf_token', csrfToken, getCsrfCookieOptions());

    return res.status(200).json(
      new ApiResponse(200, { user, csrfToken }, 'Logged in successfully')
    );
  } catch (error) {
    return next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    res.clearCookie(env.cookieName, {
      httpOnly: true,
      secure: env.cookieSecure,
      sameSite: env.cookieSameSite,
      path: '/',
    });
    res.clearCookie('csrf_token', {
      httpOnly: false,
      secure: env.cookieSecure,
      sameSite: env.cookieSameSite,
      path: '/',
    });

    return res
      .status(200)
      .json(new ApiResponse(200, null, 'Logged out successfully'));
  } catch (error) {
    return next(error);
  }
};

const me = async (req, res, next) => {
  try {
    const user = authService.sanitizeUser(req.user);
    let csrfToken = req.cookies?.csrf_token;
    if (!csrfToken) {
      csrfToken = generateCsrfToken();
      res.cookie('csrf_token', csrfToken, getCsrfCookieOptions());
    }
    return res
      .status(200)
      .json(new ApiResponse(200, { user, csrfToken }, 'Authenticated user fetched'));
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  login,
  logout,
  me,
};
