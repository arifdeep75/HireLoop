
import db from '../config/db.js';

export async function createNotification(userId, message) {
  if (!userId || !message) {
    return null;
  }

  const [result] = await db.query(
    'insert into notifications (user_id, message) values (?, ?)',
    [userId, message]
  );

  return result.insertId;
}

export async function listNotifications(userId, limit = 50) {
  const [rows] = await db.query(
    `select id, message, is_read as isRead, created_at as createdAt
     from notifications
     where user_id = ?
     order by created_at desc, id desc
     limit ?`,
    [userId, limit]
  );

  return rows.map((row) => ({
    ...row,
    isRead: Boolean(row.isRead),
  }));
}

export async function countUnreadNotifications(userId) {
  const [[row]] = await db.query(
    'select count(*) as total from notifications where user_id = ? and is_read = 0',
    [userId]
  );

  return row.total;
}

export async function markNotificationRead(id, userId) {
  const [result] = await db.query(
    'update notifications set is_read = 1 where id = ? and user_id = ?',
    [id, userId]
  );

  return result.affectedRows > 0;
}

export async function markAllNotificationsRead(userId) {
  const [result] = await db.query(
    'update notifications set is_read = 1 where user_id = ? and is_read = 0',
    [userId]
  );

  return result.affectedRows;
}
