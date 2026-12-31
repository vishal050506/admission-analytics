const path = require('node:path');
module.paths.push(path.resolve(__dirname, '../server/node_modules'));

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const env = require('../server/config/env');
const User = require('../server/models/user.model');
const Dashboard = require('../server/models/dashboard.model');
const app = require('../server/app');

describe('MODULE 09: Custom Dashboards API & Authorization', () => {
  let server;
  let baseUrl;

  const teamA = '676f05010000000000000001';
  const teamB = '676f05020000000000000002';

  const ownerId = '676f10030000000000000003';
  const teammateId = '676f10040000000000000004';
  const outsiderId = '676f10050000000000000005';

  const usersById = new Map([
    [ownerId, { _id: ownerId, name: 'Owner', email: 'o@a.com', role: 'manager', currentTeamId: teamA, isActive: true }],
    [teammateId, { _id: teammateId, name: 'Teammate', email: 't@a.com', role: 'counsellor', currentTeamId: teamA, isActive: true }],
    [outsiderId, { _id: outsiderId, name: 'Outsider', email: 'x@b.com', role: 'counsellor', currentTeamId: teamB, isActive: true }],
  ]);

  const dashId = '676f40010000000000000001';
  let storedDash = {
    _id: dashId,
    name: 'Team A Board',
    createdBy: ownerId,
    visibility: 'team',
    sharedWithTeams: [teamA],
    charts: [],
    save: async function () { return this; },
    toObject: function () {
      return {
        _id: this._id,
        name: this.name,
        createdBy: this.createdBy,
        visibility: this.visibility,
        sharedWithTeams: this.sharedWithTeams,
        charts: this.charts,
      };
    },
  };

  const originals = {
    userFindById: User.findById,
    dashCreate: Dashboard.create,
    dashFindById: Dashboard.findById,
  };

  const authHeaders = (userId) => {
    const token = jwt.sign({ sub: userId }, env.jwtSecret, { expiresIn: '1h' });
    const csrf = 'dash_csrf_123';
    return {
      'Content-Type': 'application/json',
      Cookie: `${env.cookieName}=${token}; csrf_token=${csrf}`,
      'X-CSRF-Token': csrf,
    };
  };

  before(async () => {
    User.findById = (id) => ({ select: async () => usersById.get(String(id)) || null });

    Dashboard.create = async (doc) => ({ ...doc, _id: dashId });
    Dashboard.findById = (id) => {
      const found = String(id) === dashId ? storedDash : null;
      return {
        populate: () => ({ lean: async () => (found ? found.toObject() : null) }),
        then: (resolve) => resolve(found),
      };
    };

    await new Promise((resolve) => {
      server = app.listen(0, () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        resolve();
      });
    });
  });

  after(async () => {
    User.findById = originals.userFindById;
    Dashboard.create = originals.dashCreate;
    Dashboard.findById = originals.dashFindById;
    await new Promise((resolve) => server.close(resolve));
  });

  it('creates a dashboard with valid allowlisted chart configuration', async () => {
    const res = await fetch(`${baseUrl}/api/dashboards`, {
      method: 'POST',
      headers: authHeaders(ownerId),
      body: JSON.stringify({
        name: 'Team A Board',
        visibility: 'team',
        charts: [
          {
            widgetId: 'w_1',
            title: 'Leads by Source',
            dataSource: 'leads',
            chartType: 'pie',
            metric: 'leads_by_source',
            layout: { x: 0, y: 0, w: 6, h: 4 },
          },
        ],
      }),
    });

    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.data.dashboard.name, 'Team A Board');
    assert.equal(String(body.data.dashboard.createdBy), ownerId);
  });

  it('rejects invalid chart metric or raw filter operators with 400', async () => {
    const res = await fetch(`${baseUrl}/api/dashboards`, {
      method: 'POST',
      headers: authHeaders(ownerId),
      body: JSON.stringify({
        name: 'Bad Board',
        charts: [
          {
            widgetId: 'w_bad',
            title: 'Bad Chart',
            dataSource: 'leads',
            chartType: 'bar',
            metric: 'total_revenue', // invalid for leads
          },
        ],
      }),
    });

    assert.equal(res.status, 400);
  });

  it('allows teammate to view team-shared dashboard, blocks outsider, and blocks non-owner edits', async () => {
    const teammateView = await fetch(`${baseUrl}/api/dashboards/${dashId}`, {
      headers: authHeaders(teammateId),
    });
    assert.equal(teammateView.status, 200);

    const outsiderView = await fetch(`${baseUrl}/api/dashboards/${dashId}`, {
      headers: authHeaders(outsiderId),
    });
    assert.equal(outsiderView.status, 403);

    const teammateEdit = await fetch(`${baseUrl}/api/dashboards/${dashId}`, {
      method: 'PATCH',
      headers: authHeaders(teammateId),
      body: JSON.stringify({ name: 'Hijacked' }),
    });
    assert.equal(teammateEdit.status, 403);

    const ownerEdit = await fetch(`${baseUrl}/api/dashboards/${dashId}`, {
      method: 'PATCH',
      headers: authHeaders(ownerId),
      body: JSON.stringify({
        charts: [
          {
            widgetId: 'w_1',
            title: 'Updated Chart',
            dataSource: 'leads',
            chartType: 'bar',
            metric: 'leads_by_program',
            layout: { x: 6, y: 0, w: 6, h: 4 },
          },
        ],
      }),
    });
    assert.equal(ownerEdit.status, 200);
    const body = await ownerEdit.json();
    assert.equal(body.data.dashboard.charts[0].layout.x, 6);
  });

  it('prevents counsellors from creating team-shared dashboards and managers from sharing with other teams', async () => {
    const counsellorShare = await fetch(`${baseUrl}/api/dashboards`, {
      method: 'POST',
      headers: authHeaders(teammateId),
      body: JSON.stringify({
        name: 'Counsellor Team Board',
        visibility: 'team',
      }),
    });
    assert.equal(counsellorShare.status, 403);

    const managerCrossTeamShare = await fetch(`${baseUrl}/api/dashboards`, {
      method: 'POST',
      headers: authHeaders(ownerId),
      body: JSON.stringify({
        name: 'Cross Team Board',
        visibility: 'team',
        sharedWithTeams: [teamB],
      }),
    });
    assert.equal(managerCrossTeamShare.status, 403);
  });
});
