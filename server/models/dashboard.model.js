const mongoose = require('mongoose');

const DASHBOARD_VISIBILITY = ['private', 'team'];
const CHART_DATA_SOURCES = ['leads', 'invoices'];
const CHART_TYPES = ['bar', 'line', 'pie', 'kpi'];

const chartWidgetSchema = new mongoose.Schema(
  {
    widgetId: {
      type: String,
      required: [true, 'Widget ID is required'],
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Chart title is required'],
      trim: true,
      maxlength: 120,
    },
    dataSource: {
      type: String,
      enum: CHART_DATA_SOURCES,
      required: [true, 'Chart dataSource is required'],
    },
    chartType: {
      type: String,
      enum: CHART_TYPES,
      required: [true, 'Chart type is required'],
    },
    metric: {
      type: String,
      required: [true, 'Chart metric is required'],
      trim: true,
    },
    dimension: {
      type: String,
      default: null,
      trim: true,
    },
    filters: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    drillDownConfig: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    layout: {
      x: { type: Number, default: 0, min: 0 },
      y: { type: Number, default: 0, min: 0 },
      w: { type: Number, default: 6, min: 1, max: 12 },
      h: { type: Number, default: 4, min: 1 },
    },
  },
  { _id: false }
);

const dashboardSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Dashboard name is required'],
      trim: true,
      maxlength: 120,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Dashboard creator is required'],
    },
    visibility: {
      type: String,
      enum: DASHBOARD_VISIBILITY,
      required: [true, 'Dashboard visibility is required'],
      default: 'private',
    },
    sharedWithTeams: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Team',
      },
    ],
    charts: {
      type: [chartWidgetSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

dashboardSchema.index({ createdBy: 1, updatedAt: -1 });
dashboardSchema.index({ visibility: 1, sharedWithTeams: 1 });

const Dashboard = mongoose.model('Dashboard', dashboardSchema);

module.exports = Dashboard;
module.exports.DASHBOARD_VISIBILITY = DASHBOARD_VISIBILITY;
module.exports.CHART_DATA_SOURCES = CHART_DATA_SOURCES;
module.exports.CHART_TYPES = CHART_TYPES;
