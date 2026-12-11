/*
 * Home Shield · PacketStream switch
 * Tap the panel to flip "Everything Else" between DIRECT and PacketStream.
 */
const args = parseArgs();
const GROUP = args.group || 'Everything Else';
const PROXY = args.proxy || 'PacketStream';

(async () => {
  let current = null;
  try {
    const sel = await api('GET', '/v1/policy_groups/select?group_name=' + encodeURIComponent(GROUP));
    current = sel && sel.policy;
  } catch (e) { /* ignore */ }

  if (!current) {
    return $done({
      title: 'PacketStream',
      content: `No group called "${GROUP}" in your profile.`,
      icon: 'questionmark.circle.fill',
      'icon-color': '#8E8E93',
    });
  }

  if (typeof $trigger !== 'undefined' && $trigger === 'button') {
    const next = current === PROXY ? 'DIRECT' : PROXY;
    if ($surge.setSelectGroupPolicy(GROUP, next)) current = next;
  }

  const on = current === PROXY;
  $done({
    title: on ? 'PacketStream · ON' : 'PacketStream · OFF',
    content: on
      ? 'Everything goes through PacketStream (Apple, iCloud & home network stay direct).\nTap to turn off and save data.'
      : 'Only your listed sites use PacketStream.\nTap to send everything through it.',
    icon: on ? 'lock.shield.fill' : 'shield.slash',
    'icon-color': on ? '#30D158' : '#8E8E93',
  });
})();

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
