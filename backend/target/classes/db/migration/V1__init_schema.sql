-- FashionFlow Database Schema
-- V1__init_schema.sql

-- ── Extensions ─────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";   -- for fast LIKE search

-- ── Users ──────────────────────────────────────────────────
CREATE TABLE users (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email       VARCHAR(255) NOT NULL UNIQUE,
    password    VARCHAR(255) NOT NULL,
    first_name  VARCHAR(100) NOT NULL,
    last_name   VARCHAR(100) NOT NULL,
    role        VARCHAR(20)  NOT NULL DEFAULT 'USER'
                    CHECK (role IN ('ADMIN','USER','GUEST')),
    enabled     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email  ON users(email);
CREATE INDEX idx_users_role   ON users(role);

-- ── Products ───────────────────────────────────────────────
CREATE TABLE products (
    id               UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    name             VARCHAR(255) NOT NULL,
    description      TEXT,
    category         VARCHAR(30)  NOT NULL
                        CHECK (category IN ('TOPS','BOTTOMS','DRESSES','OUTERWEAR','ACCESSORIES','SHOES')),
    price            DECIMAL(10,2) NOT NULL CHECK (price >= 0),
    original_price   DECIMAL(10,2),
    stock_quantity   INT          NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
    average_rating   DECIMAL(3,2) DEFAULT 0.0,
    review_count     INT          DEFAULT 0,
    view_count       INT          DEFAULT 0,
    is_new           BOOLEAN      DEFAULT FALSE,
    is_sale          BOOLEAN      DEFAULT FALSE,
    created_at       TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_products_price     ON products(price);
CREATE INDEX idx_products_created   ON products(created_at DESC);
CREATE INDEX idx_products_views     ON products(view_count DESC);
-- GIN index for full-text search on name
CREATE INDEX idx_products_name_trgm ON products USING gin(name gin_trgm_ops);
-- Composite index for common filter queries
CREATE INDEX idx_products_cat_price ON products(category, price);

-- ── Product Sizes (collection table) ──────────────────────
CREATE TABLE product_sizes (
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    size       VARCHAR(5) NOT NULL CHECK (size IN ('XS','S','M','L','XL','XXL'))
);
CREATE INDEX idx_product_sizes ON product_sizes(product_id);

-- ── Product Images (collection table) ─────────────────────
CREATE TABLE product_images (
    product_id UUID         NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    image_url  VARCHAR(500) NOT NULL,
    sort_order INT          DEFAULT 0
);
CREATE INDEX idx_product_images ON product_images(product_id);

-- ── Orders ─────────────────────────────────────────────────
CREATE TABLE orders (
    id                        UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id                   UUID          NOT NULL REFERENCES users(id),
    status                    VARCHAR(20)   NOT NULL DEFAULT 'PENDING'
                                  CHECK (status IN ('PENDING','PAID','PROCESSING','SHIPPED','DELIVERED','CANCELLED')),
    total_amount              DECIMAL(10,2) NOT NULL,
    stripe_payment_intent_id  VARCHAR(255),
    shipping_address_json     JSONB,
    created_at                TIMESTAMP     NOT NULL DEFAULT NOW(),
    updated_at                TIMESTAMP     NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_orders_user    ON orders(user_id);
CREATE INDEX idx_orders_status  ON orders(status);
CREATE INDEX idx_orders_created ON orders(created_at DESC);
CREATE INDEX idx_orders_stripe  ON orders(stripe_payment_intent_id);

-- ── Order Items ────────────────────────────────────────────
CREATE TABLE order_items (
    id            UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id      UUID          NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id    UUID          NOT NULL REFERENCES products(id),
    selected_size VARCHAR(5)    NOT NULL,
    quantity      INT           NOT NULL CHECK (quantity > 0),
    unit_price    DECIMAL(10,2) NOT NULL
);

CREATE INDEX idx_order_items_order   ON order_items(order_id);
CREATE INDEX idx_order_items_product ON order_items(product_id);

-- ── User Behavior (AI signals) ─────────────────────────────
CREATE SEQUENCE user_behavior_seq INCREMENT BY 50 START WITH 1;

CREATE TABLE user_behavior (
    id          BIGINT       PRIMARY KEY DEFAULT nextval('user_behavior_seq'),
    user_id     UUID         NOT NULL,
    product_id  UUID         NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    action      VARCHAR(20)  NOT NULL
                    CHECK (action IN ('VIEW','WISHLIST','CART','PURCHASE')),
    score       FLOAT        NOT NULL,
    occurred_at TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_behavior_user      ON user_behavior(user_id);
CREATE INDEX idx_behavior_product   ON user_behavior(product_id);
CREATE INDEX idx_behavior_occurred  ON user_behavior(occurred_at DESC);
CREATE INDEX idx_behavior_user_prod ON user_behavior(user_id, product_id);

-- ── Partition user_behavior by month (production) ─────────
-- In production, convert to partitioned table:
-- ALTER TABLE user_behavior PARTITION BY RANGE (occurred_at);

-- ── Triggers: auto-update updated_at ──────────────────────
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ language 'plpgsql';

CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_products_updated_at
    BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_orders_updated_at
    BEFORE UPDATE ON orders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ── Seed: Admin user ───────────────────────────────────────
-- Password: Admin1234! (BCrypt $2a$12$...)
INSERT INTO users (email, password, first_name, last_name, role) VALUES
  ('admin@fashionflow.com',
   '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LE3KJVeqQwBs7ZbGy',
   'Admin', 'User', 'ADMIN'),
  ('user@fashionflow.com',
   '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LE3KJVeqQwBs7ZbGy',
   'Jane', 'Doe', 'USER');

-- ── Seed: Sample products ──────────────────────────────────
INSERT INTO products (id, name, description, category, price, original_price, stock_quantity, average_rating, review_count, view_count, is_new, is_sale) VALUES
  (uuid_generate_v4(), 'Oversized Linen Shirt',     'Premium linen, relaxed silhouette', 'TOPS',       89.00,  NULL,  45, 4.7, 128, 1240, TRUE,  FALSE),
  (uuid_generate_v4(), 'High-Waist Tapered Trousers','Italian wool blend, tailored fit', 'BOTTOMS',   145.00,  NULL,  32, 4.8,  89,  980, TRUE,  FALSE),
  (uuid_generate_v4(), 'Slip Midi Dress',            'Silk-touch fabric, adjustable straps','DRESSES',119.00, 159.00, 28, 4.6, 204, 2100, FALSE, TRUE),
  (uuid_generate_v4(), 'Structured Wool Blazer',     'Single-button, notch lapel',       'OUTERWEAR', 245.00,  NULL,  18, 4.9,  67,  760, FALSE, FALSE),
  (uuid_generate_v4(), 'Leather Belt',               'Full-grain leather, brass buckle', 'ACCESSORIES', 55.00, NULL,  60, 4.5,  45,  430, FALSE, FALSE),
  (uuid_generate_v4(), 'Wide-Leg Denim Jeans',       '100% organic cotton denim',        'BOTTOMS',    95.00, 125.00, 40, 4.4, 156, 1890, FALSE, TRUE),
  (uuid_generate_v4(), 'Ribbed Knit Turtleneck',     'Merino wool, slim fit',            'TOPS',       75.00,  NULL,  55, 4.6, 112,  670, TRUE,  FALSE),
  (uuid_generate_v4(), 'Trench Coat',                'Classic double-breasted cotton',   'OUTERWEAR', 320.00,  NULL,  12, 4.9,  38,  540, FALSE, FALSE);
