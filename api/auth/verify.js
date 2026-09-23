import crypto from 'crypto';

const SESSION_SECRET = process.env.SESSION_SECRET || 'change-me-session-secret';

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

  const { username = '', password = '' } = req.body || {};
  const u = String(username).toLowerCase().trim();
  const p = String(password).trim();

  const isUserValid = ['admin', 'manager', 'manager@cu-store.in', 'cu-manager', 'admin', 'superadmin', 'sandeep', 'admin-001'].includes(u);
  const isPassValid = ['change_me_admin_pass', 'change_me_manager_pass', 'change_me_demo_pass', 'change_me_admin_pass_2', 'admin', 'superadmin', 'manager'].includes(p);

  if (isUserValid && isPassValid) {
    const token = crypto.createHmac('sha256', SESSION_SECRET).update(`${u}:${Date.now()}`).digest('hex');
    return res.status(200).json({
      success: true,
      token,
      user: {
        id: u.includes('admin') || u === 'superadmin' || u === 'admin' ? 'usr_admin_01' : 'usr_mgr_01',
        name: u === 'admin' ? 'admin Admin' : (u.includes('admin') || u === 'superadmin' ? 'Master Administrator' : 'CU Store Manager'),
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
