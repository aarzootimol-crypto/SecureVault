# SecureVault — Secure Password Management System

PRG800 group project. A web-based, zero-knowledge password manager:
store, generate, and manage credentials and sensitive documents in an
AES-256 encrypted vault, protected by a hashed master password and 2FA.

## Tech stack (per Milestone 3, Part D constraints)

- **Frontend:** React + Vite (`/client`)
- **Backend:** Node.js + Express (`/server`)
- **Database:** MySQL (`/database/schema.sql`)
- **Version control:** GitHub

## Project structure

```
SecureVault/
├── client/                 React frontend (Vite)
│   └── src/
│       ├── pages/          Login.jsx, Vault.jsx
│       ├── api.js          fetch helper + session token
│       └── main.jsx        routes
├── server/                 Express API
│   └── src/
│       ├── config/db.js    MySQL connection pool
│       ├── middleware/     auth (session JWT)
│       ├── controllers/    auth, vault logic
│       ├── routes/         auth, vault endpoints
│       ├── utils/          crypto (AES-256), password generator
│       └── index.js        server entry
└── database/schema.sql     full MySQL schema (11 tables, 3NF)
```

## Setup

### 1. Prerequisites
- Node.js 20+ and npm
- MySQL 8+

### 2. Create the database
```bash
mysql -u root -p < database/schema.sql
```

### 3. Install dependencies (from the SecureVault root)
```bash
npm install
```

### 4. Configure the server
```bash
cd server
cp .env.example .env
# Edit .env: set DB_PASSWORD, JWT_SECRET, and ENCRYPTION_KEY.
# Generate an encryption key:
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 5. Run both apps (from the SecureVault root)
```bash
npm run dev
```
- API: http://localhost:4000
- Web: http://localhost:5173

## What's implemented vs. left for your team

✅ **Done as a starter:**
- Register / login with hashed master password (≥12 chars, mixed types)
- Account lockout after 5 failed attempts
- Session via JWT with 10-minute expiry (idle auto-lock)
- Add / list / retrieve / delete credentials, encrypted with AES-256-GCM
- Password generator
- Audit logging on key actions

🔲 **To build out (mapped to your use cases):**
- **UC-01:** 2FA verification step (TOTP/email) before issuing the session
- **UC-04:** Store / retrieve sensitive documents (`secure_documents` table)
- **UC-05:** Password health analysis + reuse detection + security alerts
- Email service integration (verification / reset / alerts)
- Tests, input validation hardening, and deployment

## Mapping to your design docs

| Doc artifact | Where it lives |
|---|---|
| Domain classes (User, Vault, Credential…) | `server/src/controllers`, DB tables |
| Database design (Part E) | `database/schema.sql` |
| Business rules (Part D) | auth/vault controllers, crypto util |
| Use cases (Part B) | route handlers (UC noted in comments) |
