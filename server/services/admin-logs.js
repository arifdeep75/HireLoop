import db from '../config/db.js';

export async function logAdminAction(adminId, action) {
  if (!adminId || !action) {
    return null;
  }

  const [result] = await db.query(
    'insert into admin_logs (admin_id, action) values (?, ?)',
    [adminId, action]
  );

  return result.insertId;
}

export async function listAdminLogs({ limit = 50, offset = 0 } = {}) {
  const [[{ total }]] = await db.query(
    'select count(*) as total from admin_logs'
  );

  const [rows] = await db.query(
    `select
       l.id,
       l.admin_id as adminId,
       l.action,
       l.created_at as createdAt,
       u.name as adminName,
       u.email as adminEmail
     from admin_logs l
     inner join \`user\` u on u.id = l.admin_id
     order by l.created_at desc, l.id desc
     limit ? offset ?`,
    [limit, offset]
  );

  return { logs: rows, total };
}
