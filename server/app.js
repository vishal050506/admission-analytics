const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const env = require('./config/env');
const corsOptions = require('./config/cors');
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const teamRoutes = require('./routes/team.routes');
const leadRoutes = require('./routes/lead.routes');
const invoiceRoutes = require('./routes/invoice.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const {
  notFoundHandler,
  errorHandler,
} = require('./middleware/error.middleware');

const app = express();
app.set('trust proxy', 1);

// Security middleware
app.use(helmet());
app.use(cors(corsOptions));

// Body & cookie parsing middleware
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

const apiRouter = express.Router();

// Health-check endpoint
apiRouter.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Admission Analytics API is running',
    environment: env.nodeEnv,
  });
});

// Versioned API routes
apiRouter.use('/auth', authRoutes);
apiRouter.use('/users', userRoutes);
apiRouter.use('/teams', teamRoutes);
apiRouter.use('/leads', leadRoutes);
apiRouter.use('/invoices', invoiceRoutes);
apiRouter.use('/analytics', analyticsRoutes);
apiRouter.use('/dashboards', dashboardRoutes);

app.use('/api/v1', apiRouter);
app.use('/api', apiRouter);

// 404 & centralized error handling
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
