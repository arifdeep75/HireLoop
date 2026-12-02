
import { Router } from 'express';

import { requireAuth } from '../middleware/auth.js';
import { listCategories } from '../services/jobs.js';

const router = Router();

router.use(requireAuth);

router.get('/', async (req, res) => {
  return res.json({ success: true, categories: await listCategories() });
});

export default router;
