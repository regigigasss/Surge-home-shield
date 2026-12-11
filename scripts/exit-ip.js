/*
 * Home Shield · Exit IP & leak check
 * Shows the IP that websites see right now, compared with your real home IP.
 * Warns if the switch says PacketStream but traffic still leaves from home.
 * Tap the panel to re-check.
 */
const args = parseArgs();
const clean = (v) => (v && !/^\{\{\{.*\}\}\}$/.test(v.trim()) ? v.trim() : '');
const GROUP = clean(args.group) || 'Everything Else';
const PROXY = 'PacketStream';

(async () => {
  let route = 'DIRECT';
  try {
    const groups = (await api('GET', '/v1/policy_groups')) || {};
    const norm = (s) => String(s).replace(/\s+/g, '').toLowerCase();
    const names = Object.keys(groups);
    const group = groups[GROUP] ? GROUP
      : names.find((n) => norm(n) === norm(GROUP))
      || names.find((n) => Array.isArray(groups[n]) && groups[n].some((p) => p && norm(p.name) === norm(PROXY)));
    if (group) {
      const sel = await api('GET', '/v1/policy_groups/select?group_name=' + encodeURIComponent(group));
      if (sel && sel.policy) route = sel.policy;
    }
  } catch (e) { /* group missing: treat as direct */ }

  const home = await lookup('DIRECT');
  const exit = route === 'DIRECT' ? home : await lookup(route);

  if (!home && !exit) {
    return done('Exit IP', 'Could not reach the IP lookup service.', 'exclamationmark.triangle.fill', '#FF9F0A');
  }

  const lines = [];
  if (route === 'DIRECT') {
    lines.push(`Sites see your HOME IP: ${fmt(home)}`);
    lines.push('Switch is off: only listed sites use PacketStream.');
    return done('Exit IP · Direct', lines.join('\n'), 'house.fill', '#FF9F0A');
  }

  if (!exit) {
    lines.push(`${route} did not answer. Check its username/password.`);
    lines.push(`Home: ${fmt(home, true)}`);
    return done('Exit IP · Proxy down', lines.join('\n'), 'xmark.shield.fill', '#FF453A');
  }

  if (home && exit.ip === home.ip) {
    lines.push(`LEAK: traffic still leaves from home (${mask(home.ip)}).`);
    return done('Exit IP · LEAK', lines.join('\n'), 'exclamationmark.shield.fill', '#FF453A');
  }

  lines.push(`Sites see: ${fmt(exit)}`);
  lines.push(`Home hidden: ${fmt(home, true)}`);
  done('Exit IP · Protected', lines.join('\n'), 'checkmark.shield.fill', '#30D158');
})();

// ---------- helpers ----------
function lookup(policy) {
  return get('https://ipwho.is/', policy).then((d) => {
    if (d && d.success !== false && d.ip) {
      return { ip: d.ip, cc: d.country_code, country: d.country, city: d.city, isp: d.connection && (d.connection.isp || d.connection.org) };
    }
    throw new Error('ipwho.is failed');
  }).catch(() => get('https://ipapi.co/json/', policy).then((d) => (
    d && d.ip ? { ip: d.ip, cc: d.country_code, country: d.country_name, city: d.city, isp: d.org } : null
  ))).catch(() => null);
}

function get(url, policy) {
  return new Promise((resolve, reject) => {
    $httpClient.get({ url, policy, timeout: 8, headers: { 'User-Agent': 'Mozilla/5.0' } }, (err, resp, body) => {
      if (err || !resp || resp.status >= 400) return reject(err || new Error('HTTP ' + (resp && resp.status)));
      try { resolve(JSON.parse(body)); } catch (e) { reject(e); }
    });
  });
}

function fmt(info, masked) {
  if (!info) return 'unknown';
  const place = [info.city, info.country].filter(Boolean).join(', ');
  return `${flag(info.cc)} ${masked ? mask(info.ip) : info.ip}${place ? ' · ' + place : ''}${info.isp && !masked ? ' · ' + info.isp : ''}`;
}

// Hide the middle of your home IP so screenshots don't give it away.
function mask(ip) {
  if (!ip) return '?';
  if (ip.includes(':')) { const p = ip.split(':'); return `${p[0]}:${p[1]}:…:${p[p.length - 1]}`; }
  const p = ip.split('.');
  return `${p[0]}.•••.•••.${p[3]}`;
}

function flag(cc) {
  if (!cc || cc.length !== 2) return '🌐';
  return String.fromCodePoint(...cc.toUpperCase().split('').map((c) => 127397 + c.charCodeAt(0)));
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

function done(title, content, icon, color) {
  $done({ title, content, icon, 'icon-color': color });
}
