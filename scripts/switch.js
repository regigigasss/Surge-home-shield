/*
 * Home Shield · PacketStream switch
 * Tap the panel to flip the switch group between DIRECT and PacketStream.
 * If the group named in the module settings isn't found, it looks for any
 * group that contains the PacketStream proxy, and otherwise explains what's missing.
 */
const args = parseArgs();
const GROUP = clean(args.group) || 'Everything Else';
const PROXY = clean(args.proxy) || 'PacketStream';

(async () => {
  const groups = (await api('GET', '/v1/policy_groups')) || {};
  const names = Object.keys(groups);
  const group = findGroup(groups, GROUP, PROXY);

  if (!group) {
    const lines = names.length
      ? [`No switch group with "${PROXY}" in your active profile.`, `Groups found: ${names.slice(0, 4).join(', ')}`]
      : ['Your active profile has no proxy groups.'];
    lines.push('Select the PacketStream profile in Surge (Profile tab).');
    return $done({ title: 'PacketStream · Setup', content: lines.join('\n'), icon: 'questionmark.circle.fill', 'icon-color': '#FF9F0A' });
  }

  const options = (groups[group] || []).map((p) => p && p.name).filter(Boolean);
  const proxyName = options.find((n) => n.toLowerCase() === PROXY.toLowerCase()) || PROXY;
  const directName = options.find((n) => n.toUpperCase() === 'DIRECT') || 'DIRECT';

  let current = await selected(group);
  if (typeof $trigger !== 'undefined' && $trigger === 'button') {
    $surge.setSelectGroupPolicy(group, current === proxyName ? directName : proxyName);
    current = await selected(group);
  }

  const on = current === proxyName;
  $done({
    title: on ? 'PacketStream · ON' : 'PacketStream · OFF',
    content: on
      ? 'Everything goes through PacketStream (Apple, iCloud & home network stay direct).\nTap to turn off and save data.'
      : `Only your listed sites use PacketStream${current && current !== directName ? ` (now: ${current})` : ''}.\nTap to send everything through it.`,
    icon: on ? 'lock.shield.fill' : 'shield.slash',
    'icon-color': on ? '#30D158' : '#8E8E93',
  });
})();

// Exact name, then case/space-insensitive name, then any group that offers the proxy.
function findGroup(groups, wanted, proxy) {
  const names = Object.keys(groups);
  if (groups[wanted]) return wanted;
  const norm = (s) => String(s).replace(/\s+/g, '').toLowerCase();
  const byName = names.find((n) => norm(n) === norm(wanted));
  if (byName) return byName;
  return names.find((n) => Array.isArray(groups[n]) && groups[n].some((p) => p && norm(p.name) === norm(proxy))) || null;
}

async function selected(group) {
  const r = await api('GET', '/v1/policy_groups/select?group_name=' + encodeURIComponent(group));
  return r && r.policy;
}

// Ignore unfilled module placeholders like {{{GROUP}}}.
function clean(v) { return v && !/^\{\{\{.*\}\}\}$/.test(v.trim()) ? v.trim() : ''; }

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
