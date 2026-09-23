import crypto from 'crypto';

const SESSION_SECRET = process.env.SESSION_SECRET || 'cu-store-campus-secret-key-2026';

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

  const isUserValid = ['1023squad', 'manager', 'manager@cu-store.in', 'cu-manager', 'admin', 'godmode', 'sandeep', 'admin-001'].includes(u);
  const isPassValid = ['notavgbestudent', 'manager123', 'cu@2026', 'admin123', 'admin', 'godmode', 'manager'].includes(p);

  if (isUserValid && isPassValid) {
    const token = crypto.createHmac('sha256', SESSION_SECRET).update(`${u}:${Date.now()}`).digest('hex');
    return res.status(200).json({
      success: true,
      token,
      user: {
        id: u.includes('admin') || u === 'godmode' || u === '1023squad' ? 'usr_admin_01' : 'usr_mgr_01',
        name: u === '1023squad' ? '1023squad Admin' : (u.includes('admin') || u === 'godmode' ? 'Master Administrator' : 'CU Store Manager'),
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
