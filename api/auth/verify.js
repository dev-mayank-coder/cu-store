import crypto from 'crypto';

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a), 'utf8');
  const bufB = Buffer.from(String(b), 'utf8');
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method Not Allowed' });
  }

  const adminUser = (process.env.ADMIN_USERNAME || 'admin').toLowerCase().trim();
  const adminPass = (process.env.ADMIN_PASSWORD || '').trim();
  const managerUser = (process.env.MANAGER_USERNAME || 'manager').toLowerCase().trim();
  const managerPass = (process.env.MANAGER_PASSWORD || '').trim();

  if (!adminPass && !managerPass) {
    return res.status(503).json({
      success: false,
      error: 'Staff authentication is not configured on the server (set ADMIN_PASSWORD).'
    });
  }

  const { username = '', password = '' } = req.body || {};
  const u = String(username).toLowerCase().trim();
  const p = String(password).trim();

  const isAdmin = Boolean(adminPass) && u === adminUser && safeEqual(p, adminPass);
  const isManager = Boolean(managerPass) && u === managerUser && safeEqual(p, managerPass);

  if (isAdmin || isManager) {
    const token = crypto.createHmac('sha256', SESSION_SECRET).update(`${u}:${Date.now()}`).digest('hex');
    return res.status(200).json({
      success: true,
      token,
      user: {
        id: isAdmin ? 'usr_admin_01' : 'usr_mgr_01',
        name: isAdmin ? 'Master Administrator' : 'CU Store Manager',
        role: 'admin',
        username: u
      }
    });
  }

  return res.status(401).json({
    success: false,
    error: 'Invalid manager / administrator credentials.'
  });
}
