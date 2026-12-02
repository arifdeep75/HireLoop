
import { Router } from 'express';

import { requireAuth } from '../middleware/auth.js';
import {
  countUnreadNotifications,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notifications.js';
import { HttpError } from '../utils/http-error.js';
import { positiveId } from '../utils/validation.js';

const router = Router();

router.use(requireAuth);

router.get('/', async (req, res) => {
  const [notifications, unreadCount] = await Promise.all([
    listNotifications(req.user.id),
    countUnreadNotifications(req.user.id),
  ]);

  return res.json({ success: true, notifications, unreadCount });
});

router.patch('/read-all', async (req, res) => {
  return res.json({
    success: true,
    marked: await markAllNotificationsRead(req.user.id),
  });
});

router.patch('/:id/read', async (req, res) => {
  const id = positiveId(req.params.id);

  if (!(await markNotificationRead(id, req.user.id))) {
    throw new HttpError(404, 'Notification not found.');
  }

  return res.json({ success: true, read: true });
});

export default router;
