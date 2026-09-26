function barColor(p) {
  if (p >= 80) return '#e05c5c';
  if (p >= 50) return '#d4a017';
  return '#3b9eca';
}

function timeUntil(iso) {
  if (!iso) return '';
  const diff = new Date(iso) - new Date();
  if (diff <= 0) return 'resetting soon';
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  return h > 0 ? `resets in ${h}h ${m}m` : `resets in ${m}m`;
}

function weeklyReset(iso) {
  if (!iso) return '';
  return 'resets ' + new Date(iso).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' });
}

function formatUpdatedAt(timestamp) {
  if (!timestamp) return '';
  return `Last updated: ${new Date(timestamp).toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })}`;
}

function isExpired(resetsAt) {
  const resetTime = Date.parse(resetsAt || '');
  return !Number.isFinite(resetTime) || resetTime <= Date.now();
}

function renderLimit(prefix, limit, resetText) {
  const pct = document.getElementById(`${prefix}-pct`);
  const bar = document.getElementById(`${prefix}-bar`);
  const reset = document.getElementById(`${prefix}-reset`);

  if (!limit || isExpired(limit.resets_at)) {
    pct.textContent = '!';
    pct.style.color = '#666';
    bar.style.width = '100%';
    bar.style.backgroundColor = '#3a3a3f';
    reset.textContent = limit ? 'limit window expired' : 'no cached limit';
    return;
  }

  const percentage = Math.round(limit.utilization ?? 0);
  pct.textContent = percentage + '%';
  pct.style.color = '#ccc';
  bar.style.width = Math.min(percentage, 100) + '%';
  bar.style.backgroundColor = barColor(percentage);
  reset.textContent = resetText;
}

function render(usage) {
  document.getElementById('error').style.display = 'none';

  const s = usage.five_hour;
  const w = usage.seven_day;

  renderLimit('s', s, timeUntil(s?.resets_at));
  renderLimit('w', w, weeklyReset(w?.resets_at));
}

function showError(msg) {
  const el = document.getElementById('error');
  el.style.display = 'block';
  el.textContent = (msg?.includes('401') || msg?.includes('403') || msg?.includes('logged'))
    ? 'Log in to claude.ai first'
    : (msg || 'Failed to load');
}

async function load() {
  const { usage, lastFetch } = await chrome.storage.local.get(['usage', 'lastFetch']);
  if (usage) render(usage);
  document.getElementById('error').textContent = usage
    ? `${formatUpdatedAt(lastFetch)}\nSend a message to Claude to check usage limits`
    : 'No cached usage yet\nSend a message to Claude to check usage limits';
  document.getElementById('error').style.display = 'block';
}

load();
