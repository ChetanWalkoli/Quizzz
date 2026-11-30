if (process.env.NODE_ENV !== 'test') {
  require('dotenv').config();
}
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const { terminalLog } = require('./utils/helpers');

// Import routes
const authRoutes = require('./routes/auth');
const quizRoutes = require('./routes/quiz');
const attemptRoutes = require('./routes/attempt');
const leaderboardRoutes = require('./routes/leaderboard');
const institutionRoutes = require('./routes/institutions');
const classroomRoutes = require('./routes/classrooms');
const subjectRoutes = require('./routes/subjects');

const app = express();

// Connect to MongoDB outside test runner (tests manage isolated DB connection)
if (process.env.NODE_ENV !== 'test') {
  connectDB();
}

const { generalLimiter } = require('./middleware/rateLimiter');

// CORS configuration
const isProduction = process.env.NODE_ENV === 'production';
const rawFrontendUrls = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((u) => u.trim())
  .filter(Boolean);

if (isProduction && (rawFrontendUrls.length === 0 || rawFrontendUrls.includes('*'))) {
  terminalLog('WARN', 'FRONTEND_URL is missing or set to wildcard (*) in production. Cross-origin requests will be blocked.');
}

const allowedOrigins = isProduction
  ? rawFrontendUrls.filter((u) => u !== '*')
  : (rawFrontendUrls.length > 0 ? rawFrontendUrls : ['http://localhost:3000']);

// Middleware
app.use(cors({
  origin: (origin, callback) => {
    if (!origin) {
      return callback(null, true);
    }
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('CORS origin not allowed'));
  },
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Apply general rate limiting to all API requests
app.use('/api', generalLimiter);

// Request logger (terminal style)
app.use((req, res, next) => {
  terminalLog('REQ', `${req.method} ${req.path}`);
  next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/quiz', quizRoutes);
app.use('/api/attempt', attemptRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/institutions', institutionRoutes);
app.use('/api/classrooms', classroomRoutes);
app.use('/api/subjects', subjectRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ONLINE',
    message: '[ QUIZZZ ] System operational.',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: '[404] Route not found. Run "help" for available commands.',
  });
});

// Error handler
app.use((err, req, res, next) => {
  terminalLog('ERR', err.message);
  res.status(err.statusCode || 500).json({
    success: false,
    error: `[ERR] ${err.message || 'Internal server error'}`,
  });
});

const PORT = process.env.PORT || 5000;

if (require.main === module && process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log('');
    console.log('\x1b[32m╔══════════════════════════════════════════════════╗\x1b[0m');
    console.log('\x1b[32m║         QUIZZZ – AI ASSESSMENT PLATFORM          ║\x1b[0m');
    console.log('\x1b[32m║         Backend Server v1.0.0                    ║\x1b[0m');
    console.log('\x1b[32m╠══════════════════════════════════════════════════╣\x1b[0m');
    console.log(`\x1b[32m║  PORT: ${PORT}                                      ║\x1b[0m`);
    console.log('\x1b[32m║  STATUS: ONLINE                                  ║\x1b[0m');
    console.log('\x1b[32m╚══════════════════════════════════════════════════╝\x1b[0m');
    console.log('');
  });
}

module.exports = app;
