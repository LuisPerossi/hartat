DROP TABLE IF EXISTS events;
DROP TABLE IF EXISTS posts;
DROP TABLE IF EXISTS images;
DROP TABLE IF EXISTS categories;

CREATE TABLE categories(
    id              INTEGER         PRIMARY KEY,
    name            TEXT            NOT NULL,
    color           TEXT            NOT NULL            DEFAULT '#C58852'
);

CREATE TABLE images(
    id              INTEGER         PRIMARY KEY,
    key             TEXT            NOT NULL            UNIQUE,
    name            TEXT            NOT NULL,
    extension       TEXT            NOT NULL,
    uploaded_at     DATETIME        NOT NULL            DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE posts(
    id              INTEGER         PRIMARY KEY,
    title           TEXT            NOT NULL,
    slug            TEXT            UNIQUE,
    content         TEXT            NOT NULL,
    banner_alignment TEXT           NOT NULL            DEFAULT 'center',
    is_highlighted  INTEGER         NOT NULL            DEFAULT 0,
    created_at      DATETIME        NOT NULL            DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME        NOT NULL            DEFAULT CURRENT_TIMESTAMP,

    category_id     INTEGER,
    image_id        INTEGER,

    CONSTRAINT fk_post_category
        FOREIGN KEY (category_id)
        REFERENCES categories(id)
        ON DELETE SET NULL,

    CONSTRAINT fk_post_image
        FOREIGN KEY (image_id)
        REFERENCES images(id)
        ON DELETE SET NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_posts_slug ON posts(slug);
CREATE INDEX IF NOT EXISTS idx_posts_highlighted ON posts(is_highlighted);
CREATE INDEX IF NOT EXISTS idx_posts_category ON posts(category_id);
CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at);

CREATE TABLE events(
    id              INTEGER         PRIMARY KEY,
    title           TEXT            NOT NULL,
    description     TEXT                            DEFAULT '',
    type            TEXT            NOT NULL        DEFAULT 'regular',
    url             TEXT,
    date_start      DATETIME        NOT NULL        DEFAULT CURRENT_TIMESTAMP,
    date_end        DATETIME        NOT NULL        DEFAULT CURRENT_TIMESTAMP,

    image_id        INTEGER,

    CONSTRAINT fk_event_image
        FOREIGN KEY (image_id)
        REFERENCES images(id)
        ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_events_type ON events(type);
CREATE INDEX IF NOT EXISTS idx_events_date_start ON events(date_start);
CREATE INDEX IF NOT EXISTS idx_events_date_end ON events(date_end);
