import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  listCredentials,
  addCredential,
  getCredential,
  deleteCredential,
} from '../controllers/vaultController.js';
import { generatePassword } from '../utils/passwordGenerator.js';

const router = Router();
router.use(requireAuth); // every vault route requires an open session

router.get('/credentials', listCredentials);
router.post('/credentials', addCredential);
router.get('/credentials/:id', getCredential);
router.delete('/credentials/:id', deleteCredential);

// UC: Generate Password
router.post('/generate', (req, res) => {
  try {
    res.json({ password: generatePassword(req.body || {}) });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

export default router;
