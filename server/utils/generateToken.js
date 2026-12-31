const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');

const signAuthToken = (payload) => {
  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
};

const verifyAuthToken = (token) => {
  return jwt.verify(token, env.jwtSecret);
};

const generateCsrfToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

const getAuthCookieOptions = () => ({
  httpOnly: true,
  secure: env.nodeEnv === 'production',
  sameSite: env.cookieSameSite,
  maxAge: env.cookieMaxAgeMs,
  path: '/',
});

const getCsrfCookieOptions = () => ({
  httpOnly: false,
  secure: env.nodeEnv === 'production',
  sameSite: env.cookieSameSite,
  maxAge: env.cookieMaxAgeMs,
  path: '/',
});

module.exports = {
  signAuthToken,
  verifyAuthToken,
  generateCsrfToken,
  getAuthCookieOptions,
  getCsrfCookieOptions,
};
