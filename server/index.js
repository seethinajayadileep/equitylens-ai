import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import researchRouter from './routes/research.js';

const app = express();
const PORT = process.env.PORT || 3001;

// ── CORS ──────────────────────────────────────────────────────────────────────
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  process.env.CLIENT_URL,
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    
    // Allow any Vercel preview or production deployment
    if (process.env.NODE_ENV === 'production' && (origin.endsWith('.vercel.app') || origin === process.env.CLIENT_URL)) {
      return callback(null, true);
    }
    
    callback(new Error(`Not allowed by CORS: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Cache-Control', 'Accept'],
}));

// ── Middleware ────────────────────────────────────────────────────────────────
// Apply trust proxy if we are behind a reverse proxy (e.g. Vercel, Heroku)
app.set('trust proxy', 1);

app.use(express.json());
app.use(morgan('dev'));

// ── Rate Limiting ─────────────────────────────────────────────────────────────
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Limit each IP to 10 requests per `window` (here, per 15 minutes)
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  message: { error: 'Too many requests from this IP, please try again after 15 minutes.' }
});

// Apply rate limiter to all /api routes except health checks
app.use('/api', (req, res, next) => {
  if (req.path === '/research/health') {
    return next();
  }
  apiLimiter(req, res, next);
});

// ── Health Check ──────────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    version: '1.0.0',
    service: 'AI Investment Research Agent',
    timestamp: new Date().toISOString(),
  });
});

// ── Routes ───────────────────────────────────────────────────────────────────
app.use('/api', researchRouter);

// ── 404 Handler ───────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ── Error Handler ─────────────────────────────────────────────────────────────
app.use((err, req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

// ── Startup Validation ────────────────────────────────────────────────────────
const requiredEnvVars = [
  'QWENCLOUD_API_KEY',
  'QWENCLOUD_BASE_URL',
  'QWENCLOUD_FAST_MODEL',
  'QWENCLOUD_REASONING_MODEL'
];

const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
if (missingVars.length > 0) {
  if (process.env.USE_MOCK_DATA === 'true') {
    console.warn(`\n⚠️ WARNING: Missing required environment variables:\n   - ${missingVars.join('\n   - ')}\n`);
    console.warn('Running in MOCK mode due to USE_MOCK_DATA=true. App will function using simulated data.\n');
  } else {
    console.error(`\n❌ ERROR: Missing required environment variables:\n   - ${missingVars.join('\n   - ')}\n`);
    console.error('Please configure them in your .env file or set USE_MOCK_DATA=true before starting the server.');
    process.exit(1);
  }
}

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 Investment Agent Server running on port ${PORT}`);
  console.log(`   Health: http://localhost:${PORT}/health`);
  console.log(`   Stream: http://localhost:${PORT}/api/research/stream?company=Apple\n`);
});

export default app;
