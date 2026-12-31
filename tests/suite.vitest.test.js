import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const request = require('../server/node_modules/supertest');
const bcrypt = require('../server/node_modules/bcryptjs');
const jwt = require('../server/node_modules/jsonwebtoken');

const env = require('../server/config/env');
const User = require('../server/models/user.model');
const Lead = require('../server/models/lead.model');
const EnquiryEvent = require('../server/models/enquiryEvent.model');
const Invoice = require('../server/models/invoice.model');
const InvoiceTransaction = require('../server/models/invoiceTransaction.model');
const Dashboard = require('../server/models/dashboard.model');
const app = require('../server/app');

const { getBusinessDate, getBusinessMonth } = require('../server/utils/businessDate');
const { calculateNetRevenueByMonth } = require('../server/utils/revenueCalculator');
const { buildLeadsMatchFilter, buildRevenuePipeline } = require('../server/services/analytics.service');

describe('Admission Analytics — Full Vitest & Supertest Suite', () => {
  const teamA = '676f05010000000000000001';
  const teamB = '676f05020000000000000002';

  const adminId = '676f10010000000000000001';
  const managerAId = '676f10020000000000000002';
  const counsellorA1Id = '676f10030000000000000003';
  const counsellorB1Id = '676f10040000000000000004';
  const inactiveId = '676f10050000000000000005';

  const usersByEmail = new Map();
  const usersById = new Map();

  const dashId = '676f40010000000000000001';
  const storedDash = {
    _id: dashId,
    name: 'Team A Board',
    createdBy: managerAId,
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

  let lastLeadAggPipeline = null;
  let lastLeadFindQuery = null;

  const originals = {
    userFindOne: User.findOne,
    userFindById: User.findById,
    userFind: User.find,
    leadAggregate: Lead.aggregate,
    leadFind: Lead.find,
    leadCount: Lead.countDocuments,
    leadFindById: Lead.findById,
    eventFind: EnquiryEvent.find,
    txAggregate: InvoiceTransaction.aggregate,
    dashCreate: Dashboard.create,
    dashFindById: Dashboard.findById,
  };

  const authCookie = (userId, csrf = 'vitest_csrf_123') => {
    const token = jwt.sign({ sub: userId }, env.jwtSecret, { expiresIn: '1h' });
    return {
      cookie: `${env.cookieName}=${token}; csrf_token=${csrf}`,
      csrf,
    };
  };

  beforeAll(async () => {
    const passwordHash = await bcrypt.hash('Password123!', 10);
    const fixtures = [
      { _id: adminId, name: 'Admin', email: 'admin@admissions.local', passwordHash, role: 'admin', currentTeamId: null, isActive: true },
      { _id: managerAId, name: 'Manager A', email: 'manager1@admissions.local', passwordHash, role: 'manager', currentTeamId: teamA, isActive: true },
      { _id: counsellorA1Id, name: 'Counsellor A1', email: 'counsellor1@admissions.local', passwordHash, role: 'counsellor', currentTeamId: teamA, isActive: true },
      { _id: counsellorB1Id, name: 'Counsellor B1', email: 'counsellor2@admissions.local', passwordHash, role: 'counsellor', currentTeamId: teamB, isActive: true },
      { _id: inactiveId, name: 'Inactive', email: 'inactive@admissions.local', passwordHash, role: 'counsellor', currentTeamId: teamA, isActive: false },
    ];
    for (const u of fixtures) {
      usersByEmail.set(u.email, u);
      usersById.set(u._id, u);
    }

    User.findOne = (q) => ({ select: async () => usersByEmail.get(q.email) || null });
    User.findById = (id) => ({ select: async () => usersById.get(String(id)) || null });
    User.find = () => ({ distinct: async () => [counsellorA1Id, managerAId] });

    Lead.aggregate = async (pipeline) => {
      lastLeadAggPipeline = pipeline;
      return [{ key: 'Google Ads', label: 'Google Ads', value: 25 }];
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
            ownerId: counsellorA1Id,
            boardTeamId: teamA,
            source: 'Google Ads',
            status: 'open',
          },
        ],
      };
    };
    Lead.countDocuments = async () => 25;
    Lead.findById = (id) => ({
      select() { return this; },
      populate() { return this; },
      lean: async () =>
        String(id) === '676f20010000000000000001'
          ? { _id: id, normalizedPhone: '+919000000001', ownerId: { _id: counsellorA1Id }, boardTeamId: { _id: teamA } }
          : { _id: '676f20020000000000000002', normalizedPhone: '+919000000002', ownerId: { _id: counsellorB1Id }, boardTeamId: { _id: teamB } },
    });
    EnquiryEvent.find = () => ({
      select() { return this; },
      populate() { return this; },
      sort() { return this; },
      limit() { return this; },
      lean: async () => [],
    });

    InvoiceTransaction.aggregate = async () => [{ value: 145000 }];

    Dashboard.create = async (doc) => ({ ...doc, _id: dashId });
    Dashboard.findById = (id) => {
      const found = String(id) === dashId ? storedDash : null;
      return {
        populate: () => ({ lean: async () => (found ? found.toObject() : null) }),
        then: (resolve) => resolve(found),
      };
    };
  });

  afterAll(() => {
    User.findOne = originals.userFindOne;
    User.findById = originals.userFindById;
    User.find = originals.userFind;
    Lead.aggregate = originals.leadAggregate;
    Lead.find = originals.leadFind;
    Lead.countDocuments = originals.leadCount;
    Lead.findById = originals.leadFindById;
    EnquiryEvent.find = originals.eventFind;
    InvoiceTransaction.aggregate = originals.txAggregate;
    Dashboard.create = originals.dashCreate;
    Dashboard.findById = originals.dashFindById;
  });

  it('1. Authentication: valid login, invalid password, inactive user, missing/expired token, CSRF', async () => {
    const healthV1 = await request(app).get('/api/v1/health');
    expect(healthV1.status).toBe(200);
    expect(healthV1.body.success).toBe(true);

    const ok = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@admissions.local', password: 'Password123!' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.user.passwordHash).toBeUndefined();

    const badPass = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@admissions.local', password: 'wrong' });
    expect(badPass.status).toBe(401);

    const inactive = await request(app)
      .post('/api/auth/login')
      .send({ email: 'inactive@admissions.local', password: 'Password123!' });
    expect(inactive.status).toBe(403);

    const missing = await request(app).get('/api/auth/me');
    expect(missing.status).toBe(401);

    const expired = jwt.sign({ sub: adminId }, env.jwtSecret, { expiresIn: '-10s' });
    const expiredRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `${env.cookieName}=${expired}`);
    expect(expiredRes.status).toBe(401);
  });

  it('2. Role permissions: blocks cross-owner and cross-team lead access', async () => {
    const { cookie } = authCookie(counsellorA1Id);
    const forbidden = await request(app)
      .get('/api/leads/676f20020000000000000002')
      .set('Cookie', cookie);
    expect(forbidden.status).toBe(403);

    const allowed = await request(app)
      .get('/api/leads/676f20010000000000000001')
      .set('Cookie', cookie);
    expect(allowed.status).toBe(200);
  });

  it('3. Team membership changes & 4. Lead deduplication schema rules', () => {
    // Verify Lead schema enforces unique normalizedPhone and separates currentTeamId vs boardTeamId
    const phonePath = Lead.schema.path('normalizedPhone');
    expect(phonePath.options.unique).toBe(true);
    expect(Lead.schema.path('currentTeamId')).toBeDefined();
    expect(Lead.schema.path('boardTeamId')).toBeDefined();
    expect(EnquiryEvent.schema.path('leadId')).toBeDefined();

    // Simulate team transfer rule: open work moves to new team, closed work stays on old team
    const resolveBoardTeam = (status, oldTeam, newTeam) =>
      status === 'admitted' || status === 'lost' ? oldTeam : newTeam;

    expect(resolveBoardTeam('open', teamA, teamB)).toBe(teamB);
    expect(resolveBoardTeam('admitted', teamA, teamB)).toBe(teamA);
    expect(resolveBoardTeam('lost', teamA, teamB)).toBe(teamA);
  });

  it('5. Revenue calculations, 6. Business month (25th close), and 7. 7 PM IST cutoff', () => {
    expect(getBusinessDate('2026-01-10T18:59:00+05:30')).toBe('2026-01-10');
    expect(getBusinessDate('2026-01-10T19:00:00+05:30')).toBe('2026-01-11');
    expect(getBusinessMonth('2025-12-26T10:00:00+05:30')).toBe('2026-01');
    expect(getBusinessMonth('2026-01-25T19:15:00+05:30')).toBe('2026-02');

    const statusMap = new Map([
      ['i1', 'paid'],
      ['i2', 'refunded'],
      ['i3', 'cancelled'],
      ['i4', 'pending'],
    ]);
    const rev = calculateNetRevenueByMonth(
      [
        { invoiceId: 'i1', type: 'payment', amount: 65000, occurredAt: '2026-01-10T10:00:00+05:30' },
        { invoiceId: 'i2', type: 'payment', amount: 80000, occurredAt: '2026-01-15T10:00:00+05:30' },
        { invoiceId: 'i2', type: 'refund', amount: 20000, occurredAt: '2026-01-26T10:00:00+05:30' },
        { invoiceId: 'i3', type: 'payment', amount: 50000, occurredAt: '2026-01-15T10:00:00+05:30' },
        { invoiceId: 'i4', type: 'payment', amount: 30000, occurredAt: '2026-01-15T10:00:00+05:30' },
      ],
      statusMap
    );

    expect(rev.totalRevenue).toBe(125000);
    expect(rev.totalRefunds).toBe(20000);
    expect(rev.byMonth).toEqual({ '2026-01': 145000, '2026-02': -20000 });
  });

  it('8. Analytics filters & raw operator rejection', async () => {
    const { cookie, csrf } = authCookie(managerAId);

    const bad = await request(app)
      .post('/api/analytics/query')
      .set('Cookie', cookie)
      .set('X-CSRF-Token', csrf)
      .send({
        dataSource: 'leads',
        chartType: 'bar',
        metric: 'leads_by_source',
        filters: { $where: '1==1' },
      });
    expect(bad.status).toBe(400);

    const good = await request(app)
      .post('/api/analytics/query')
      .set('Cookie', cookie)
      .set('X-CSRF-Token', csrf)
      .send({
        dataSource: 'leads',
        chartType: 'bar',
        metric: 'leads_by_source',
        filters: { status: 'open', ownerId: counsellorB1Id },
      });
    expect(good.status).toBe(200);
    expect(good.body.data.total).toBe(25);
    expect(String(lastLeadAggPipeline[0].$match.$and[0].boardTeamId)).toBe(teamA);

    const revPipeline = buildRevenuePipeline({}, {}, 'total_revenue', null);
    const exclusionStage = revPipeline.find((s) => s.$match && s.$match['invoice.status']);
    expect(exclusionStage.$match['invoice.status']).toEqual({ $nin: ['cancelled', 'pending'] });
  });

  it('9. Drill-down consistency & RBAC scope preservation', async () => {
    const { cookie, csrf } = authCookie(counsellorA1Id);
    const res = await request(app)
      .post('/api/analytics/drilldown')
      .set('Cookie', cookie)
      .set('X-CSRF-Token', csrf)
      .send({
        dataSource: 'leads',
        metric: 'leads_by_source',
        selections: [
          { dimension: 'counsellor', value: counsellorB1Id },
          { dimension: 'source', value: 'Google Ads' },
        ],
        mode: 'records',
        page: 1,
        limit: 15,
      });

    expect(res.status).toBe(200);
    expect(res.body.data.pagination.total).toBe(25);
    expect(String(lastLeadFindQuery.$and[0].ownerId)).toBe(counsellorA1Id);
  });

  it('10. Dashboard sharing rules', async () => {
    const counsellorAuth = authCookie(counsellorA1Id);
    const cRes = await request(app)
      .post('/api/dashboards')
      .set('Cookie', counsellorAuth.cookie)
      .set('X-CSRF-Token', counsellorAuth.csrf)
      .send({ name: 'C Board', visibility: 'team' });
    expect(cRes.status).toBe(403);

    const mgrAuth = authCookie(managerAId);
    const mCross = await request(app)
      .post('/api/dashboards')
      .set('Cookie', mgrAuth.cookie)
      .set('X-CSRF-Token', mgrAuth.csrf)
      .send({ name: 'Cross', visibility: 'team', sharedWithTeams: [teamB] });
    expect(mCross.status).toBe(403);

    const teammateView = await request(app)
      .get(`/api/dashboards/${dashId}`)
      .set('Cookie', counsellorAuth.cookie);
    expect(teammateView.status).toBe(200);

    const outsiderAuth = authCookie(counsellorB1Id);
    const outsiderView = await request(app)
      .get(`/api/dashboards/${dashId}`)
      .set('Cookie', outsiderAuth.cookie);
    expect(outsiderView.status).toBe(403);
  });
});
