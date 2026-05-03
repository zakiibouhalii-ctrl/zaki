const router = require('express').Router();
const multer = require('multer');
const sharp  = require('sharp');
const auth   = require('../middleware/auth');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

// Simuler upload image (remplacer par Cloudflare R2 en prod)
async function uploadImage(buffer) {
  // TODO: const key = `offers/${Date.now()}.jpg`;
  // TODO: await r2.send(new PutObjectCommand({ Bucket, Key: key, Body: buffer }));
  // TODO: return `https://images.matramich.dz/${key}`;
  return 'https://placeholder.matramich.dz/offer.jpg';
}

module.exports = (db) => {

  // GET /v1/offers — offres géolocalisées (PostGIS)
  router.get('/', async (req, res) => {
    try {
      const { lat, lng, radius = 2000, category } = req.query;
      if (!lat || !lng) return res.status(400).json({ error: 'lat/lng requis' });

      let q = `
        SELECT
          o.*,
          u.name       AS shop_name,
          u.rating     AS shop_rating,
          u.is_verified AS shop_verified,
          ROUND(ST_Distance(o.location::geography, ST_MakePoint($2, $1)::geography)) AS distance_m,
          CASE
            WHEN EXTRACT(EPOCH FROM (o.expires_at - NOW())) < 3600
            THEN ROUND(EXTRACT(EPOCH FROM (o.expires_at - NOW())) / 60) || ' min'
            ELSE ROUND(EXTRACT(EPOCH FROM (o.expires_at - NOW())) / 3600) || 'h'
          END AS expires_in
        FROM offers o
        JOIN users u ON u.id = o.user_id
        WHERE o.status = 'active'
          AND o.expires_at > NOW()
          AND o.quantity > 0
          AND ST_DWithin(o.location::geography, ST_MakePoint($2, $1)::geography, $3)
      `;
      const params = [lat, lng, radius];

      if (category && category !== 'all') {
        params.push(category);
        q += ` AND o.category = $${params.length}`;
      }
      q += ` ORDER BY distance_m ASC LIMIT 50`;

      const result = await db.query(q, params);
      res.json({ offers: result.rows, count: result.rows.length });
    } catch (e) {
      console.error('GET offers:', e);
      res.status(500).json({ error: 'Erreur serveur' });
    }
  });

  // GET /v1/offers/mine — mes offres (vendeur)
  router.get('/mine', auth, async (req, res) => {
    try {
      const result = await db.query(`
        SELECT o.*,
          COUNT(r.id) FILTER (WHERE r.status != 'cancelled') AS reservations_count,
          COUNT(r.id) FILTER (WHERE r.status = 'confirmed')  AS confirmed_count
        FROM offers o
        LEFT JOIN reservations r ON r.offer_id = o.id
        WHERE o.user_id = $1
        GROUP BY o.id
        ORDER BY o.created_at DESC
      `, [req.user.id]);
      res.json({ offers: result.rows });
    } catch (e) {
      res.status(500).json({ error: 'Erreur serveur' });
    }
  });

  // GET /v1/offers/:id
  router.get('/:id', async (req, res) => {
    try {
      const result = await db.query(`
        SELECT o.*, u.name AS shop_name, u.phone AS shop_phone,
               u.rating AS shop_rating, u.is_verified AS shop_verified,
               ST_X(o.location::geometry) AS lng,
               ST_Y(o.location::geometry) AS lat,
               COUNT(rv.id) AS review_count
        FROM offers o
        JOIN users u ON u.id = o.user_id
        LEFT JOIN reviews rv ON rv.reviewed_id = o.user_id
        WHERE o.id = $1
        GROUP BY o.id, u.id
      `, [req.params.id]);
      if (!result.rows.length) return res.status(404).json({ error: 'Offre introuvable' });
      // Incrémenter views
      db.query('UPDATE offers SET views_count = views_count + 1 WHERE id = $1', [req.params.id]);
      res.json(result.rows[0]);
    } catch (e) {
      res.status(500).json({ error: 'Erreur serveur' });
    }
  });

  // POST /v1/offers — créer une offre
  router.post('/', auth, upload.single('photo'), async (req, res) => {
    try {
      const { title, price, quantity, category, expires_at, description, lat, lng, original_price } = req.body;
      if (!title || !quantity || !category || !lat || !lng)
        return res.status(400).json({ error: 'Champs obligatoires manquants' });

      let photoUrl = null;
      if (req.file) {
        const compressed = await sharp(req.file.buffer)
          .resize(800, 600, { fit: 'cover' })
          .jpeg({ quality: 82 })
          .toBuffer();
        photoUrl = await uploadImage(compressed);
      }

      const today = new Date();
      const [h, m] = (expires_at || '20:00').split(':');
      today.setHours(parseInt(h), parseInt(m || 0), 0, 0);

      const result = await db.query(`
        INSERT INTO offers
          (user_id, title, price, original_price, quantity, category, expires_at, description, photo_url, location)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9, ST_MakePoint($11,$10))
        RETURNING *
      `, [
        req.user.id, title, parseFloat(price) || 0,
        parseFloat(original_price) || null,
        parseInt(quantity), category, today,
        description || '', photoUrl, lat, lng,
      ]);

      res.status(201).json({ offer: result.rows[0] });
    } catch (e) {
      console.error('POST offer:', e);
      res.status(500).json({ error: 'Erreur création offre' });
    }
  });

  // PATCH /v1/offers/:id — modifier
  router.patch('/:id', auth, async (req, res) => {
    try {
      const { title, price, quantity, description } = req.body;
      const result = await db.query(`
        UPDATE offers SET
          title = COALESCE($1, title),
          price = COALESCE($2, price),
          quantity = COALESCE($3, quantity),
          description = COALESCE($4, description),
          updated_at = NOW()
        WHERE id = $5 AND user_id = $6
        RETURNING *
      `, [title, price, quantity, description, req.params.id, req.user.id]);
      if (!result.rows.length) return res.status(404).json({ error: 'Offre introuvable' });
      res.json(result.rows[0]);
    } catch (e) {
      res.status(500).json({ error: 'Erreur serveur' });
    }
  });

  // PATCH /v1/offers/:id/status — changer le statut
  router.patch('/:id/status', auth, async (req, res) => {
    try {
      const { status } = req.body;
      if (!['active', 'paused', 'completed'].includes(status))
        return res.status(400).json({ error: 'Statut invalide' });
      const result = await db.query(
        'UPDATE offers SET status=$1 WHERE id=$2 AND user_id=$3 RETURNING *',
        [status, req.params.id, req.user.id]
      );
      if (!result.rows.length) return res.status(404).json({ error: 'Offre introuvable' });
      res.json(result.rows[0]);
    } catch (e) {
      res.status(500).json({ error: 'Erreur serveur' });
    }
  });

  // DELETE /v1/offers/:id
  router.delete('/:id', auth, async (req, res) => {
    try {
      await db.query('DELETE FROM offers WHERE id=$1 AND user_id=$2', [req.params.id, req.user.id]);
      res.json({ success: true });
    } catch (e) {
      res.status(500).json({ error: 'Erreur serveur' });
    }
  });

  return router;
};
