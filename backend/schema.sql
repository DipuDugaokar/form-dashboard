
USE formflow_db;

-- =========================================
-- 1. USERS
-- Admin and Editor accounts
-- =========================================

CREATE TABLE IF NOT EXISTS users (
    id CHAR(36) PRIMARY KEY,
    display_name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('Admin', 'Editor') NOT NULL DEFAULT 'Editor',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
);


-- =========================================
-- 2. BRANDS
-- Brand master data
-- =========================================

CREATE TABLE IF NOT EXISTS brands (
    id CHAR(36) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
);


-- =========================================
-- 3. MARKETS
-- Market master data
-- =========================================

CREATE TABLE IF NOT EXISTS markets (
    id CHAR(36) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
);


-- =========================================
-- 4. FORMS
-- Campaign form details
-- =========================================

CREATE TABLE IF NOT EXISTS forms (
    id CHAR(36) PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    brand VARCHAR(100) NOT NULL,
    market VARCHAR(100) NOT NULL,
    brand_market_slug VARCHAR(160) NOT NULL,
    campaign_slug VARCHAR(160) NOT NULL,

    status ENUM('draft', 'published', 'archived')
        NOT NULL DEFAULT 'draft',

    draft_version INT UNSIGNED DEFAULT NULL,
    published_version INT UNSIGNED DEFAULT NULL,

    deleted_at TIMESTAMP NULL DEFAULT NULL,

    created_by CHAR(36) DEFAULT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY uq_campaign_route (
        brand_market_slug,
        campaign_slug
    ),

    CONSTRAINT fk_forms_creator
        FOREIGN KEY (created_by)
        REFERENCES users(id)
        ON DELETE SET NULL
);


-- =========================================
-- 5. FORM_VERSIONS
-- Versioned form definitions
-- =========================================

CREATE TABLE IF NOT EXISTS form_versions (
    form_id CHAR(36) NOT NULL,
    version_number INT UNSIGNED NOT NULL,
    definition JSON NOT NULL,
    created_by CHAR(36) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (form_id, version_number),

    CONSTRAINT fk_versions_form
        FOREIGN KEY (form_id)
        REFERENCES forms(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_versions_creator
        FOREIGN KEY (created_by)
        REFERENCES users(id)
        ON DELETE SET NULL
);


-- =========================================
-- 6. SUBMISSIONS
-- Customer form submissions
-- =========================================

CREATE TABLE IF NOT EXISTS submissions (
    id CHAR(36) PRIMARY KEY,
    form_id CHAR(36) NOT NULL,
    form_version INT UNSIGNED NOT NULL,
    answers JSON NOT NULL,
    utm JSON DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_submissions_form (form_id),
    INDEX idx_submissions_date (created_at),

    CONSTRAINT fk_submissions_version
        FOREIGN KEY (form_id, form_version)
        REFERENCES form_versions(form_id, version_number)
        ON DELETE RESTRICT
);


-- =========================================
-- VERIFY DATABASE TABLES
-- =========================================

SHOW TABLES;
