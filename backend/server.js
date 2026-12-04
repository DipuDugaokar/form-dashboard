require('dotenv').config();

const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const db = require('./config/db');
const authRoutes = require('./routes/auth.routes');
const formsRoutes = require('./routes/forms.routes');
const publicRoutes = require('./routes/public.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const optionsRoutes = require('./routes/options.routes');

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must contain at least 32 characters.');
}

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(helmet());

// Serve campaign banner images
app.use(
  '/uploads',
  express.static(path.join(__dirname, 'uploads'), {
    setHeaders: (res) => {
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    }
  })
);
app.use(cors({
  origin: 'http://localhost:4200',
  credentials: true
}));

app.use(express.json({ limit: '1mb' }));

app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100
}));

// Authentication APIs
app.use('/api/auth', authRoutes);

// Campaign APIs
app.use('/api/forms', formsRoutes);

// Public campaign APIs (no login required)
app.use('/api/public', publicRoutes);

// Admin Analytics APIs
app.use('/api/analytics', analyticsRoutes);

// Brand and Market options APIs
app.use('/api/options', optionsRoutes);

// Database health check
app.get('/api/health', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT DATABASE() AS databaseName'
    );

    res.json({
      success: true,
      message: 'FormFlow backend is running',
      database: rows[0].databaseName
    });
  } catch (error) {
    console.error('Database connection error:', error.message);

    res.status(500).json({
      success: false,
      message: 'Database connection failed'
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`FormFlow backend running at http://localhost:${PORT}`);
});