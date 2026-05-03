// ============================================================
// routes/reservations.js
// ============================================================
const reservationsRouter = require('express').Router();
const auth = require('../middleware/auth');

function genCode() {
  return 'M' + Math.random().toString(36).slice(2, 6).toUpperCase();
}

module.exports.reservationsRouter = (db) => {
  // POST — réserver
  reservationsRouter.post('/', auth, async (req, res) => {
    const client = await db.connect();
    try {
      const { offer_id } = req.body;
      if (!offer_id) return res.status(400).json({ error: 'offer_id requis' });
      await client.query('BEGIN');

      const offer = await client.query(
        `SELECT * FROM offers WHERE id=$1 AND status='active' AND quantity>0 AND expires_at>NOW() FOR UPDATE`,
        [offer_id]
      );
      if (!offer.rows.length) { await client.query('ROLLBACK'); return res.status(409).json({ error: 'Offre indisponible' }); }

      const dup = await client.query(
        `SELECT id FROM reservations WHERE offer_id=$1 AND buyer_id=$2 AND status!='cancelled'`,
        [offer_id, req.user.id]
      );
      if (dup.rows.length) { await client.query('ROLLBACK'); return res.status(409).json({ error: 'Déjà réservé' }); }

      await client.query('UPDATE offers SET quantity=quantity-1 WHERE id=$1', [offer_id]);
      const code = genCode();
      const r = await client.query(
        `INSERT INTO reservations (offer_id, buyer_id, pickup_code) VALUES ($1,$2,$3) RETURNING *`,
        [offer_id, req.user.id, code]
      );
      await client.query('COMMIT');
      res.status(201).json({ reservation: { ...r.rows[0], offer: offer.rows[0] } });
    } catch (e) {
      await client.query('ROLLBACK');
      console.error('POST reservation:', e);
      res.status(500).json({ error: 'Erreur serveur' });
    } finally { client.release(); }
  });

  // GET /mine
  reservationsRouter.get('/mine', auth, async (req, res) => {
    try {
      const result = await db.query(`
        SELECT r.*, o.title, o.photo_url, o.price, o.expires_at, o.category, o.address,
               u.name AS shop_name, u.rating AS shop_rating
        FROM reservations r
        JOIN offers o ON o.id=r.offer_id
        JOIN users  u ON u.id=o.user_id
        WHERE r.buyer_id=$1
        ORDER BY r.created_at DESC
      `, [req.user.id]);
      res.json({ reservations: result.rows });
    } catch { res.status(500).json({ error: 'Erreur serveur' }); }
  });

  // PATCH /:id/confirm — confirmation retrait
  reservationsRouter.patch('/:id/confirm', auth, async (req, res) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const r = await client.query(
        `UPDATE reservations SET status='confirmed', confirmed_at=NOW() WHERE id=$1 AND status='pending' RETURNING *`,
        [req.params.id]
      );
      if (!r.rows.length) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Réservation introuvable' }); }

      const offer = await client.query('SELECT price FROM offers WHERE id=$1', [r.rows[0].offer_id]);
      const amount = offer.rows[0]?.price || 0;
      if (amount > 0) {
        await client.query(
          `INSERT INTO transactions (reservation_id, amount, commission, method, status)
           VALUES ($1,$2,$3,'cash','completed')`,
          [r.rows[0].id, amount, +(amount * 0.08).toFixed(2)]
        );
      }
      await client.query('COMMIT');
      res.json(r.rows[0]);
    } catch (e) {
      await client.query('ROLLBACK');
      res.status(500).json({ error: 'Erreur serveur' });
    } finally { client.release(); }
  });

  // PATCH /:id/cancel
  reservationsRouter.patch('/:id/cancel', auth, async (req, res) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const r = await client.query(
        `UPDATE reservations SET status='cancelled' WHERE id=$1 AND buyer_id=$2 AND status='pending' RETURNING offer_id`,
        [req.params.id, req.user.id]
      );
      if (!r.rows.length) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Introuvable' }); }
      await client.query('UPDATE offers SET quantity=quantity+1 WHERE id=$1', [r.rows[0].offer_id]);
      await client.query('COMMIT');
      res.json({ success: true });
    } catch (e) {
      await client.query('ROLLBACK');
      res.status(500).json({ error: 'Erreur serveur' });
    } finally { client.release(); }
  });

  return reservationsRouter;
};

// ============================================================
// routes/users.js
// ============================================================
const usersRouter = require('express').Router();

