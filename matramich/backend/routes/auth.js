const router   = require('express').Router();
const jwt      = require('jsonwebtoken');
const twilio   = require('twilio');

// Stockage OTP en mémoire (Redis en production)
const otpStore = new Map();

function otp6() { return Math.floor(100000 + Math.random() * 900000).toString(); }

function normalizePhone(phone) {
  const d = phone.replace(/\D/g, '');
  if (d.startsWith('213')) return '+' + d;
  if (d.startsWith('0'))   return '+213' + d.slice(1);
  return '+213' + d;
}

module.exports = (db) => {
  const client = twilio(process.env.TWILIO_SID, process.env.TWILIO_TOKEN);

  // POST /v1/auth/send-otp
  router.post('/send-otp', async (req, res) => {
    try {
      const { phone } = req.body;
      if (!phone) return res.status(400).json({ error: 'Numéro requis' });

      const normalized = normalizePhone(phone);
      const code = otp6();
      otpStore.set(normalized, { code, expires: Date.now() + 5 * 60000, attempts: 0 });

      if (process.env.NODE_ENV === 'development') {
        console.log(`📱 OTP ${normalized}: ${code}`);
      } else {
        await client.messages.create({
          body: `Votre code Matramich : ${code}. Valable 5 minutes. Ne le partagez pas.`,
          from: process.env.TWILIO_PHONE,
          to: normalized,
        });
      }
      res.json({ success: true, phone: normalized });
    } catch (e) {
      console.error('send-otp:', e);
      res.status(500).json({ error: 'Erreur envoi SMS' });
    }
  });

  // POST /v1/auth/verify-otp
  router.post('/verify-otp', async (req, res) => {
    try {
      const { phone, code, role = 'buyer', name } = req.body;
      if (!phone || !code) return res.status(400).json({ error: 'Données manquantes' });

      const normalized = normalizePhone(phone);
      const entry = otpStore.get(normalized);

      if (!entry)                    return res.status(400).json({ error: 'Code expiré' });
      if (Date.now() > entry.expires){ otpStore.delete(normalized); return res.status(400).json({ error: 'Code expiré' }); }
      entry.attempts++;
      if (entry.attempts > 5) { otpStore.delete(normalized); return res.status(429).json({ error: 'Trop de tentatives' }); }
      if (entry.code !== code)       return res.status(400).json({ error: 'Code incorrect' });

      otpStore.delete(normalized);

      // Upsert user
      const result = await db.query(`
        INSERT INTO users (phone, name, role)
        VALUES ($1, $2, $3)
        ON CONFLICT (phone) DO UPDATE
          SET last_login = NOW(),
              role = CASE WHEN users.role = 'buyer' AND $3 = 'seller' THEN 'seller' ELSE users.role END
        RETURNING id, phone, name, role, rating, is_verified, is_pro, created_at
      `, [normalized, name || 'Utilisateur', role]);

      const user = result.rows[0];
      const token = jwt.sign(
        { id: user.id, phone: user.phone, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: '30d' }
      );

      res.json({ token, user });
    } catch (e) {
      console.error('verify-otp:', e);
      res.status(500).json({ error: 'Erreur serveur' });
    }
  });

  return router;
};
