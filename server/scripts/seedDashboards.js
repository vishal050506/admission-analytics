require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/user.model');
const Dashboard = require('../models/dashboard.model');

const seedDashboards = async () => {
  const shouldReset = process.argv.includes('--reset');

  await connectDB();

  const [admin, manager, counsellor] = await Promise.all([
    User.findOne({ role: 'admin', isActive: true }).sort({ createdAt: 1 }).lean(),
    User.findOne({ role: 'manager', isActive: true }).sort({ createdAt: 1 }).lean(),
    User.findOne({ role: 'counsellor', isActive: true }).sort({ createdAt: 1 }).lean(),
  ]);

  if (!admin) {
    throw new Error('No active admin user found. Run `npm run seed` first.');
  }

  if (shouldReset) {
    await Dashboard.deleteMany({});
    console.log('Cleared existing dashboards.');
  }

  const sampleDashboards = [
    {
      name: 'Executive Admissions & Revenue',
      createdBy: admin._id,
      visibility: 'private',
      sharedWithTeams: [],
      charts: [
        {
          widgetId: 'w_exec_total_leads',
          title: 'Total Deduplicated Leads',
          dataSource: 'leads',
          chartType: 'kpi',
          metric: 'total_leads',
          dimension: null,
          filters: {},
          drillDownConfig: { enabled: false, secondaryDimension: null },
          layout: { x: 0, y: 0, w: 4, h: 3 },
        },
        {
          widgetId: 'w_exec_total_revenue',
          title: 'Net Collected Revenue',
          dataSource: 'invoices',
          chartType: 'kpi',
          metric: 'total_revenue',
          dimension: null,
          filters: {},
          drillDownConfig: { enabled: false, secondaryDimension: null },
          layout: { x: 4, y: 0, w: 4, h: 3 },
        },
        {
          widgetId: 'w_exec_refunds',
          title: 'Total Refunded Amount',
          dataSource: 'invoices',
          chartType: 'kpi',
          metric: 'refund_totals',
          dimension: null,
          filters: {},
          drillDownConfig: { enabled: false, secondaryDimension: null },
          layout: { x: 8, y: 0, w: 4, h: 3 },
        },
        {
          widgetId: 'w_exec_leads_source',
          title: 'Enquiries by Source',
          dataSource: 'leads',
          chartType: 'pie',
          metric: 'leads_by_source',
          dimension: 'source',
          filters: {},
          drillDownConfig: { enabled: true, secondaryDimension: 'program' },
          layout: { x: 0, y: 3, w: 6, h: 4 },
        },
        {
          widgetId: 'w_exec_rev_program',
          title: 'Net Revenue by Program',
          dataSource: 'invoices',
          chartType: 'bar',
          metric: 'revenue_by_program',
          dimension: 'program',
          filters: {},
          drillDownConfig: { enabled: true, secondaryDimension: 'counsellor' },
          layout: { x: 6, y: 3, w: 6, h: 4 },
        },
        {
          widgetId: 'w_exec_leads_trend',
          title: 'Monthly Lead Trend (25th Close)',
          dataSource: 'leads',
          chartType: 'line',
          metric: 'leads_over_time',
          dimension: 'businessMonth',
          filters: {},
          drillDownConfig: { enabled: true, secondaryDimension: 'status' },
          layout: { x: 0, y: 7, w: 12, h: 4 },
        },
      ],
    },
  ];

  if (manager) {
    sampleDashboards.push({
      name: 'Team Pipeline & Revenue Board',
      createdBy: manager._id,
      visibility: manager.currentTeamId ? 'team' : 'private',
      sharedWithTeams: manager.currentTeamId ? [manager.currentTeamId] : [],
      charts: [
        {
          widgetId: 'w_mgr_leads_status',
          title: 'Team Leads by Status',
          dataSource: 'leads',
          chartType: 'bar',
          metric: 'leads_by_status',
          dimension: 'status',
          filters: {},
          drillDownConfig: { enabled: true, secondaryDimension: 'counsellor' },
          layout: { x: 0, y: 0, w: 6, h: 4 },
        },
        {
          widgetId: 'w_mgr_rev_counsellor',
          title: 'Revenue by Counsellor',
          dataSource: 'invoices',
          chartType: 'bar',
          metric: 'revenue_by_counsellor',
          dimension: 'counsellor',
          filters: {},
          drillDownConfig: { enabled: true, secondaryDimension: 'program' },
          layout: { x: 6, y: 0, w: 6, h: 4 },
        },
        {
          widgetId: 'w_mgr_leads_program',
          title: 'Team Enquiries by Program',
          dataSource: 'leads',
          chartType: 'pie',
          metric: 'leads_by_program',
          dimension: 'program',
          filters: {},
          drillDownConfig: { enabled: true, secondaryDimension: 'source' },
          layout: { x: 0, y: 4, w: 12, h: 4 },
        },
      ],
    });
  }

  if (counsellor) {
    sampleDashboards.push({
      name: 'My Personal Admissions View',
      createdBy: counsellor._id,
      visibility: 'private',
      sharedWithTeams: [],
      charts: [
        {
          widgetId: 'w_cns_total_leads',
          title: 'My Assigned Leads',
          dataSource: 'leads',
          chartType: 'kpi',
          metric: 'total_leads',
          dimension: null,
          filters: {},
          drillDownConfig: { enabled: false, secondaryDimension: null },
          layout: { x: 0, y: 0, w: 6, h: 3 },
        },
        {
          widgetId: 'w_cns_total_revenue',
          title: 'My Net Revenue',
          dataSource: 'invoices',
          chartType: 'kpi',
          metric: 'total_revenue',
          dimension: null,
          filters: {},
          drillDownConfig: { enabled: false, secondaryDimension: null },
          layout: { x: 6, y: 0, w: 6, h: 3 },
        },
        {
          widgetId: 'w_cns_leads_status',
          title: 'My Leads by Status',
          dataSource: 'leads',
          chartType: 'bar',
          metric: 'leads_by_status',
          dimension: 'status',
          filters: {},
          drillDownConfig: { enabled: true, secondaryDimension: 'program' },
          layout: { x: 0, y: 3, w: 12, h: 4 },
        },
      ],
    });
  }

  let createdCount = 0;
  let skippedCount = 0;

  for (const dash of sampleDashboards) {
    const exists = await Dashboard.findOne({
      name: dash.name,
      createdBy: dash.createdBy,
    }).lean();

    if (exists) {
      skippedCount += 1;
      continue;
    }

    await Dashboard.create(dash);
    createdCount += 1;
  }

  console.log(
    `Dashboard seed complete: ${createdCount} created, ${skippedCount} already existed.`
  );
  await mongoose.disconnect();
};

seedDashboards().catch(async (err) => {
  console.error('Failed to seed dashboards:', err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