module.exports.usersRouter = (db) => {
  // GET /me
  usersRouter.get('/me', auth, async (req, res) => {
    try {
      const result = await db.query('SELECT id,phone,name,role,rating,is_verified,is_pro,created_at FROM users WHERE id=$1', [req.user.id]);
      if (!result.rows.length) return res.status(404).json({ error: 'Utilisateur introuvable' });
      res.json(result.rows[0]);
    } catch { res.status(500).json({ error: 'Erreur serveur' }); }
  });

  // GET /me/stats
  usersRouter.get('/me/stats', auth, async (req, res) => {
    try {
      const r = await db.query(`
        SELECT
          COUNT(DISTINCT res.id) FILTER (WHERE res.status='confirmed')          AS meals_saved,
          COALESCE(SUM(o.price) FILTER (WHERE res.status='confirmed'), 0)       AS total_revenue,
          COALESCE(SUM(o.original_price - o.price) FILTER (WHERE res.status='confirmed' AND r2.buyer_id=$1), 0) AS savings,
          COUNT(DISTINCT o.id) FILTER (WHERE o.user_id=$1)                      AS total_offers
        FROM reservations res
        JOIN offers o ON o.id=res.offer_id
        LEFT JOIN reservations r2 ON r2.id=res.id AND r2.buyer_id=$1
        WHERE o.user_id=$1 OR res.buyer_id=$1
      `, [req.user.id]);

      const stats = r.rows[0] || {};
      const mealsSaved = parseInt(stats.meals_saved) || 0;
      res.json({
        kgSaved:     +(mealsSaved * 0.5).toFixed(1),
        mealsSaved,
        co2Avoided:  mealsSaved * 42,
        savings:     parseInt(stats.savings) || 0,
        totalOffers: parseInt(stats.total_offers) || 0,
      });
    } catch (e) {
      console.error('stats:', e);
      res.status(500).json({ error: 'Erreur serveur' });
    }
  });

  // PATCH /me
  usersRouter.patch('/me', auth, async (req, res) => {
    try {
      const { name, bio } = req.body;
      const result = await db.query(
        'UPDATE users SET name=COALESCE($1,name), bio=COALESCE($2,bio) WHERE id=$3 RETURNING id,name,bio,role,rating',
        [name, bio, req.user.id]
      );
      res.json(result.rows[0]);
    } catch { res.status(500).json({ error: 'Erreur serveur' }); }
  });

  // POST /:id/reviews
  usersRouter.post('/:id/reviews', auth, async (req, res) => {
    try {
      const { score, comment, reservation_id } = req.body;
      if (!score || score < 1 || score > 5) return res.status(400).json({ error: 'Score invalide (1-5)' });
      await db.query(
        `INSERT INTO reviews (reviewer_id, reviewed_id, reservation_id, score, comment)
         VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT (reviewer_id, reservation_id) DO UPDATE SET score=$4, comment=$5`,
        [req.user.id, req.params.id, reservation_id || null, score, comment || '']
      );
      res.json({ success: true });
    } catch { res.status(500).json({ error: 'Erreur serveur' }); }
  });

  return usersRouter;
};

// ============================================================
// routes/favorites.js
// ============================================================
const favoritesRouter = require('express').Router();

module.exports.favoritesRouter = (db) => {
  // GET /
  favoritesRouter.get('/', auth, async (req, res) => {
    try {
      const result = await db.query(`
        SELECT o.*, u.name AS shop_name, u.rating AS shop_rating
        FROM favorites f
        JOIN offers o ON o.id=f.offer_id
        JOIN users  u ON u.id=o.user_id
        WHERE f.user_id=$1 AND o.status='active' AND o.expires_at>NOW()
        ORDER BY f.created_at DESC
      `, [req.user.id]);
      res.json({ favorites: result.rows });
    } catch { res.status(500).json({ error: 'Erreur serveur' }); }
  });

  // POST /toggle
  favoritesRouter.post('/toggle', auth, async (req, res) => {
    try {
      const { offer_id } = req.body;
      const existing = await db.query('SELECT id FROM favorites WHERE user_id=$1 AND offer_id=$2', [req.user.id, offer_id]);
      if (existing.rows.length) {
        await db.query('DELETE FROM favorites WHERE user_id=$1 AND offer_id=$2', [req.user.id, offer_id]);
        res.json({ saved: false });
      } else {
        await db.query('INSERT INTO favorites (user_id, offer_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [req.user.id, offer_id]);
        res.json({ saved: true });
      }
    } catch { res.status(500).json({ error: 'Erreur serveur' }); }
  });

  return favoritesRouter;
};
