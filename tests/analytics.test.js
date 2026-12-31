const path = require('node:path');
module.paths.push(path.resolve(__dirname, '../server/node_modules'));

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const env = require('../server/config/env');
const User = require('../server/models/user.model');
const Lead = require('../server/models/lead.model');
const Invoice = require('../server/models/invoice.model');
const InvoiceTransaction = require('../server/models/invoiceTransaction.model');
const app = require('../server/app');
const {
  getBusinessDate,
  getBusinessMonth,
} = require('../server/utils/businessDate');
const {
  calculateNetRevenueByMonth,
} = require('../server/utils/revenueCalculator');
const {
  buildLeadsMatchFilter,
  buildRevenuePipeline,
} = require('../server/services/analytics.service');

describe('MODULE 06: Analytics Engine & Business Rules', () => {
  let server;
  let baseUrl;

  const teamA = '676f05010000000000000001';
  const adminId = '676f10010000000000000001';
  const managerAId = '676f10020000000000000002';
  const counsellorA1Id = '676f10030000000000000003';
  const counsellorB1Id = '676f10040000000000000004';

  const usersById = new Map([
    [adminId, { _id: adminId, name: 'Admin', email: 'admin@a.com', role: 'admin', currentTeamId: null, isActive: true }],
    [managerAId, { _id: managerAId, name: 'Mgr A', email: 'mgr@a.com', role: 'manager', currentTeamId: teamA, isActive: true }],
    [counsellorA1Id, { _id: counsellorA1Id, name: 'C A1', email: 'ca1@a.com', role: 'counsellor', currentTeamId: teamA, isActive: true }],
  ]);

  let capturedLeadPipeline = null;
  let capturedTxPipeline = null;

  const originals = {
    userFindById: User.findById,
    userFind: User.find,
    leadAggregate: Lead.aggregate,
    txAggregate: InvoiceTransaction.aggregate,
  };

  const authHeaders = (userId) => {
    const token = jwt.sign({ sub: userId }, env.jwtSecret, { expiresIn: '1h' });
    const csrf = 'test_csrf_token_12345';
    return {
      'Content-Type': 'application/json',
      Cookie: `${env.cookieName}=${token}; csrf_token=${csrf}`,
      'X-CSRF-Token': csrf,
    };
  };

  before(async () => {
    User.findById = (id) => ({ select: async () => usersById.get(String(id)) || null });
    User.find = () => ({ distinct: async () => [counsellorA1Id, managerAId] });

    Lead.aggregate = async (pipeline) => {
      capturedLeadPipeline = pipeline;
      return [
        { key: 'Google Ads', label: 'Google Ads', value: 120 },
        { key: 'Meta Ads', label: 'Meta Ads', value: 80 },
      ];
    };

    InvoiceTransaction.aggregate = async (pipeline) => {
      capturedTxPipeline = pipeline;
      return [{ value: 185000 }];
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
    User.find = originals.userFind;
    Lead.aggregate = originals.leadAggregate;
    InvoiceTransaction.aggregate = originals.txAggregate;
    await new Promise((resolve) => server.close(resolve));
  });

  it('applies Asia/Kolkata 7 PM cutoff for business date', () => {
    assert.equal(getBusinessDate('2026-01-10T18:59:00+05:30'), '2026-01-10');
    assert.equal(getBusinessDate('2026-01-10T19:00:00+05:30'), '2026-01-11');
  });

  it('applies 25th business month close and 7 PM rollover together', () => {
    assert.equal(getBusinessMonth('2025-12-26T10:00:00+05:30'), '2026-01');
    assert.equal(getBusinessMonth('2026-01-25T18:30:00+05:30'), '2026-01');
    // 7 PM on Jan 25 rolls over to Jan 26 -> February business month
    assert.equal(getBusinessMonth('2026-01-25T19:15:00+05:30'), '2026-02');
    assert.equal(getBusinessMonth('2026-01-26T10:00:00+05:30'), '2026-02');
    assert.equal(getBusinessMonth('2026-12-26T10:00:00+05:30'), '2027-01');
  });

  it('calculates net revenue excluding cancelled/pending and subtracting refunds in refund month', () => {
    const statusMap = new Map([
      ['inv1', 'paid'],
      ['inv2', 'refunded'],
      ['inv3', 'cancelled'],
      ['inv4', 'pending'],
    ]);

    const txs = [
      // Jan business month payment
      { invoiceId: 'inv1', type: 'payment', amount: 65000, occurredAt: '2026-01-15T10:00:00+05:30' },
      // Jan business month payment, Feb business month partial refund
      { invoiceId: 'inv2', type: 'payment', amount: 80000, occurredAt: '2026-01-20T10:00:00+05:30' },
      { invoiceId: 'inv2', type: 'refund', amount: 20000, occurredAt: '2026-01-27T10:00:00+05:30' },
      // Cancelled / pending should be ignored
      { invoiceId: 'inv3', type: 'payment', amount: 50000, occurredAt: '2026-01-18T10:00:00+05:30' },
      { invoiceId: 'inv4', type: 'payment', amount: 40000, occurredAt: '2026-01-19T10:00:00+05:30' },
    ];

    const result = calculateNetRevenueByMonth(txs, statusMap);
    assert.equal(result.totalRevenue, 125000);
    assert.equal(result.totalRefunds, 20000);
    assert.deepEqual(result.byMonth, {
      '2026-01': 145000,
      '2026-02': -20000,
    });
  });

  it('rejects raw pipeline fields, mismatched metrics, and missing CSRF', async () => {
    // Unknown/raw operator in filters
    const r1 = await fetch(`${baseUrl}/api/analytics/query`, {
      method: 'POST',
      headers: authHeaders(adminId),
      body: JSON.stringify({
        dataSource: 'leads',
        chartType: 'bar',
        metric: 'leads_by_source',
        filters: { $where: 'malicious()' },
      }),
    });
    assert.equal(r1.status, 400);

    // Mismatched metric for dataSource
    const r2 = await fetch(`${baseUrl}/api/analytics/query`, {
      method: 'POST',
      headers: authHeaders(adminId),
      body: JSON.stringify({
        dataSource: 'leads',
        chartType: 'kpi',
        metric: 'total_revenue',
      }),
    });
    assert.equal(r2.status, 400);

    // Missing CSRF token
    const token = jwt.sign({ sub: adminId }, env.jwtSecret, { expiresIn: '1h' });
    const r3 = await fetch(`${baseUrl}/api/analytics/query`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `${env.cookieName}=${token}`,
      },
      body: JSON.stringify({
        dataSource: 'leads',
        chartType: 'kpi',
        metric: 'total_leads',
      }),
    });
    assert.equal(r3.status, 403);
  });

  it('enforces Counsellor and Manager RBAC scope in aggregation $match', async () => {
    const counsellor = usersById.get(counsellorA1Id);
    const scope = buildLeadsMatchFilter(counsellor, { ownerId: counsellorB1Id });
    assert.equal(String(scope.ownerId), counsellorA1Id);

    const res = await fetch(`${baseUrl}/api/analytics/query`, {
      method: 'POST',
      headers: authHeaders(managerAId),
      body: JSON.stringify({
        dataSource: 'leads',
        chartType: 'bar',
        metric: 'leads_by_source',
        filters: { ownerId: counsellorB1Id },
      }),
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.total, 200);
    assert.equal(body.data.series.length, 2);
    // First stage must be $match with manager's boardTeamId
    assert.ok(capturedLeadPipeline[0].$match.$and);
    assert.equal(
      String(capturedLeadPipeline[0].$match.$and[0].boardTeamId),
      teamA
    );
  });

  it('excludes cancelled and pending invoices in revenue aggregation pipeline', async () => {
    const pipeline = buildRevenuePipeline({}, {}, 'total_revenue', null);
    const postLookupMatch = pipeline.find(
      (stage) => stage.$match && stage.$match['invoice.status']
    );
    assert.ok(postLookupMatch);
    assert.deepEqual(postLookupMatch.$match['invoice.status'], {
      $nin: ['cancelled', 'pending'],
    });

    const res = await fetch(`${baseUrl}/api/analytics/query`, {
      method: 'POST',
      headers: authHeaders(adminId),
      body: JSON.stringify({
        dataSource: 'invoices',
        chartType: 'kpi',
        metric: 'total_revenue',
      }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.total, 185000);
    assert.ok(Array.isArray(capturedTxPipeline));
  });
});
