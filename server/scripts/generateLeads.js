const mongoose = require('mongoose');
const Lead = require('../models/lead.model');
const EnquiryEvent = require('../models/enquiryEvent.model');

const WEIGHTED_SOURCES = [
  { value: 'Google Ads', weight: 38 },
  { value: 'Meta Ads', weight: 25 },
  { value: 'Organic Search', weight: 14 },
  { value: 'Referral', weight: 9 },
  { value: 'Webinar', weight: 6 },
  { value: 'Walk-in', weight: 4 },
  { value: null, weight: 4 }, // Missing optional values
];

const PROGRAMS = [
  { name: 'Full Stack Web', value: 65000, weight: 32 },
  { name: 'Data Science & AI', value: 85000, weight: 26 },
  { name: 'Cloud & DevOps', value: 70000, weight: 18 },
  { name: 'Product Management', value: 75000, weight: 12 },
  { name: 'UI/UX Design', value: 50000, weight: 9 },
  { name: null, value: 0, weight: 3 }, // Missing optional values
];

const LOCATIONS = [
  { value: 'Bengaluru', weight: 28 },
  { value: 'Delhi NCR', weight: 22 },
  { value: 'Mumbai', weight: 18 },
  { value: 'Hyderabad', weight: 13 },
  { value: 'Pune', weight: 9 },
  { value: 'Chennai', weight: 5 },
  { value: null, weight: 5 }, // Missing optional values
];

const LEAD_STATUSES = [
  { value: 'new', weight: 18 },
  { value: 'open', weight: 37 },
  { value: 'admitted', weight: 26 },
  { value: 'lost', weight: 19 },
];

const pickWeighted = (rng, items) => {
  const total = items.reduce((sum, item) => sum + item.weight, 0);
  let r = rng() * total;
  for (const item of items) {
    r -= item.weight;
    if (r <= 0) return item;
  }
  return items[items.length - 1];
};

const getTeamAtDate = (membershipsByUser, userId, date, fallbackTeamId) => {
  const list = membershipsByUser.get(userId.toString()) || [];
  for (const m of list) {
    const afterStart = date >= m.validFrom;
    const beforeEnd = !m.validTo || date <= m.validTo;
    if (afterStart && beforeEnd) {
      return m.teamId;
    }
  }
  return fallbackTeamId;
};

const generateLeads = async ({
  rng,
  counsellors,
  memberships,
  now = new Date(),
  targetLeads = 62000,
  batchSize = 5000,
}) => {
  const membershipsByUser = new Map();
  for (const m of memberships) {
    const key = m.userId.toString();
    if (!membershipsByUser.has(key)) membershipsByUser.set(key, []);
    membershipsByUser.get(key).push(m);
  }

  const startMs = now.getTime() - 365 * 24 * 60 * 60 * 1000;
  const spanMs = now.getTime() - startMs;

  let leadBatch = [];
  let eventBatch = [];
  let totalLeads = 0;
  let totalEvents = 0;

  // Track candidate leads for invoice generation (avoid loading all 62k docs into memory)
  const invoiceCandidates = [];

  for (let i = 1; i <= targetLeads; i += 1) {
    const leadId = new mongoose.Types.ObjectId();
    // Deterministic unique normalized E.164 phone number (+91 9000000001 ...)
    const normalizedPhone = `+91${String(9000000000 + i)}`;

    // 1 to 4 enquiry events per lead (avg ~1.7 -> ~105,000+ total events)
    const roll = rng();
    const eventCount = roll < 0.52 ? 1 : roll < 0.82 ? 2 : roll < 0.95 ? 3 : 4;

    const firstEventMs = startMs + Math.floor(rng() * (spanMs - 7 * 24 * 3600 * 1000));
    const eventTimestamps = [];
    for (let e = 0; e < eventCount; e += 1) {
      const offset = e === 0 ? 0 : Math.floor(rng() * 14 * 24 * 3600 * 1000);
      const ts = Math.min(now.getTime(), firstEventMs + e * 3600 * 1000 + offset);
      eventTimestamps.push(new Date(ts));
    }
    eventTimestamps.sort((a, b) => a - b);

    let latestCounsellor = null;
    let latestSource = null;
    let latestProgram = null;
    let latestLocation = null;

    for (let e = 0; e < eventCount; e += 1) {
      const counsellor = counsellors[Math.floor(rng() * counsellors.length)];
      const source = pickWeighted(rng, WEIGHTED_SOURCES).value;
      const programObj = pickWeighted(rng, PROGRAMS);
      const location = pickWeighted(rng, LOCATIONS).value;
      const occurredAt = eventTimestamps[e];

      eventBatch.push({
        leadId,
        counsellorId: counsellor._id,
        source,
        program: programObj.name,
        location,
        occurredAt,
      });

      latestCounsellor = counsellor;
      latestSource = source;
      latestProgram = programObj;
      latestLocation = location;
      totalEvents += 1;
    }

    const status = pickWeighted(rng, LEAD_STATUSES).value;
    const lastEnquiryAt = eventTimestamps[eventTimestamps.length - 1];
    const currentTeamId = latestCounsellor.currentTeamId;

    // Closed work (admitted/lost) stays on historical team's board; open work moves with owner
    const boardTeamId =
      status === 'admitted' || status === 'lost'
        ? getTeamAtDate(
            membershipsByUser,
            latestCounsellor._id,
            lastEnquiryAt,
            currentTeamId
          )
        : currentTeamId;

    const expectedValue =
      latestProgram.value > 0
        ? latestProgram.value
        : rng() < 0.3
          ? 0
          : 55000;

    leadBatch.push({
      _id: leadId,
      normalizedPhone,
      studentName: rng() < 0.12 ? null : `Student ${i}`,
      email: rng() < 0.15 ? null : `student${i}@admissions-demo.in`,
      ownerId: latestCounsellor._id,
      currentTeamId,
      boardTeamId,
      source: latestSource,
      program: latestProgram.name,
      location: latestLocation,
      status,
      expectedValue,
      lastEnquiryAt,
    });

    if (status === 'admitted' || (status === 'open' && rng() < 0.25)) {
      invoiceCandidates.push({
        leadId,
        counsellorId: latestCounsellor._id,
        amount: expectedValue > 0 ? expectedValue : 60000,
        lastEnquiryAt,
        status,
      });
    }

    totalLeads += 1;

    if (leadBatch.length >= batchSize) {
      await Lead.insertMany(leadBatch, { ordered: false });
      leadBatch = [];
    }
    if (eventBatch.length >= batchSize) {
      await EnquiryEvent.insertMany(eventBatch, { ordered: false });
      eventBatch = [];
    }
  }

  if (leadBatch.length > 0) {
    await Lead.insertMany(leadBatch, { ordered: false });
  }
  if (eventBatch.length > 0) {
    await EnquiryEvent.insertMany(eventBatch, { ordered: false });
  }

  return {
    totalLeads,
    totalEvents,
    invoiceCandidates,
  };
};

module.exports = generateLeads;
