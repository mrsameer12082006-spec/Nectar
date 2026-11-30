import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

// Import Routes
import authRoutes from './routes/authRoutes.js';
import expenseRoutes from './routes/expenseRoutes.js';
import budgetRoutes from './routes/budgetRoutes.js';
import recurringRoutes from './routes/recurringRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// ==========================================
// MIDDLEWARE
// ==========================================
app.use(cors({
  origin: '*', // Allow frontend requests from any origin in dev
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// Request logger for easy debugging & viva presentation
app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.originalUrl}`);
  next();
});

// ==========================================
// ROUTES
// ==========================================
// Health Check Endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    project: 'Nectar Smart Finance Backend',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// Feature APIs
app.use('/api/auth', authRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/budget', budgetRoutes);
app.use('/api/recurring', recurringRoutes);

// 404 Route Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: `Route ${req.method} ${req.originalUrl} not found.`
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error occurred.'
  });
});

// ==========================================
// START SERVER
// ==========================================
app.listen(PORT, () => {
  console.log(`
  🌱 ===================================================
  🚀 Nectar Smart Finance API is live on port ${PORT}
  📍 URL: http://localhost:${PORT}
  🏥 Health: http://localhost:${PORT}/api/health
  🔐 Auth:   http://localhost:${PORT}/api/auth
  💰 Data:   http://localhost:${PORT}/api/expenses
  ===================================================
  `);
});

export default app;
