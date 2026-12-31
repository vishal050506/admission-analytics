const path = require('node:path');
module.paths.push(path.resolve(__dirname, '../server/node_modules'));

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const env = require('../server/config/env');
const User = require('../server/models/user.model');
const Lead = require('../server/models/lead.model');
const app = require('../server/app');

describe('MODULE 10: Chart Drill-down Consistency & RBAC', () => {
  let server;
  let baseUrl;

  const teamA = '676f05010000000000000001';
  const managerAId = '676f10020000000000000002';
  const counsellorA1Id = '676f10030000000000000003';
  const counsellorB1Id = '676f10040000000000000004';

  const usersById = new Map([
    [managerAId, { _id: managerAId, name: 'Mgr A', email: 'm@a.com', role: 'manager', currentTeamId: teamA, isActive: true }],
    [counsellorA1Id, { _id: counsellorA1Id, name: 'C A1', email: 'c@a.com', role: 'counsellor', currentTeamId: teamA, isActive: true }],
  ]);

  let lastAggregatePipeline = null;
  let lastLeadFindQuery = null;

  const originals = {
    userFindById: User.findById,
    leadAggregate: Lead.aggregate,
    leadFind: Lead.find,
    leadCount: Lead.countDocuments,
  };

  const authHeaders = (userId) => {
    const token = jwt.sign({ sub: userId }, env.jwtSecret, { expiresIn: '1h' });
    const csrf = 'drill_csrf_123';
    return {
      'Content-Type': 'application/json',
      Cookie: `${env.cookieName}=${token}; csrf_token=${csrf}`,
      'X-CSRF-Token': csrf,
    };
  };

  before(async () => {
    User.findById = (id) => ({ select: async () => usersById.get(String(id)) || null });

    Lead.aggregate = async (pipeline) => {
      lastAggregatePipeline = pipeline;
      return [{ key: 'Google Ads', label: 'Google Ads', value: 42 }];
    };

    Lead.find = (q) => {
      lastLeadFindQuery = q;
      return {
        select() { return this; },
        populate() { return this; },
        sort() { return this; },
        skip() { return this; },
        limit() { return this; },
        lean: async () => [
          {
            _id: '676f20010000000000000001',
            normalizedPhone: '+919000000001',
            source: 'Google Ads',
            status: 'open',
          },
        ],
      };
    };
    Lead.countDocuments = async () => 42;

    await new Promise((resolve) => {
      server = app.listen(0, () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        resolve();
      });
    });
  });

  after(async () => {
    User.findById = originals.userFindById;
    Lead.aggregate = originals.leadAggregate;
    Lead.find = originals.leadFind;
    Lead.countDocuments = originals.leadCount;
    await new Promise((resolve) => server.close(resolve));
  });

  it('rejects arbitrary dimension names and missing targetDimension in breakdown mode', async () => {
    const r1 = await fetch(`${baseUrl}/api/analytics/drilldown`, {
      method: 'POST',
      headers: authHeaders(managerAId),
      body: JSON.stringify({
        dataSource: 'leads',
        metric: 'leads_by_counsellor',
        selections: [{ dimension: 'passwordHash', value: 'x' }],
        mode: 'records',
      }),
    });
    assert.equal(r1.status, 400);

    const r2 = await fetch(`${baseUrl}/api/analytics/drilldown`, {
      method: 'POST',
      headers: authHeaders(managerAId),
      body: JSON.stringify({
        dataSource: 'leads',
        metric: 'leads_by_counsellor',
        selections: [{ dimension: 'counsellor', value: counsellorA1Id }],
        mode: 'breakdown',
      }),
    });
    assert.equal(r2.status, 400);
  });

  it('preserves filters, selections, and Manager team scope in Level 2 breakdown', async () => {
    const res = await fetch(`${baseUrl}/api/analytics/drilldown`, {
      method: 'POST',
      headers: authHeaders(managerAId),
      body: JSON.stringify({
        dataSource: 'leads',
        metric: 'leads_by_counsellor',
        filters: { status: 'open' },
        selections: [{ dimension: 'counsellor', value: counsellorB1Id }],
        mode: 'breakdown',
        targetDimension: 'source',
      }),
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.total, 42);
    // $and must contain both manager's boardTeamId AND the clicked ownerId
    const rootMatch = lastAggregatePipeline[0].$match;
    assert.ok(Array.isArray(rootMatch.$and));
    const hasTeamScope = JSON.stringify(rootMatch).includes(teamA);
    assert.equal(hasTeamScope, true);
  });

  it('preserves Counsellor ownership scope and matches chart total in Level 3 records', async () => {
    const res = await fetch(`${baseUrl}/api/analytics/drilldown`, {
      method: 'POST',
      headers: authHeaders(counsellorA1Id),
      body: JSON.stringify({
        dataSource: 'leads',
        metric: 'leads_by_counsellor',
        selections: [
          { dimension: 'counsellor', value: counsellorB1Id },
          { dimension: 'source', value: 'Google Ads' },
        ],
        mode: 'records',
        page: 1,
        limit: 15,
      }),
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.pagination.total, 42);
    assert.equal(body.data.items.length, 1);
    // Must still include counsellorA1Id in $and so counsellorB1Id cannot leak records
    assert.ok(Array.isArray(lastLeadFindQuery.$and));
    assert.equal(
      String(lastLeadFindQuery.$and[0].ownerId),
      counsellorA1Id
    );
  });
});
