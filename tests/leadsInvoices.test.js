const path = require('node:path');
module.paths.push(path.resolve(__dirname, '../server/node_modules'));

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const env = require('../server/config/env');
const User = require('../server/models/user.model');
const Lead = require('../server/models/lead.model');
const EnquiryEvent = require('../server/models/enquiryEvent.model');
const Invoice = require('../server/models/invoice.model');
const InvoiceTransaction = require('../server/models/invoiceTransaction.model');
const app = require('../server/app');

const makeChain = (result) => ({
  select() { return this; },
  populate() { return this; },
  sort() { return this; },
  skip() { return this; },
  limit() { return this; },
  lean: async () => result,
});

describe('MODULE 05: Leads & Invoices APIs', () => {
  let server;
  let baseUrl;

  const teamA = '676f05010000000000000001';
  const teamB = '676f05020000000000000002';

  const adminId = '676f10010000000000000001';
  const managerAId = '676f10020000000000000002';
  const counsellorA1Id = '676f10030000000000000003';
  const counsellorB1Id = '676f10040000000000000004';

  const usersById = new Map([
    [adminId, { _id: adminId, name: 'Admin', email: 'admin@a.com', role: 'admin', currentTeamId: null, isActive: true }],
    [managerAId, { _id: managerAId, name: 'Mgr A', email: 'mgr@a.com', role: 'manager', currentTeamId: teamA, isActive: true }],
    [counsellorA1Id, { _id: counsellorA1Id, name: 'C A1', email: 'ca1@a.com', role: 'counsellor', currentTeamId: teamA, isActive: true }],
    [counsellorB1Id, { _id: counsellorB1Id, name: 'C B1', email: 'cb1@a.com', role: 'counsellor', currentTeamId: teamB, isActive: true }],
  ]);

  const leadA1 = {
    _id: '676f20010000000000000001',
    normalizedPhone: '+919000000001',
    studentName: 'Student A1',
    ownerId: { _id: counsellorA1Id, name: 'C A1', email: 'ca1@a.com' },
    boardTeamId: { _id: teamA, name: 'North' },
    source: 'Google Ads',
    program: 'Full Stack Web',
    status: 'open',
    expectedValue: 65000,
    lastEnquiryAt: new Date('2026-11-10T10:00:00.000Z'),
  };

  const leadB1 = {
    _id: '676f20020000000000000002',
    normalizedPhone: '+919000000002',
    studentName: 'Student B1',
    ownerId: { _id: counsellorB1Id, name: 'C B1', email: 'cb1@a.com' },
    boardTeamId: { _id: teamB, name: 'South' },
    source: 'Meta Ads',
    program: 'Data Science & AI',
    status: 'admitted',
    expectedValue: 85000,
    lastEnquiryAt: new Date('2026-11-12T10:00:00.000Z'),
  };

  const invoiceA1 = {
    _id: '676f30010000000000000001',
    leadId: { _id: leadA1._id, normalizedPhone: leadA1.normalizedPhone, boardTeamId: teamA },
    counsellorId: { _id: counsellorA1Id, name: 'C A1', currentTeamId: teamA },
    amount: 65000,
    status: 'paid',
    paidAt: new Date('2026-11-11T10:00:00.000Z'),
  };

  const invoiceB1 = {
    _id: '676f30020000000000000002',
    leadId: { _id: leadB1._id, normalizedPhone: leadB1.normalizedPhone, boardTeamId: teamB },
    counsellorId: { _id: counsellorB1Id, name: 'C B1', currentTeamId: teamB },
    amount: 85000,
    status: 'paid',
    paidAt: new Date('2026-11-13T10:00:00.000Z'),
  };

  let lastLeadQuery = null;
  let lastInvoiceQuery = null;

  const originals = {
    userFindById: User.findById,
    userFind: User.find,
    leadFind: Lead.find,
    leadCount: Lead.countDocuments,
    leadFindById: Lead.findById,
    eventFind: EnquiryEvent.find,
    invoiceFind: Invoice.find,
    invoiceCount: Invoice.countDocuments,
    invoiceFindById: Invoice.findById,
    txFind: InvoiceTransaction.find,
  };

  const cookieFor = (userId) => {
    const token = jwt.sign({ sub: userId }, env.jwtSecret, { expiresIn: '1h' });
    return `${env.cookieName}=${token}`;
  };

  before(async () => {
    User.findById = (id) => ({ select: async () => usersById.get(String(id)) || null });
    User.find = (q) => ({
      distinct: async () =>
        q.currentTeamId === teamA ? [counsellorA1Id, managerAId] : [counsellorB1Id],
    });

    Lead.find = (q) => {
      lastLeadQuery = q;
      return makeChain([leadA1]);
    };
    Lead.countDocuments = async () => 1;
    Lead.findById = (id) => {
      const found = String(id) === leadA1._id ? leadA1 : String(id) === leadB1._id ? leadB1 : null;
      return makeChain(found);
    };
    EnquiryEvent.find = () => makeChain([]);

    Invoice.find = (q) => {
      lastInvoiceQuery = q;
      return makeChain([invoiceA1]);
    };
    Invoice.countDocuments = async () => 1;
    Invoice.findById = (id) => {
      const found =
        String(id) === invoiceA1._id ? invoiceA1 : String(id) === invoiceB1._id ? invoiceB1 : null;
      return makeChain(found);
    };
    InvoiceTransaction.find = () => makeChain([]);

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
    Lead.find = originals.leadFind;
    Lead.countDocuments = originals.leadCount;
    Lead.findById = originals.leadFindById;
    EnquiryEvent.find = originals.eventFind;
    Invoice.find = originals.invoiceFind;
    Invoice.countDocuments = originals.invoiceCount;
    Invoice.findById = originals.invoiceFindById;
    InvoiceTransaction.find = originals.txFind;
    await new Promise((resolve) => server.close(resolve));
  });

  it('rejects unauthenticated requests to /api/leads and /api/invoices', async () => {
    const r1 = await fetch(`${baseUrl}/api/leads`);
    const r2 = await fetch(`${baseUrl}/api/invoices`);
    assert.equal(r1.status, 401);
    assert.equal(r2.status, 401);
  });

  it('validates query parameters and ObjectId params', async () => {
    const r1 = await fetch(`${baseUrl}/api/leads?limit=500`, {
      headers: { Cookie: cookieFor(adminId) },
    });
    assert.equal(r1.status, 400);

    const r2 = await fetch(`${baseUrl}/api/leads/not-an-id`, {
      headers: { Cookie: cookieFor(adminId) },
    });
    assert.equal(r2.status, 400);

    const r3 = await fetch(`${baseUrl}/api/invoices?status=invalid_status`, {
      headers: { Cookie: cookieFor(adminId) },
    });
    assert.equal(r3.status, 400);
  });

  it('applies filters and pagination for Admin on GET /api/leads', async () => {
    const res = await fetch(
      `${baseUrl}/api/leads?page=2&limit=10&status=open&source=Google+Ads&program=Full+Stack+Web&search=9000&startDate=2026-11-01&endDate=2026-11-30&sortBy=expectedValue&sortOrder=asc`,
      { headers: { Cookie: cookieFor(adminId) } }
    );
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.pagination.page, 2);
    assert.equal(body.data.pagination.limit, 10);
    assert.equal(lastLeadQuery.status, 'open');
    assert.equal(lastLeadQuery.source, 'Google Ads');
    assert.equal(lastLeadQuery.program, 'Full Stack Web');
    assert.ok(lastLeadQuery.lastEnquiryAt.$gte instanceof Date);
    assert.ok(lastLeadQuery.lastEnquiryAt.$lte instanceof Date);
    assert.ok(Array.isArray(lastLeadQuery.$or));
  });

  it('prevents Counsellor from overriding ownerId and blocks cross-owner access', async () => {
    const listRes = await fetch(
      `${baseUrl}/api/leads?ownerId=${counsellorB1Id}`,
      { headers: { Cookie: cookieFor(counsellorA1Id) } }
    );
    assert.equal(listRes.status, 200);
    assert.equal(lastLeadQuery.ownerId, counsellorA1Id);

    const forbiddenLead = await fetch(`${baseUrl}/api/leads/${leadB1._id}`, {
      headers: { Cookie: cookieFor(counsellorA1Id) },
    });
    assert.equal(forbiddenLead.status, 403);

    const allowedLead = await fetch(`${baseUrl}/api/leads/${leadA1._id}`, {
      headers: { Cookie: cookieFor(counsellorA1Id) },
    });
    assert.equal(allowedLead.status, 200);
  });

  it('enforces Manager team scope on leads and invoices', async () => {
    const listLeadsRes = await fetch(
      `${baseUrl}/api/leads?ownerId=${counsellorB1Id}`,
      { headers: { Cookie: cookieFor(managerAId) } }
    );
    assert.equal(listLeadsRes.status, 200);
    assert.ok(Array.isArray(lastLeadQuery.$and));
    assert.deepEqual(lastLeadQuery.$and[0], { boardTeamId: teamA });

    const forbiddenLead = await fetch(`${baseUrl}/api/leads/${leadB1._id}`, {
      headers: { Cookie: cookieFor(managerAId) },
    });
    assert.equal(forbiddenLead.status, 403);

    const listInvRes = await fetch(`${baseUrl}/api/invoices?status=paid`, {
      headers: { Cookie: cookieFor(managerAId) },
    });
    assert.equal(listInvRes.status, 200);
    assert.ok(Array.isArray(lastInvoiceQuery.$and));
    assert.deepEqual(lastInvoiceQuery.$and[0], {
      counsellorId: { $in: [counsellorA1Id, managerAId] },
    });

    const forbiddenInv = await fetch(`${baseUrl}/api/invoices/${invoiceB1._id}`, {
      headers: { Cookie: cookieFor(managerAId) },
    });
    assert.equal(forbiddenInv.status, 403);

    const allowedInv = await fetch(`${baseUrl}/api/invoices/${invoiceA1._id}`, {
      headers: { Cookie: cookieFor(managerAId) },
    });
    assert.equal(allowedInv.status, 200);
  });
});
