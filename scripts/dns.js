/*
 * Home Shield · DNS
 * Shows DNS speed and whether lookups are encrypted (so people on your Wi-Fi
 * can't read which sites you look up). Tap to flush Surge's DNS cache.
 */
(async () => {
  const tapped = typeof $trigger !== 'undefined' && $trigger === 'button';
  if (tapped) await api('POST', '/v1/dns/flush');

  let delay = null;
  try {
    const r = await api('POST', '/v1/test/dns_delay');
    if (r && typeof r.delay === 'number') delay = Math.round(r.delay * 1000);
  } catch (e) { /* ignore */ }

  let servers = [];
  try {
    const r = await api('GET', '/v1/dns');
    const cache = (r && r.dnsCache) || [];
    servers = [...new Set(cache.map((d) => d.server).filter(Boolean))];
  } catch (e) { /* ignore */ }

  const encrypted = servers.length > 0 && servers.every((s) => /^(https|h3|quic|tls):\/\//i.test(s));
  const plain = servers.filter((s) => !/^(https|h3|quic|tls):\/\//i.test(s));

  const lines = [];
  lines.push(`Speed: ${delay === null ? '?' : delay + ' ms'}${tapped ? ' · cache flushed' : ''}`);
  if (!servers.length) lines.push('No lookups cached yet.');
  else if (encrypted) lines.push('Encrypted: people on your Wi-Fi can\'t read your lookups.');
  else lines.push(`NOT encrypted: ${plain.slice(0, 2).join(', ')}`);

  $done({
    title: 'DNS',
    content: lines.join('\n'),
    icon: encrypted ? 'lock.fill' : servers.length ? 'lock.open.fill' : 'arrow.clockwise.circle',
    'icon-color': encrypted ? '#30D158' : servers.length ? '#FF9F0A' : '#0A84FF',
  });
})();

function api(method, path, body = null) {
  return new Promise((resolve) => $httpAPI(method, path, body, (r) => resolve(r)));
}
