const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/user.model');
const Team = require('../models/team.model');
const TeamMembership = require('../models/teamMembership.model');
const Lead = require('../models/lead.model');
const EnquiryEvent = require('../models/enquiryEvent.model');
const Invoice = require('../models/invoice.model');
const InvoiceTransaction = require('../models/invoiceTransaction.model');
const Dashboard = require('../models/dashboard.model');

const generateUsers = require('./generateUsers');
const generateLeads = require('./generateLeads');
const generateInvoices = require('./generateInvoices');

// Deterministic Mulberry32 PRNG
const createSeededRng = (seed = 20261231) => {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const resetCollections = async () => {
  await Promise.all([
    User.deleteMany({}),
    Team.deleteMany({}),
    TeamMembership.deleteMany({}),
    Lead.deleteMany({}),
    EnquiryEvent.deleteMany({}),
    Invoice.deleteMany({}),
    InvoiceTransaction.deleteMany({}),
    Dashboard.deleteMany({}),
  ]);
};

const runSeed = async () => {
  const isReset = process.argv.includes('--reset');
  const startedAt = Date.now();

  await connectDB();

  const existingUsers = await User.countDocuments();
  if (existingUsers > 0 && !isReset) {
    console.log(
      'Database already contains data. Run `npm run seed:reset` to wipe and re-seed.'
    );
    await mongoose.disconnect();
    return;
  }

  if (isReset) {
    console.log('Resetting existing collections...');
    await resetCollections();
  }

  const rng = createSeededRng(20261231);
  const now = new Date();

  console.log('Generating users, teams, and historical memberships...');
  const { teams, users, counsellors, memberships, defaultPassword } =
    await generateUsers(now);

  console.log('Generating canonical leads and 100,000+ enquiry events...');
  const { totalLeads, totalEvents, invoiceCandidates } = await generateLeads({
    rng,
    counsellors,
    memberships,
    now,
  });

  console.log('Generating ~20,000 invoices and transactions...');
  const { totalInvoices, totalTransactions } = await generateInvoices({
    rng,
    invoiceCandidates,
    now,
  });

  console.log('Ensuring MongoDB indexes are synced...');
  await Promise.all([
    User.syncIndexes(),
    Team.syncIndexes(),
    TeamMembership.syncIndexes(),
    Lead.syncIndexes(),
    EnquiryEvent.syncIndexes(),
    Invoice.syncIndexes(),
    InvoiceTransaction.syncIndexes(),
    Dashboard.syncIndexes(),
  ]);

  const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(2);
  console.log('\nSeed completed successfully in', elapsedSec, 'seconds:');
  console.log(`- Teams: ${teams.length}`);
  console.log(`- Users: ${users.length} (password: ${defaultPassword})`);
  console.log(`- TeamMemberships: ${memberships.length}`);
  console.log(`- Leads: ${totalLeads}`);
  console.log(`- EnquiryEvents: ${totalEvents}`);
  console.log(`- Invoices: ${totalInvoices}`);
  console.log(`- InvoiceTransactions: ${totalTransactions}`);

  await mongoose.disconnect();
};

runSeed().catch(async (err) => {
  console.error('Seed failed:', err);
  await mongoose.disconnect();
  process.exit(1);
});
