import express from 'express';
import cors from 'cors';
import 'dotenv/config';

import { pingDb } from './config/db.js';
import authRoutes from './routes/auth.js';
import vaultRoutes from './routes/vault.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '12mb' })); // room for document uploads (10 MB rule)

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/vault', vaultRoutes);

const PORT = process.env.PORT || 4000;

pingDb()
  .then(() => {
    app.listen(PORT, () => console.log(`SecureVault API running on http://localhost:${PORT}`));
  })
  .catch((e) => {
    console.error('Cannot connect to MySQL. Check your .env and that the DB is running.');
    console.error(e.message);
    process.exit(1);
  });
