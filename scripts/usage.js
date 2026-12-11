/*
 * Home Shield · PacketStream usage
 * Data sent through PacketStream since Surge started, and roughly what it cost.
 * Also keeps a running total across restarts. Tap to refresh.
 */
const args = parseArgs();
const PROXY = args.proxy || 'PacketStream';
const RATE = parseFloat(args.rate) || 1.0; // USD per GB
const KEY = 'homeshield.usage.v1';

(async () => {
  let traffic = null;
  try { traffic = await api('GET', '/v1/traffic'); } catch (e) { /* ignore */ }
  if (!traffic) {
    return $done({ title: 'PacketStream Usage', content: 'Surge did not return traffic data.', icon: 'chart.bar.xaxis', 'icon-color': '#8E8E93' });
  }

  const conn = findConnector(traffic.connector || {}, PROXY);
  const session = conn ? (Number(conn.in) || 0) + (Number(conn.out) || 0) : 0;
  const startTime = Math.floor(Number(traffic.startTime) || 0);

  // Running total across Surge restarts.
  let store = {};
  try { store = JSON.parse($persistentStore.read(KEY) || '{}') || {}; } catch (e) { store = {}; }
  if (store.startTime !== startTime) {
    store.total = (store.total || 0) + (store.lastSession || 0);
    store.startTime = startTime;
  }
  store.lastSession = session;
  $persistentStore.write(JSON.stringify(store), KEY);
  const allTime = (store.total || 0) + session;

  const uptime = startTime ? since(startTime * 1000) : '?';
  const lines = [
    `This session: ${bytes(session)} · ~$${cost(session)}`,
    `Tracked total: ${bytes(allTime)} · ~$${cost(allTime)}`,
    `Surge running ${uptime} · at $${RATE.toFixed(2)}/GB`,
  ];
  if (!conn) lines.unshift(`No traffic through "${PROXY}" yet.`);

  const heavy = session > 0.5 * 1024 ** 3;
  $done({
    title: 'PacketStream Usage',
    content: lines.join('\n'),
    icon: heavy ? 'gauge.with.dots.needle.67percent' : 'gauge.with.dots.needle.33percent',
    'icon-color': heavy ? '#FF9F0A' : '#0A84FF',
  });
})();

function findConnector(connectors, name) {
  if (connectors[name]) return connectors[name];
  const key = Object.keys(connectors).find((k) => k.toLowerCase() === name.toLowerCase());
  return key ? connectors[key] : null;
}

function cost(b) { return ((b / 1024 ** 3) * RATE).toFixed(3); }

function bytes(b) {
  const u = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0;
  while (b >= 1024 && i < u.length - 1) { b /= 1024; i++; }
  return `${b.toFixed(i ? 1 : 0)} ${u[i]}`;
}

function since(ms) {
  let s = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  const d = Math.floor(s / 86400); s %= 86400;
  const h = Math.floor(s / 3600); s %= 3600;
  const m = Math.floor(s / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
}

function api(method, path, body = null) {
  return new Promise((resolve) => $httpAPI(method, path, body, (r) => resolve(r)));
}

function parseArgs() {
  if (typeof $argument === 'undefined' || !$argument) return {};
  return Object.fromEntries($argument.split('&').map((kv) => {
    const i = kv.indexOf('=');
    return i < 0 ? [kv, ''] : [kv.slice(0, i), decodeURIComponent(kv.slice(i + 1))];
  }));
}
