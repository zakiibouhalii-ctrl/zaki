// ============================================================
// MATRAMICH — Backend Node.js + Express + PostgreSQL + PostGIS
// ============================================================
// Installation:
// npm install express pg dotenv jsonwebtoken twilio multer sharp
//             cors helmet express-rate-limit redis ioredis
// ============================================================

require('dotenv').config();
const express      = require('express');
const cors         = require('cors');
const helmet       = require('helmet');
const rateLimit    = require('express-rate-limit');
const { Pool }     = require('pg');

const app = express();

// ─── MIDDLEWARES ─────────────────────────────────────────────────
app.use(cors({ origin: process.env.ALLOWED_ORIGINS?.split(',') || '*' }));
app.use(helmet());
app.use(express.json());
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }));

// ─── DATABASE ────────────────────────────────────────────────────
const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  max: 20, idleTimeoutMillis: 30000,
});

db.connect().then(() => console.log('✅ PostgreSQL connecté'))
            .catch(e => console.error('❌ DB error:', e.message));

// ─── ROUTES ──────────────────────────────────────────────────────
app.use('/v1/auth',         require('./routes/auth')(db));
app.use('/v1/offers',       require('./routes/offers')(db));
app.use('/v1/reservations', require('./routes/reservations')(db));
app.use('/v1/users',        require('./routes/users')(db));
app.use('/v1/favorites',    require('./routes/favorites')(db));

app.get('/health', (_, res) => res.json({ status: 'ok', version: '1.0.0', app: 'matramich' }));
app.use((_, res) => res.status(404).json({ error: 'Route introuvable' }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Matramich API → http://localhost:${PORT}`));

module.exports = { db };
