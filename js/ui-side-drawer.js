/* Side drawer (test) — opens from the top-right corner, RTL-aware.
   UI only: navigates with the existing router; no data or business logic.
   Remove the <script> tag in index.html to disable. */
(function () {
  'use strict';

  // Groups mirror the app's own sections. iconKey values match navIcon() in nav.js.
  var GROUPS = [
    { title: 'اصلی', items: [
      { label: 'داشبورد',          path: '/dashboard',  icon: 'home' },
      { label: 'مشتریان',          path: '/customers',  icon: 'users' },
      { label: 'فروش و پیگیری',    path: '/watches',    icon: 'checklist' },
      { label: 'ویزیت مشتریان',    path: '/visits',     icon: 'visit' },
      { label: 'فاکتورها',         path: '/invoices',   icon: 'invoice' },
      { label: 'پرداخت‌ها',        path: '/payments',   icon: 'banknotes' },
      { label: 'چک‌ها',            path: '/checks',     icon: 'cheque' }
    ]},
    { title: 'کالا و انبار', items: [
      { label: 'اجناس',            path: '/products',   icon: 'cube' },
      { label: 'انبار',            path: '/inventory',  icon: 'warehouse' },
      { label: 'تأمین‌کنندگان',    path: '/suppliers',  icon: 'truck' }
    ]},
    { title: 'ابزار', items: [
      { label: 'گزارش‌ها',         path: '/reports',    icon: 'chartBar' },
      { label: 'ارزیابی مغازه‌ها', path: '/prospects',  icon: 'buildingStorefront' },
      { label: 'مرکز بازی فروش',   path: '/game',       icon: 'trophy' }
    ]},
    { title: 'سیستم', items: [
      { label: 'تنظیمات و پشتیبان', path: '/settings',  icon: 'cog' }
    ]}
  ];

  var TRIGGER_ICON = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10"/></svg>';
  var CHEVRON = '<svg class="sd-item-chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>';

  var trigger, drawer, panel, overlay, search, list, lastFocus = null, isOpen = false;

  function iconFor(key, active) {
    try { return typeof navIcon === 'function' ? navIcon(key, active) : ''; }
    catch (e) { return ''; }
  }

  function currentPath() {
    return (location.hash || '').replace(/^#/, '').split('?')[0];
  }

  function render(filter) {
    var q = (filter || '').trim().toLowerCase();
    var here = currentPath();
    var html = '';
    GROUPS.forEach(function (g) {
      var items = g.items.filter(function (it) {
        return !q || it.label.toLowerCase().indexOf(q) !== -1;
      });
      if (!items.length) return;
      html += '<section class="sd-group"><h2 class="sd-group-title">' + g.title + '</h2><div class="sd-card">';
      items.forEach(function (it) {
        var active = here === it.path || here === '/' + it.path.replace(/^\//, '');
        html += '<a class="sd-item' + (active ? ' is-active' : '') + '" href="#' + it.path + '" data-path="' + it.path + '"' + (active ? ' aria-current="page"' : '') + '>' +
          '<span class="sd-item-ico" aria-hidden="true">' + iconFor(it.icon, active) + '</span>' +
          '<span class="sd-item-label">' + it.label + '</span>' + CHEVRON + '</a>';
      });
      html += '</div></section>';
    });
    list.innerHTML = html || '<p class="sd-empty">موردی پیدا نشد.</p>';
  }

  function go(path) {
    close();
    if (window.AppRouter && typeof AppRouter.navigate === 'function') AppRouter.navigate(path);
    else location.hash = path;
  }

  function open() {
    if (isOpen) return;
    isOpen = true;
    lastFocus = document.activeElement;
    drawer.hidden = false;
    requestAnimationFrame(function () {
      drawer.classList.add('is-open');
      trigger.setAttribute('aria-expanded', 'true');
      document.body.classList.add('side-drawer-open');
      search.focus({ preventScroll: true });
    });
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    drawer.classList.remove('is-open');
    trigger.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('side-drawer-open');
    setTimeout(function () { if (!isOpen) drawer.hidden = true; }, 280);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  function build() {
    trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'side-drawer-trigger';
    trigger.setAttribute('aria-label', 'منو');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', 'side-drawer');
    trigger.innerHTML = TRIGGER_ICON;
    trigger.addEventListener('click', open);

    drawer = document.createElement('div');
    drawer.id = 'side-drawer';
    drawer.className = 'side-drawer';
    drawer.hidden = true;
    drawer.innerHTML =
      '<div class="side-drawer-overlay" data-close></div>' +
      '<aside class="side-drawer-panel" role="dialog" aria-modal="true" aria-label="منوی برنامه">' +
        '<header class="sd-head">' +
          '<h1 class="sd-title">منو</h1>' +
          '<button type="button" class="sd-close" data-close aria-label="بستن">' +
            '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>' +
          '</button>' +
        '</header>' +
        '<div class="sd-search">' +
          '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
          '<input type="search" id="sd-search" placeholder="جستجو در بخش‌ها" autocomplete="off" aria-label="جستجو در بخش‌ها">' +
        '</div>' +
        '<nav class="sd-scroll" id="sd-list" aria-label="بخش‌های برنامه"></nav>' +
      '</aside>';

    document.body.appendChild(trigger);
    document.body.appendChild(drawer);

    panel = drawer.querySelector('.side-drawer-panel');
    overlay = drawer.querySelector('.side-drawer-overlay');
    search = drawer.querySelector('#sd-search');
    list = drawer.querySelector('#sd-list');

    drawer.querySelectorAll('[data-close]').forEach(function (el) {
      el.addEventListener('click', close);
    });
    search.addEventListener('input', function () { render(search.value); });
    list.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a.sd-item');
      if (!a) return;
      e.preventDefault();
      go(a.getAttribute('data-path'));
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen) close();
    });
    window.addEventListener('hashchange', function () { if (isOpen) render(search.value); });

    render('');
  }

  function init() {
    if (document.getElementById('side-drawer')) return;
    build();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.SideDrawer = { open: open, close: close };
})();
