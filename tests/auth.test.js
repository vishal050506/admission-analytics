const path = require('node:path');
module.paths.push(path.resolve(__dirname, '../server/node_modules'));

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const env = require('../server/config/env');
const User = require('../server/models/user.model');
const app = require('../server/app');
const {
  authorizeRoles,
  buildDataScope,
  canAccessRecord,
} = require('../server/middleware/role.middleware');

describe('MODULE 03: Authentication & RBAC', () => {
  let server;
  let baseUrl;

  const teamA = '676f05010000000000000001';
  const teamB = '676f05020000000000000002';

  const usersByEmail = new Map();
  const usersById = new Map();

  const originalFindOne = User.findOne;
  const originalFindById = User.findById;

  const extractCookiePair = (setCookieHeaders, name) => {
    const raw = setCookieHeaders.find((c) => c.startsWith(`${name}=`));
    if (!raw) return null;
    return raw.split(';')[0];
  };

  before(async () => {
    const passwordHash = await bcrypt.hash('SecurePass123!', 10);

    const fixtures = [
      {
        _id: '676f10010000000000000001',
        name: 'Admin User',
        email: 'admin@example.com',
        passwordHash,
        role: 'admin',
        currentTeamId: null,
        isActive: true,
      },
      {
        _id: '676f10020000000000000002',
        name: 'Manager Team A',
        email: 'manager@example.com',
        passwordHash,
        role: 'manager',
        currentTeamId: teamA,
        isActive: true,
      },
      {
        _id: '676f10030000000000000003',
        name: 'Counsellor One',
        email: 'counsellor@example.com',
        passwordHash,
        role: 'counsellor',
        currentTeamId: teamA,
        isActive: true,
      },
      {
        _id: '676f10040000000000000004',
        name: 'Inactive User',
        email: 'inactive@example.com',
        passwordHash,
        role: 'counsellor',
        currentTeamId: teamA,
        isActive: false,
      },
    ];

    for (const u of fixtures) {
      usersByEmail.set(u.email, u);
      usersById.set(u._id, u);
    }

    User.findOne = (query) => ({
      select: async () => usersByEmail.get(query.email) || null,
    });

    User.findById = (id) => ({
      select: async () => usersById.get(String(id)) || null,
    });

    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    User.findOne = originalFindOne;
    User.findById = originalFindById;
    await new Promise((resolve) => server.close(resolve));
  });

  it('allows valid login and sets httpOnly JWT + CSRF cookies', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'counsellor@example.com',
        password: 'SecurePass123!',
      }),
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.data.user.email, 'counsellor@example.com');
    assert.equal(body.data.user.passwordHash, undefined);
    assert.ok(body.data.csrfToken);

    const cookies = res.headers.getSetCookie();
    const authCookie = cookies.find((c) => c.startsWith(`${env.cookieName}=`));
    assert.ok(authCookie);
    assert.match(authCookie, /HttpOnly/i);
  });

  it('rejects invalid password with 401', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'counsellor@example.com',
        password: 'WrongPassword!',
      }),
    });

    assert.equal(res.status, 401);
    const body = await res.json();
    assert.equal(body.success, false);
  });

  it('rejects inactive user login with 403', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'inactive@example.com',
        password: 'SecurePass123!',
      }),
    });

    assert.equal(res.status, 403);
    const body = await res.json();
    assert.equal(body.success, false);
  });

  it('rejects missing authentication on /api/auth/me with 401', async () => {
    const res = await fetch(`${baseUrl}/api/auth/me`);
    assert.equal(res.status, 401);
  });

  it('rejects expired JWT token with 401', async () => {
    const expiredToken = jwt.sign(
      { sub: '676f10030000000000000003' },
      env.jwtSecret,
      { expiresIn: '-10s' }
    );

    const res = await fetch(`${baseUrl}/api/auth/me`, {
      headers: {
        Cookie: `${env.cookieName}=${expiredToken}`,
      },
    });

    assert.equal(res.status, 401);
    const body = await res.json();
    assert.match(body.message, /expired/i);
  });

  it('enforces CSRF protection on logout and succeeds with valid token', async () => {
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@example.com',
        password: 'SecurePass123!',
      }),
    });

    const cookies = loginRes.headers.getSetCookie();
    const authPair = extractCookiePair(cookies, env.cookieName);
    const csrfPair = extractCookiePair(cookies, 'csrf_token');
    const csrfToken = csrfPair.split('=')[1];

    // Missing CSRF header -> 403
    const failLogout = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: {
        Cookie: `${authPair}; ${csrfPair}`,
      },
    });
    assert.equal(failLogout.status, 403);

    // Valid CSRF header -> 200
    const okLogout = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: {
        Cookie: `${authPair}; ${csrfPair}`,
        'X-CSRF-Token': csrfToken,
      },
    });
    assert.equal(okLogout.status, 200);
  });

  it('enforces Admin full access', () => {
    const admin = usersById.get('676f10010000000000000001');
    let nextErr = null;
    authorizeRoles('admin')({ user: admin }, {}, (err) => {
      nextErr = err || null;
    });
    assert.equal(nextErr, null);
    assert.deepEqual(buildDataScope(admin), {});
    assert.equal(
      canAccessRecord(admin, { ownerId: 'other', boardTeamId: teamB }),
      true
    );
  });

  it('enforces Manager team restrictions', () => {
    const manager = usersById.get('676f10020000000000000002');
    let adminErr = null;
    authorizeRoles('admin')({ user: manager }, {}, (err) => {
      adminErr = err;
    });
    assert.equal(adminErr.statusCode, 403);

    assert.deepEqual(buildDataScope(manager), { boardTeamId: teamA });
    assert.equal(
      canAccessRecord(manager, { ownerId: 'someone', boardTeamId: teamA }),
      true
    );
    assert.equal(
      canAccessRecord(manager, { ownerId: 'someone', boardTeamId: teamB }),
      false
    );
  });

  it('enforces Counsellor ownership restrictions', () => {
    const counsellor = usersById.get('676f10030000000000000003');
    let managerErr = null;
    authorizeRoles('admin', 'manager')({ user: counsellor }, {}, (err) => {
      managerErr = err;
    });
    assert.equal(managerErr.statusCode, 403);

    assert.deepEqual(buildDataScope(counsellor), { ownerId: counsellor._id });
    assert.equal(
      canAccessRecord(counsellor, {
        ownerId: counsellor._id,
        boardTeamId: teamA,
      }),
      true
    );
    assert.equal(
      canAccessRecord(counsellor, {
        ownerId: '676f10020000000000000002',
        boardTeamId: teamA,
      }),
      false
    );
  });
});
