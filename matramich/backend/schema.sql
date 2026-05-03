-- ============================================================
-- MATRAMICH — Schema PostgreSQL + PostGIS
-- Prérequis: CREATE EXTENSION IF NOT EXISTS postgis;
-- ============================================================

-- ─── USERS ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  phone         VARCHAR(20)  UNIQUE NOT NULL,
  name          VARCHAR(100) NOT NULL DEFAULT 'Utilisateur',
  role          VARCHAR(20)  NOT NULL DEFAULT 'buyer'
                CHECK (role IN ('buyer','seller','asso','admin')),
  bio           TEXT,
  photo_url     TEXT,
  rating        NUMERIC(3,2) DEFAULT 5.00,
  rating_count  INTEGER      DEFAULT 0,
  is_verified   BOOLEAN      DEFAULT FALSE,
  is_pro        BOOLEAN      DEFAULT FALSE,
  pro_until     TIMESTAMP,
  last_login    TIMESTAMP    DEFAULT NOW(),
  created_at    TIMESTAMP    DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);
CREATE INDEX IF NOT EXISTS idx_users_role  ON users(role);

-- ─── OFFERS ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS offers (
  id             SERIAL PRIMARY KEY,
  user_id        INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title          VARCHAR(120) NOT NULL,
  description    TEXT,
  price          NUMERIC(10,2) NOT NULL DEFAULT 0,
  original_price NUMERIC(10,2),
  quantity       INTEGER      NOT NULL CHECK (quantity >= 0),
  category       VARCHAR(50)  NOT NULL,
  photo_url      TEXT,
  location       GEOMETRY(POINT, 4326) NOT NULL,
  address        TEXT,
  expires_at     TIMESTAMP    NOT NULL,
  status         VARCHAR(20)  DEFAULT 'active'
                 CHECK (status IN ('active','paused','completed','expired')),
  views_count    INTEGER      DEFAULT 0,
  created_at     TIMESTAMP    DEFAULT NOW(),
  updated_at     TIMESTAMP    DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_offers_geo     ON offers USING GIST(location);
CREATE INDEX IF NOT EXISTS idx_offers_status  ON offers(status);
CREATE INDEX IF NOT EXISTS idx_offers_expires ON offers(expires_at);
CREATE INDEX IF NOT EXISTS idx_offers_user    ON offers(user_id);

-- ─── RESERVATIONS ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reservations (
  id            SERIAL PRIMARY KEY,
  offer_id      INTEGER     NOT NULL REFERENCES offers(id),
  buyer_id      INTEGER     NOT NULL REFERENCES users(id),
  pickup_code   VARCHAR(10) UNIQUE NOT NULL,
  status        VARCHAR(20) DEFAULT 'pending'
                CHECK (status IN ('pending','confirmed','cancelled','expired')),
  confirmed_at  TIMESTAMP,
  created_at    TIMESTAMP   DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_res_offer  ON reservations(offer_id);
CREATE INDEX IF NOT EXISTS idx_res_buyer  ON reservations(buyer_id);
CREATE INDEX IF NOT EXISTS idx_res_code   ON reservations(pickup_code);

-- ─── REVIEWS ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reviews (
  id             SERIAL PRIMARY KEY,
  reviewer_id    INTEGER  NOT NULL REFERENCES users(id),
  reviewed_id    INTEGER  NOT NULL REFERENCES users(id),
  reservation_id INTEGER  REFERENCES reservations(id),
  score          SMALLINT NOT NULL CHECK (score BETWEEN 1 AND 5),
  comment        TEXT,
  created_at     TIMESTAMP DEFAULT NOW(),
  UNIQUE (reviewer_id, reservation_id)
);

-- Trigger: mise à jour automatique du rating
CREATE OR REPLACE FUNCTION update_user_rating() RETURNS TRIGGER AS $$
BEGIN
  UPDATE users SET
    rating       = (SELECT ROUND(AVG(score)::numeric, 2) FROM reviews WHERE reviewed_id = NEW.reviewed_id),
    rating_count = (SELECT COUNT(*) FROM reviews WHERE reviewed_id = NEW.reviewed_id)
  WHERE id = NEW.reviewed_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_rating ON reviews;
CREATE TRIGGER trg_rating
  AFTER INSERT OR UPDATE ON reviews
  FOR EACH ROW EXECUTE FUNCTION update_user_rating();

-- ─── TRANSACTIONS ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS transactions (
  id             SERIAL PRIMARY KEY,
  reservation_id INTEGER       NOT NULL REFERENCES reservations(id),
  amount         NUMERIC(10,2) NOT NULL,
  commission     NUMERIC(10,2) NOT NULL,
  method         VARCHAR(30)   DEFAULT 'cash'
                 CHECK (method IN ('cash','cib','baridimob')),
  status         VARCHAR(20)   DEFAULT 'pending'
                 CHECK (status IN ('pending','completed','refunded')),
  created_at     TIMESTAMP     DEFAULT NOW()
);

-- ─── FAVORITES ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS favorites (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  offer_id   INTEGER NOT NULL REFERENCES offers(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE (user_id, offer_id)
);
CREATE INDEX IF NOT EXISTS idx_fav_user ON favorites(user_id);

-- ─── NOTIFICATIONS ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type       VARCHAR(60) NOT NULL,
  title      VARCHAR(120),
  body       TEXT,
  data       JSONB,
  is_read    BOOLEAN   DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notif_user ON notifications(user_id, is_read);

-- ─── VOUCHERS / BONS ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS vouchers (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER       NOT NULL REFERENCES users(id),
  code        VARCHAR(20)   UNIQUE NOT NULL,
  amount      NUMERIC(10,2) NOT NULL,
  is_used     BOOLEAN       DEFAULT FALSE,
  used_at     TIMESTAMP,
  expires_at  TIMESTAMP,
  source      VARCHAR(50),    -- 'invite', 'promo', 'admin'
  created_at  TIMESTAMP     DEFAULT NOW()
);

-- ─── AUTO-EXPIRE OFFERS ─────────────────────────────────────────
CREATE OR REPLACE FUNCTION auto_expire_offers() RETURNS void AS $$
  UPDATE offers SET status = 'expired'
  WHERE status = 'active' AND expires_at < NOW();
$$ LANGUAGE SQL;

-- ─── STATS VIEW ─────────────────────────────────────────────────
CREATE OR REPLACE VIEW seller_stats AS
SELECT
  u.id, u.name, u.rating,
  COUNT(DISTINCT o.id)                                                         AS total_offers,
  COALESCE(SUM(o.views_count), 0)                                              AS total_views,
  COUNT(DISTINCT r.id) FILTER (WHERE r.status != 'cancelled')                  AS total_reservations,
  COUNT(DISTINCT r.id) FILTER (WHERE r.status = 'confirmed')                   AS confirmed_pickups,
  COALESCE(SUM(t.amount), 0)                                                   AS total_revenue,
  COALESCE(SUM(t.commission), 0)                                               AS total_commission,
  ROUND(
    COUNT(DISTINCT r.id) FILTER (WHERE r.status='confirmed')::numeric
    / NULLIF(COUNT(DISTINCT r.id) FILTER (WHERE r.status!='cancelled'), 0) * 100, 1
  )                                                                             AS pickup_rate_pct,
  COUNT(DISTINCT r.id) FILTER (WHERE r.status='confirmed') * 0.5               AS kg_saved
FROM users u
LEFT JOIN offers o       ON o.user_id = u.id
LEFT JOIN reservations r ON r.offer_id = o.id
LEFT JOIN transactions t ON t.reservation_id = r.id AND t.status = 'completed'
WHERE u.role IN ('seller','asso')
GROUP BY u.id, u.name, u.rating;

-- ─── DONNÉES DE TEST ────────────────────────────────────────────
-- (Décommenter pour le développement local)
/*
INSERT INTO users (phone, name, role, is_verified) VALUES
  ('+213555000001', 'Le Fournil d''Alger', 'seller', true),
  ('+213555000002', 'Restaurant Saveurs',  'seller', true),
  ('+213555000003', 'Boulangerie Centrale','seller', true),
  ('+213555000099', 'Test Acheteur',       'buyer',  false);

INSERT INTO offers (user_id, title, price, original_price, quantity, category, expires_at, description, location) VALUES
  (1, 'Panier boulangerie', 300, 900, 5, 'bakery', NOW() + INTERVAL '3 hours',
   'Pain, viennoiseries, gâteaux du jour', ST_MakePoint(3.0588, 36.7538)),
  (2, 'Plateau repas complet', 500, 1500, 3, 'restaurant', NOW() + INTERVAL '2 hours',
   'Entrée + plat + dessert du jour', ST_MakePoint(3.0622, 36.7551)),
  (3, 'Baguettes x10', 0, 200, 10, 'bakery', NOW() + INTERVAL '1 hour',
   'Don gratuit — pain de la journée', ST_MakePoint(3.0499, 36.7491));
*/
