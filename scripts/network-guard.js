/*
 * Home Shield · Network Guard
 * Remembers your trusted Wi-Fi (its access points and router) and warns you when
 * something changes, e.g. a fake "evil twin" hotspot with the same name, or a
 * different device pretending to be your router.
 *
 * Tap once on a network you trust to remember it. If you add a new access point
 * to your own network, tap again to trust it too.
 * Seeing the access point (BSSID) needs Location permission for Surge.
 */
const KEY = 'homeshield.trusted.v1';
const isTap = typeof $trigger !== 'undefined' && $trigger === 'button';

const net = typeof $network !== 'undefined' ? $network : {};
const wifi = net.wifi || {};
const v4 = net.v4 || {};
const v6 = net.v6 || {};
const ssid = wifi.ssid;
const bssid = wifi.bssid ? String(wifi.bssid).toLowerCase() : null;
const router = v4.primaryRouter || null;
const myIP = v4.primaryAddress || null;
const hasV6 = !!v6.primaryAddress;

let trusted = {};
try { trusted = JSON.parse($persistentStore.read(KEY) || '{}') || {}; } catch (e) { trusted = {}; }

if (!ssid) {
  finish('Network Guard · Cellular', 'Not on Wi-Fi. Nothing to check.', 'antenna.radiowaves.left.and.right', '#0A84FF');
} else {
  let entry = trusted[ssid];

  if (isTap) {
    entry = entry || { bssids: [], routers: [] };
    if (bssid && !entry.bssids.includes(bssid)) entry.bssids.push(bssid);
    if (router && !entry.routers.includes(router)) entry.routers.push(router);
    trusted[ssid] = entry;
    $persistentStore.write(JSON.stringify(trusted), KEY);
  }

  const info = [`Wi-Fi: ${ssid}${bssid ? ' · AP …' + bssid.slice(-5) : ''}`, `Router ${router || '?'} · Me ${myIP || '?'}`];
  if (hasV6) info.push('IPv6 is on: make sure your profile handles it.');

  if (!entry) {
    finish('Network Guard · Unknown', [...info, 'Not trusted yet. Tap ONLY if this is really your network.'].join('\n'), 'questionmark.diamond.fill', '#FF9F0A');
  } else {
    const warnings = [];
    if (bssid && entry.bssids.length && !entry.bssids.includes(bssid)) {
      warnings.push('NEW access point using your Wi-Fi name. If you did not add one, this could be a fake hotspot.');
    }
    if (router && entry.routers.length && !entry.routers.includes(router)) {
      warnings.push(`Router address changed (was ${entry.routers.join(', ')}). Someone may be intercepting traffic.`);
    }
    if (!bssid) info.push('Give Surge Location access to check access points.');

    if (warnings.length) {
      finish('Network Guard · WARNING', [...warnings, ...info].join('\n'), 'exclamationmark.octagon.fill', '#FF453A');
    } else {
      finish('Network Guard · Trusted', info.join('\n'), 'checkmark.seal.fill', '#30D158');
    }
  }
}

function finish(title, content, icon, color) {
  $done({ title, content, icon, 'icon-color': color });
}
