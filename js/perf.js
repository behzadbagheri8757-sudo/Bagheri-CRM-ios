/* BAGHERI Performance Diagnostics — opt-in only (? #debug or localStorage.debug=1) */
(function (global) {
  'use strict';

  var enabled = false;
  try { enabled = global.location.hash === '#debug' || global.localStorage.getItem('debug') === '1'; }
  catch (_e) { enabled = global.location.hash === '#debug'; }

  // Keep the SPA router on its normal dashboard route when #debug is used.
  if (global.location.hash === '#debug') {
    try {
      global.history.replaceState(global.history.state || {}, '', global.location.pathname + global.location.search + '#/dashboard');
    } catch (_e) {}
  }

  var marks = [];
  var panel = null;
  var reportNode = null;
  var statusNode = null;

  function perfMark(name) {
    if (!enabled) return;
    try {
      marks.push({ name: String(name || 'unnamed'), time: global.performance.now() });
      if (marks.length > 300) marks.shift();
      if (reportNode) reportNode.textContent = perfReport();
    } catch (_e) {}
  }

  function resourceName(entry) {
    try {
      var url = new URL(entry.name, global.location.href);
      var path = url.pathname || entry.name;
      return path + (url.search || '');
    } catch (_e) { return String(entry.name || 'unknown'); }
  }

  function perfResources() {
    if (!enabled || !global.performance || !global.performance.getEntriesByType) return 'Resource timing unavailable.';
    var entries = global.performance.getEntriesByType('resource') || [];
    var slowest = entries.slice().sort(function (a, b) {
      return (Number(b.duration) || 0) - (Number(a.duration) || 0);
    }).slice(0, 10);
    var lines = ['Resources: ' + entries.length + ' total', 'Slowest ' + slowest.length + ':', 'Cache flag: transferSize === 0 (browser timing heuristic).'];
    slowest.forEach(function (entry, index) {
      var fromCache = Number(entry.transferSize) === 0;
      lines.push((index + 1) + '. ' + resourceName(entry) + ' | ' + (Number(entry.duration) || 0).toFixed(1) + ' ms | ' + (fromCache ? 'cache/zero-transfer' : 'network-transfer'));
    });
    return lines.join('\n');
  }

  function perfReport() {
    if (!enabled) return 'Performance diagnostics are disabled.';
    var lines = ['BAGHERI CRM — Performance Report', 'Captured: ' + new Date().toISOString(), '', 'Timeline:'];
    if (!marks.length) lines.push('No marks recorded.');
    marks.forEach(function (mark, index) {
      var delta = index ? mark.time - marks[index - 1].time : 0;
      lines.push((index + 1) + '. ' + mark.name + ' | +' + mark.time.toFixed(1) + ' ms | Δ ' + (index ? delta.toFixed(1) + ' ms' : '—'));
    });
    lines.push('', perfResources());
    return lines.join('\n');
  }

  function setStatus(message) {
    if (statusNode) statusNode.textContent = message || '';
  }

  function legacyCopy(text) {
    var field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (_e) {}
    field.remove();
    return ok;
  }

  async function shareReport() {
    var report = perfReport();
    if (typeof global.navigator.share === 'function') {
      try {
        await global.navigator.share({ title: 'BAGHERI Performance Report', text: report });
        setStatus('Report shared.');
        return;
      } catch (error) {
        if (error && error.name === 'AbortError') return;
      }
    }
    try {
      if (global.navigator.clipboard && typeof global.navigator.clipboard.writeText === 'function') {
        await global.navigator.clipboard.writeText(report);
        setStatus('Report copied.');
        return;
      }
    } catch (_e) {}
    setStatus(legacyCopy(report) ? 'Report copied.' : 'Unable to copy report.');
  }

  function installPanel() {
    if (!enabled || panel || !document.body) return;
    var style = document.createElement('style');
    style.textContent = [
      '#bagheri-perf-panel{position:fixed;z-index:2147483000;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));max-height:42vh;display:flex;flex-direction:column;gap:8px;padding:12px;border:1px solid rgba(130,145,165,.35);border-radius:16px;background:rgba(20,23,29,.96);color:#f5f7fa;box-shadow:0 8px 32px rgba(0,0,0,.28);font:12px/1.5 -apple-system,BlinkMacSystemFont,sans-serif;direction:ltr;text-align:left;backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px)}',
      '#bagheri-perf-panel header{display:flex;align-items:center;justify-content:space-between;font-weight:700}',
      '#bagheri-perf-panel pre{margin:0;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;min-height:48px;max-height:27vh;font:11px/1.45 ui-monospace,SFMono-Regular,Menlo,monospace}',
      '#bagheri-perf-panel .perf-actions{display:flex;gap:8px;align-items:center}',
      '#bagheri-perf-panel button{border:0;border-radius:10px;padding:8px 12px;background:#2478d4;color:white;font:600 12px -apple-system,BlinkMacSystemFont,sans-serif}',
      '#bagheri-perf-panel button.secondary{background:rgba(255,255,255,.14)}',
      '#bagheri-perf-status{opacity:.8;flex:1;min-width:0}'
    ].join('\n');
    document.head.appendChild(style);

    panel = document.createElement('section');
    panel.id = 'bagheri-perf-panel';
    panel.setAttribute('aria-label', 'Performance diagnostics');
    panel.innerHTML = '<header><span>BAGHERI · PERF</span><button type="button" class="secondary" data-perf-refresh>Refresh</button></header><pre></pre><div class="perf-actions"><button type="button" data-perf-share>Share report</button><span id="bagheri-perf-status" role="status"></span></div>';
    document.body.appendChild(panel);
    reportNode = panel.querySelector('pre');
    statusNode = panel.querySelector('#bagheri-perf-status');
    panel.querySelector('[data-perf-refresh]').addEventListener('click', function () { reportNode.textContent = perfReport(); setStatus(''); });
    panel.querySelector('[data-perf-share]').addEventListener('click', shareReport);
    reportNode.textContent = perfReport();
  }

  global.perfEnabled = enabled;
  global.perfMark = perfMark;
  global.perfResources = perfResources;
  global.perfReport = perfReport;
  perfMark('app:perf-script-start');

  if (enabled) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { perfMark('document:dom-content-loaded'); installPanel(); }, { once: true });
    } else {
      perfMark('document:dom-content-loaded');
      installPanel();
    }
  }
})(window);
