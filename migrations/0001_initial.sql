-- Migration 0001: Initial Funny Chobi D1 Database Schema

CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'owner',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  csrf_token TEXT NOT NULL,
  user_agent TEXT NOT NULL DEFAULT '',
  ip_hash TEXT NOT NULL DEFAULT '',
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  caption TEXT NOT NULL DEFAULT '',
  alt_text TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL,
  cloudinary_public_id TEXT NOT NULL DEFAULT '',
  width INTEGER NOT NULL DEFAULT 0,
  height INTEGER NOT NULL DEFAULT 0,
  format TEXT NOT NULL DEFAULT 'jpg',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  view_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  published_at TEXT
);

CREATE TABLE IF NOT EXISTS post_views (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id INTEGER NOT NULL,
  viewer_hash TEXT NOT NULL,
  viewed_date TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
  UNIQUE(post_id, viewer_hash, viewed_date)
);

CREATE TABLE IF NOT EXISTS site_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  site_name TEXT NOT NULL DEFAULT 'Funny Chobi',
  tagline TEXT NOT NULL DEFAULT 'Funny drawings. Original pictures. Endless smiles.',
  logo_text TEXT NOT NULL DEFAULT 'Funny Chobi',
  seo_title TEXT NOT NULL DEFAULT 'Funny Chobi — Funny drawings. Original pictures. Endless smiles.',
  seo_description TEXT NOT NULL DEFAULT 'Explore original funny drawings, witty hand-drawn cartoons, and humorous illustrations on Funny Chobi.',
  facebook_url TEXT NOT NULL DEFAULT '',
  instagram_url TEXT NOT NULL DEFAULT '',
  twitter_url TEXT NOT NULL DEFAULT '',
  contact_email TEXT NOT NULL DEFAULT 'hello@funnychobi.com',
  contact_location TEXT NOT NULL DEFAULT 'Dhaka, Bangladesh',
  about_intro TEXT NOT NULL DEFAULT 'Funny Chobi is an independent gallery of original hand-drawn cartoons, everyday observational humor, and clean black-and-white illustrations crafted to brighten your feed.',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS login_attempts (
  ip_hash TEXT PRIMARY KEY,
  attempt_count INTEGER NOT NULL DEFAULT 0,
  window_start TEXT NOT NULL,
  locked_until TEXT
);

CREATE INDEX IF NOT EXISTS idx_posts_slug ON posts(slug);
CREATE INDEX IF NOT EXISTS idx_posts_status ON posts(status);
CREATE INDEX IF NOT EXISTS idx_posts_published_at ON posts(published_at);
CREATE INDEX IF NOT EXISTS idx_posts_status_published_at ON posts(status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_sessions_token_hash ON sessions(token_hash);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_post_views_post_id ON post_views(post_id);

INSERT OR IGNORE INTO site_settings (
  id,
  site_name,
  tagline,
  logo_text,
  seo_title,
  seo_description,
  contact_email,
  contact_location,
  about_intro
) VALUES (
  1,
  'Funny Chobi',
  'Funny drawings. Original pictures. Endless smiles.',
  'Funny Chobi',
  'Funny Chobi — Funny drawings. Original pictures. Endless smiles.',
  'Explore original funny drawings, witty hand-drawn cartoons, and humorous illustrations on Funny Chobi.',
  'hello@funnychobi.com',
  'Dhaka, Bangladesh',
  'Funny Chobi is an independent gallery of original hand-drawn cartoons, everyday observational humor, and clean black-and-white illustrations crafted to brighten your feed.'
);
