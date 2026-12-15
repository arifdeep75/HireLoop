
import { Router } from 'express';

import { listCategories } from '../services/jobs.js';

const router = Router();

// Category list is public so guests can browse jobs from the home screen.
router.get('/', async (req, res) => {
  return res.json({ success: true, categories: await listCategories() });
});

export default router;
