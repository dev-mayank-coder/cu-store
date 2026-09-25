/**
 * Standalone Keep-Alive Monitor for Render Backend
 * Pings https://cu-store.onrender.com/api/health periodically
 * Usage: node scripts/keep-alive.js
 */

const BACKEND_URL = process.env.PING_URL || 'https://cu-store.onrender.com/api/health';
const INTERVAL_MS = parseInt(process.env.INTERVAL_MS || '300000', 10); // 5 minutes default

async function pingBackend() {
  const timestamp = new Date().toISOString();
  try {
    const start = Date.now();
    const res = await fetch(BACKEND_URL, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(35000)
    });
    const duration = Date.now() - start;
    if (res.ok) {
      console.log(`[${timestamp}] SUCCESS: Backend responded ${res.status} in ${duration}ms`);
    } else {
      console.warn(`[${timestamp}] WARNING: Backend responded with status ${res.status} in ${duration}ms`);
    }
  } catch (err) {
    console.error(`[${timestamp}] ERROR: Ping failed:`, err.message);
  }
}

console.log(`Starting Render Keep-Alive Monitor...`);
console.log(`Target: ${BACKEND_URL}`);
console.log(`Interval: ${INTERVAL_MS / 1000}s`);

// Immediate ping on boot
pingBackend();

// Repeat every 5 minutes
setInterval(pingBackend, INTERVAL_MS);
