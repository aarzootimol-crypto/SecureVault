-- ============================================================
-- SecureVault - MySQL Schema
-- PRG800 Milestone 4 (Database Design, Part E)
-- Relational, 3NF, class-table inheritance for VaultItem.
-- All foreign keys use ON DELETE CASCADE (composition / cleanup).
-- ============================================================

DROP DATABASE IF EXISTS securevault;
CREATE DATABASE securevault CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE securevault;

-- ------------------------------------------------------------
-- users : account owner; master password stored ONLY as a hash
-- ------------------------------------------------------------
CREATE TABLE users (
  user_id              INT AUTO_INCREMENT PRIMARY KEY,
  email                VARCHAR(255) NOT NULL UNIQUE,
  master_password_hash VARCHAR(255) NOT NULL,        -- salted hash; plaintext never stored
  failed_attempts      INT NOT NULL DEFAULT 0,        -- lockout counter
  is_locked            BOOLEAN NOT NULL DEFAULT FALSE,
  created_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- vaults : 1:1 with users
-- ------------------------------------------------------------
CREATE TABLE vaults (
  vault_id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id           INT NOT NULL UNIQUE,             -- 1:1
  auto_lock_minutes INT NOT NULL DEFAULT 10,
  is_locked         BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT fk_vaults_user FOREIGN KEY (user_id)
    REFERENCES users(user_id) ON DELETE CASCADE
);

-- ------------------------------------------------------------
-- vault_items : base table for class-table inheritance
-- item_type is the discriminator
-- ------------------------------------------------------------
CREATE TABLE vault_items (
  item_id    INT AUTO_INCREMENT PRIMARY KEY,
  vault_id   INT NOT NULL,
  item_type  ENUM('CREDENTIAL','DOCUMENT') NOT NULL,
  title      VARCHAR(255) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_items_vault FOREIGN KEY (vault_id)
    REFERENCES vaults(vault_id) ON DELETE CASCADE,
  INDEX idx_items_vault (vault_id)
);

-- ------------------------------------------------------------
-- credentials : subtype (shared PK with vault_items)
-- ------------------------------------------------------------
CREATE TABLE credentials (
  item_id            INT PRIMARY KEY,                -- shared PK = FK to vault_items
  url                VARCHAR(512),
  username           VARCHAR(255),
  encrypted_password VARBINARY(512) NOT NULL,        -- AES-256 ciphertext
  last_changed       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_credentials_item FOREIGN KEY (item_id)
    REFERENCES vault_items(item_id) ON DELETE CASCADE
);

-- ------------------------------------------------------------
-- secure_documents : subtype (shared PK with vault_items)
-- ------------------------------------------------------------
CREATE TABLE secure_documents (
  item_id        INT PRIMARY KEY,                    -- shared PK = FK to vault_items
  file_name      VARCHAR(255) NOT NULL,
  file_type      VARCHAR(50) NOT NULL,               -- allowed types only (PDF/image)
  file_size_kb   INT NOT NULL,                       -- <= 10240 (10 MB rule)
  encrypted_blob LONGBLOB NOT NULL,                  -- AES-256 ciphertext
  CONSTRAINT fk_documents_item FOREIGN KEY (item_id)
    REFERENCES vault_items(item_id) ON DELETE CASCADE,
  CONSTRAINT chk_doc_size CHECK (file_size_kb <= 10240)
);

-- ------------------------------------------------------------
-- two_factor_configs : 0..1 per user
-- ------------------------------------------------------------
CREATE TABLE two_factor_configs (
  tfa_id  INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  method  ENUM('TOTP','EMAIL') NOT NULL,
  secret  VARCHAR(255) NOT NULL,                     -- encrypted
  enabled BOOLEAN NOT NULL DEFAULT FALSE,
  CONSTRAINT fk_tfa_user FOREIGN KEY (user_id)
    REFERENCES users(user_id) ON DELETE CASCADE
);

-- ------------------------------------------------------------
-- sessions : active, time-limited login sessions
-- ------------------------------------------------------------
CREATE TABLE sessions (
  session_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT NOT NULL,
  token      VARCHAR(255) NOT NULL,                  -- opaque session token
  started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME NOT NULL,                      -- drives idle auto-lock
  CONSTRAINT fk_sessions_user FOREIGN KEY (user_id)
    REFERENCES users(user_id) ON DELETE CASCADE,
  INDEX idx_sessions_token (token)
);

-- ------------------------------------------------------------
-- audit_entries : append-only (no update/delete by users)
-- ------------------------------------------------------------
CREATE TABLE audit_entries (
  entry_id   INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT NOT NULL,
  action     VARCHAR(100) NOT NULL,
  timestamp  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ip_address VARCHAR(45),
  CONSTRAINT fk_audit_user FOREIGN KEY (user_id)
    REFERENCES users(user_id) ON DELETE CASCADE,
  INDEX idx_audit_user (user_id)
);

-- ------------------------------------------------------------
-- password_health_reports : a scan of a vault
-- ------------------------------------------------------------
CREATE TABLE password_health_reports (
  report_id     INT AUTO_INCREMENT PRIMARY KEY,
  vault_id      INT NOT NULL,
  generated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  overall_score INT NOT NULL,                        -- 0..100
  CONSTRAINT fk_reports_vault FOREIGN KEY (vault_id)
    REFERENCES vaults(vault_id) ON DELETE CASCADE,
  CONSTRAINT chk_score CHECK (overall_score BETWEEN 0 AND 100)
);

-- ------------------------------------------------------------
-- report_findings : junction (report <-> credential), composite PK
-- ------------------------------------------------------------
CREATE TABLE report_findings (
  report_id INT NOT NULL,
  item_id   INT NOT NULL,
  status    ENUM('WEAK','REUSED','OK') NOT NULL,
  PRIMARY KEY (report_id, item_id),
  CONSTRAINT fk_finding_report FOREIGN KEY (report_id)
    REFERENCES password_health_reports(report_id) ON DELETE CASCADE,
  CONSTRAINT fk_finding_item FOREIGN KEY (item_id)
    REFERENCES credentials(item_id) ON DELETE CASCADE
);

-- ------------------------------------------------------------
-- security_alerts : weak/reused notifications raised for a user
-- ------------------------------------------------------------
CREATE TABLE security_alerts (
  alert_id   INT AUTO_INCREMENT PRIMARY KEY,
  report_id  INT NOT NULL,
  type       ENUM('WEAK','REUSED') NOT NULL,
  message    VARCHAR(255) NOT NULL,
  is_read    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_alerts_report FOREIGN KEY (report_id)
    REFERENCES password_health_reports(report_id) ON DELETE CASCADE
);
