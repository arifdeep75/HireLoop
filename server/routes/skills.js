
import { Router } from 'express';

import db from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';
import { stringField } from '../utils/validation.js';

const router = Router();

router.use(requireAuth);

router.get('/', async (req, res) => {
  const [skills] = await db.query(
    'select id, name from skills order by name'
  );

  return res.json({ success: true, skills });
});

router.post('/', async (req, res) => {
  const name = stringField(req.body.name, 'Skill name', {
    max: 100,
    required: true,
  });

  await db.query('insert ignore into skills (name) values (?)', [name]);

  const [rows] = await db.query(
    'select id, name from skills where name = ?',
    [name]
  );

  return res.json({ success: true, skill: rows[0] });
});

export default router;
