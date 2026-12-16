(function () {
  'use strict';

  var STORAGE_KEY = 'minimal_home_fmtv_v2';

  var DEFAULT_ALLOW = {
    'org.tizen.netflix-app': true,
    'org.tizen.primevideo': true,
    '9Ur5IzDKqV.TizenYouTube': true,
    'fiZNCxMH9Y.Hotstar': true,
    'KCKrPXpbAS.JioCinema': true,
    'EUKHUxrGQA.SonyLIV': true,
    'wKDM33Rods.ZEE5': true,
    'cksstv4hb0.dplusin': true,
    'com.samsung.tv.aria-video': true,
    'rJeHak5zRg.Spotify': true,
    'org.tizen.apple.apple-music': true,
    'org.tizen.browser': true
  };

  var DEFAULT_SHELF = [
    'org.tizen.netflix-app',
    'org.tizen.primevideo',
    '9Ur5IzDKqV.TizenYouTube',
    'fiZNCxMH9Y.Hotstar',
    'rJeHak5zRg.Spotify',
    'org.tizen.browser'
  ];

  var SYSTEM_NOISE = /^(com\.samsung\.tv\.(sdk|cs|devicemanager|cloud|system|promotion|smarttvshop|gallery)|org\.tizen\.(setting|menu|homescreen|widget|netflix-service)|.*emanual|.*YogiFi|.*Glance|.*PromotionApp|.*SmartTVShop|.*GoogleAssistant|.*AmazonAlexa|.*FreeMyTV|mH0m3L4unC\.MinimalHome)/i;

  var BRANDS = {
    'org.tizen.netflix-app': { bg: '#141414', icon: 'icons/netflix.svg', kicker: 'Streaming', sub: 'Movies, series, and originals ready to stream.' },
    'org.tizen.primevideo': { bg: '#0F171E', icon: 'icons/prime.png', kicker: 'Streaming', sub: 'Prime originals, live sports, and rentals.' },
    '9Ur5IzDKqV.TizenYouTube': { bg: '#FFFFFF', icon: 'icons/youtube.png', darkText: true, kicker: 'Video', sub: 'Channels, music, and subscriptions on your TV.' },
    'fiZNCxMH9Y.Hotstar': { bg: '#0D224F', svg: '<svg class="brand-svg" viewBox="0 0 140 80"><polygon points="70,8 76,24 93,24 80,34 85,50 70,40 55,50 60,34 47,24 64,24" fill="#FBBF24"/><text x="70" y="70" text-anchor="middle" fill="#FFF" font-size="18" font-weight="700" font-family="sans-serif">JioHotstar</text></svg>', kicker: 'Streaming', sub: 'Live cricket, shows, and movies.' },
    'KCKrPXpbAS.JioCinema': { bg: '#4E0B38', svg: '<svg class="brand-svg" viewBox="0 0 140 80"><circle cx="70" cy="30" r="17" fill="rgba(255,255,255,0.16)" stroke="#F472B6" stroke-width="2.5"/><polygon points="65,22 65,38 79,30" fill="#FFF"/><text x="70" y="68" text-anchor="middle" fill="#FFF" font-size="17" font-weight="700" font-family="sans-serif">JioCinema</text></svg>', kicker: 'Streaming', sub: 'Movies, series, and live entertainment.' },
    'EUKHUxrGQA.SonyLIV': { bg: '#1D1733', svg: '<svg class="brand-svg" viewBox="0 0 140 80"><text x="70" y="48" text-anchor="middle" fill="#FFF" font-size="25" font-weight="800" font-family="sans-serif">Sony<tspan fill="#FBBF24">LIV</tspan></text></svg>', kicker: 'Streaming', sub: 'Live sports, shows, and originals.' },
    'wKDM33Rods.ZEE5': { bg: '#22103E', svg: '<svg class="brand-svg" viewBox="0 0 140 80"><circle cx="70" cy="40" r="24" fill="none" stroke="#C084FC" stroke-width="3.5"/><text x="70" y="49" text-anchor="middle" fill="#FFF" font-size="24" font-weight="800" font-family="sans-serif">Z5</text></svg>', kicker: 'Streaming', sub: 'Movies, originals, and regional TV.' },
    'cksstv4hb0.dplusin': { bg: '#0D253A', svg: '<svg class="brand-svg" viewBox="0 0 140 80"><text x="70" y="47" text-anchor="middle" fill="#FFF" font-size="20" font-weight="700" font-family="sans-serif">discovery<tspan fill="#38BDF8">+</tspan></text></svg>', kicker: 'Streaming', sub: 'Documentaries and real-life stories.' },
    'com.samsung.tv.aria-video': { bg: '#1C1C1E', icon: 'icons/appletv.svg', kicker: 'Streaming', sub: 'Apple Originals, films, and TV.' },
    'rJeHak5zRg.Spotify': { bg: '#1DB954', icon: 'icons/spotify.svg', kicker: 'Music', sub: 'Playlists, albums, and podcasts.' },
    'org.tizen.apple.apple-music': { bg: '#FA243C', svg: '<svg class="brand-svg" viewBox="0 0 140 80"><path d="M62 56V25l24-5v30" fill="none" stroke="#FFF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="57" cy="56" r="6" fill="#FFF"/><circle cx="81" cy="51" r="6" fill="#FFF"/></svg>', kicker: 'Music', sub: 'Lossless audio, playlists, and radio.' },
    'org.tizen.browser': { bg: '#1D4ED8', svg: '<svg class="brand-svg" viewBox="0 0 140 80"><circle cx="70" cy="40" r="22" fill="none" stroke="#FFF" stroke-width="3"/><ellipse cx="70" cy="40" rx="10" ry="22" fill="none" stroke="#FFF" stroke-width="2.5"/><line x1="48" y1="40" x2="92" y2="40" stroke="#FFF" stroke-width="2.5"/></svg>', kicker: 'Web Browser', sub: 'Browse the web and saved shortcuts.' }
  };

  var DEFAULT_PREFS = {
    title: 'Home',
    appearance: 'night',
    topMode: 'clock',
    showCaps: false,
    shelfIds: DEFAULT_SHELF.slice(),
    hiddenIds: {},
    immichUrl: '',
    sites: [
      { name: 'YouTube Web', url: 'https://www.youtube.com/' },
      { name: 'Google', url: 'https://www.google.com/' }
    ]
  };

  var prefs = loadPrefs();
  var apps = [];
  var tvInputs = [];

  /* Zone state: 'top', 'shelf', 'drawer', 'sheet-apps', 'sheet-settings', 'sheet-site', 'sheet-photo' */
  var zone = 'shelf';
  var topBtns = [];
  var shelfTiles = [];
  var drawerRows = [];
  var topIdx = 0;
  var shelfIdx = 0;
  var dRow = 0;
  var dCol = 0;
  var shelfScroll = 0;

  var activeSheet = '';
  var sheetItems = [];
  var sheetIdx = 0;
  var backArmed = false;
  var toastTimer = 0;

  /* Shelf geometry in 1920x1080 stage coordinates */
  var TILE_W = 224;
  var TILE_GAP = 28;
  var TILE_STEP = TILE_W + TILE_GAP;
  var MAX_VISIBLE_TILES = 7;

  function loadPrefs() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var p = JSON.parse(raw);
        return {
          title: typeof p.title === 'string' ? p.title : DEFAULT_PREFS.title,
          appearance: (p.appearance === 'day' || p.appearance === 'auto') ? p.appearance : 'night',
          topMode: p.topMode === 'spotlight' ? 'spotlight' : 'clock',
          showCaps: !!p.showCaps,
          shelfIds: Array.isArray(p.shelfIds) ? p.shelfIds : DEFAULT_SHELF.slice(),
          hiddenIds: p.hiddenIds || {},
          immichUrl: typeof p.immichUrl === 'string' ? p.immichUrl : '',
          sites: Array.isArray(p.sites) ? p.sites : DEFAULT_PREFS.sites.slice()
        };
      }
    } catch (e) {}
    return {
      title: DEFAULT_PREFS.title,
      appearance: DEFAULT_PREFS.appearance,
      topMode: DEFAULT_PREFS.topMode,
      showCaps: DEFAULT_PREFS.showCaps,
      shelfIds: DEFAULT_SHELF.slice(),
      hiddenIds: {},
      immichUrl: '',
      sites: DEFAULT_PREFS.sites.slice()
    };
  }

  function savePrefs() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs)); } catch (e) {}
  }

  function scaleStage() {
    var s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    var stage = document.getElementById('stage');
    stage.style.webkitTransform = 'scale(' + s + ')';
    stage.style.transform = 'scale(' + s + ')';
  }

  function showToast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg;
    t.className = 'show';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = ''; }, 2000);
  }

  function applyLook() {
    var night = prefs.appearance === 'night';
    if (prefs.appearance === 'auto') {
      var h = new Date().getHours();
      night = (h < 6 || h >= 18);
    }
    var cls = night ? 'night' : '';
    if (prefs.topMode === 'spotlight') cls += ' mode-spotlight';
    if (prefs.showCaps) cls += ' show-caps';
    if (zone === 'drawer') cls += ' drawer-open';
    document.body.className = cls.trim();
    document.documentElement.style.background = night ? '#0B0B0D' : '#EBEBEF';
    document.getElementById('title').textContent = prefs.title || 'Home';
    updateClock();
  }

  function updateClock() {
    var d = new Date();
    var h = d.getHours();
    var m = d.getMinutes();
    var hr12 = h % 12 || 12;
    var minStr = m < 10 ? '0' + m : '' + m;
    var timeStr = hr12 + ':' + minStr;
    var days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    document.getElementById('big-time').textContent = timeStr + (h >= 12 ? ' PM' : ' AM');
    document.getElementById('big-date').textContent = days[d.getDay()] + ', ' + d.getDate() + ' ' + months[d.getMonth()];
    document.getElementById('smallclock').textContent = timeStr + (h >= 12 ? ' PM' : ' AM');
  }

  function hashColor(id) {
    var palette = ['#2563EB', '#059669', '#D97706', '#DB2777', '#7C3AED', '#0891B2', '#334155'];
    var h = 0;
    for (var i = 0; i < id.length; i++) h = ((h << 5) - h) + id.charCodeAt(i);
    return palette[Math.abs(h) % palette.length];
  }

  function renderTileContent(el, app) {
    var brand = BRANDS[app.id];
    el.style.backgroundColor = brand ? brand.bg : hashColor(app.id);
    if (brand && brand.icon) {
      var img = document.createElement('img');
      img.src = brand.icon;
      el.appendChild(img);
    } else if (brand && brand.svg) {
      el.innerHTML += brand.svg;
    } else if (app.icon) {
      var img2 = document.createElement('img');
      img2.src = app.icon;
      img2.onerror = function () {
        this.style.display = 'none';
        var w = document.createElement('div');
        w.className = 'word';
        w.textContent = app.name;
        el.appendChild(w);
      };
      el.appendChild(img2);
    } else {
      var word = document.createElement('div');
      word.className = 'word';
      word.textContent = app.name;
      el.appendChild(word);
    }
  }

  function appsById() {
    var map = {};
    apps.forEach(function (a) { map[a.id] = a; });
    return map;
  }

  function renderTopButtons() {
    var box = document.getElementById('top-buttons');
    box.innerHTML = '';
    topBtns = [];

    var specs = [
      {
        tip: 'Photo Frame',
        svg: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 15l-5-5L5 20"/></svg>',
        fn: openPhotoSheet
      },
      {
        tip: 'Add Website',
        svg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
        fn: openSiteSheet
      },
      {
        tip: 'All Apps',
        svg: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
        fn: openAppsSheet
      },
      {
        tip: 'Home Settings',
        svg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
        fn: openSettingsSheet
      }
    ];

    specs.forEach(function (sp) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'round-btn';
      b.innerHTML = sp.svg + '<span class="tip">' + sp.tip + '</span>';
      b._spot = { kicker: 'Quick Action', title: sp.tip, sub: 'Press OK to open ' + sp.tip };
      b.addEventListener('click', sp.fn);
      box.appendChild(b);
      topBtns.push(b);
    });
  }

  function renderShelf() {
    var map = appsById();
    var container = document.getElementById('tiles');
    container.innerHTML = '';
    shelfTiles = [];

    var list = [];
    prefs.shelfIds.forEach(function (id) {
      if (map[id] && !prefs.hiddenIds[id]) list.push(map[id]);
    });
    if (list.length === 0) {
      apps.forEach(function (a) {
        if (DEFAULT_ALLOW[a.id] && !prefs.hiddenIds[a.id] && list.length < 7) list.push(a);
      });
    }

    var visCount = Math.min(list.length, MAX_VISIBLE_TILES);
    var platterW = Math.max(visCount, 1) * TILE_W + Math.max(visCount - 1, 0) * TILE_GAP + 76;
    var platterLeft = Math.round((1920 - platterW) / 2);
    var platter = document.getElementById('platter');
    platter.style.left = platterLeft + 'px';
    platter.style.width = platterW + 'px';

    var startX = platterLeft + 38;
    list.forEach(function (app, i) {
      var el = document.createElement('button');
      el.type = 'button';
      el.className = 'tile';
      el.style.width = TILE_W + 'px';
      el.style.left = (startX + i * TILE_STEP) + 'px';
      renderTileContent(el, app);

      var cap = document.createElement('div');
      cap.className = 'tile-cap';
      cap.textContent = app.name;
      if (BRANDS[app.id] && BRANDS[app.id].darkText) cap.style.color = '#1D1D1F';
      el.appendChild(cap);

      var brand = BRANDS[app.id] || {};
      el._spot = {
        kicker: brand.kicker || 'App',
        title: app.name,
        sub: brand.sub || ('Press OK to open ' + app.name)
      };
      el.addEventListener('click', function () { launchApp(app.id, app.name); });
      container.appendChild(el);
      shelfTiles.push(el);
    });

    shelfScroll = 0;
    container.style.webkitTransform = 'translate3d(0,0,0)';
    container.style.transform = 'translate3d(0,0,0)';
  }

  function renderDrawer() {
    drawerRows = [];

    /* Row 0: TV Inputs */
    var inputsRow = document.getElementById('inputs-row');
    inputsRow.innerHTML = '';
    var inputItems = [];
    var srcs = tvInputs.length ? tvInputs : [
      { id: 'HDMI:1', label: 'HDMI 1', connected: true },
      { id: 'HDMI:2', label: 'HDMI 2', connected: true },
      { id: 'HDMI:3', label: 'HDMI 3', connected: false }
    ];
    srcs.forEach(function (src) {
      var k = document.createElement('button');
      k.type = 'button';
      k.className = 'd-key' + (src.connected === false ? ' off' : '');
      k.innerHTML = '<div class="k-icon">📺</div><div class="k-lbl">' + src.label + '</div>';
      k.addEventListener('click', function () { switchInput(src); });
      inputsRow.appendChild(k);
      inputItems.push(k);
    });
    drawerRows.push(inputItems);

    /* Row 1: Web Shortcuts */
    var sitesRow = document.getElementById('sites-row');
    sitesRow.innerHTML = '';
    var siteItems = [];
    prefs.sites.forEach(function (site) {
      var k = document.createElement('button');
      k.type = 'button';
      k.className = 'd-key';
      k.innerHTML = '<div class="k-icon">🌐</div><div class="k-lbl">' + site.name + '</div>';
      k.addEventListener('click', function () { openSite(site.url); });
      sitesRow.appendChild(k);
      siteItems.push(k);
    });
    var addK = document.createElement('button');
    addK.type = 'button';
    addK.className = 'd-key';
    addK.innerHTML = '<div class="k-icon">+</div><div class="k-lbl">Add Website</div>';
    addK.addEventListener('click', openSiteSheet);
    sitesRow.appendChild(addK);
    siteItems.push(addK);
    drawerRows.push(siteItems);

    /* Row 2: Tools */
    var toolsRow = document.getElementById('tools-row');
    toolsRow.innerHTML = '';
    var toolSpecs = [
      { icon: '🖼️', lbl: 'Photo Frame', fn: openPhotoSheet },
      { icon: '▦', lbl: 'All Apps', fn: openAppsSheet },
      { icon: '⚙️', lbl: 'Home Settings', fn: openSettingsSheet }
    ];
    var toolItems = [];
    toolSpecs.forEach(function (ts) {
      var k = document.createElement('button');
      k.type = 'button';
      k.className = 'd-key';
      k.innerHTML = '<div class="k-icon">' + ts.icon + '</div><div class="k-lbl">' + ts.lbl + '</div>';
      k.addEventListener('click', ts.fn);
      toolsRow.appendChild(k);
      toolItems.push(k);
    });
    drawerRows.push(toolItems);
  }

  function clearFocus() {
    var all = document.querySelectorAll('.focus');
    for (var i = 0; i < all.length; i++) all[i].classList.remove('focus');
  }

  function updateSpotlight(el) {
    if (!el || !el._spot) return;
    document.getElementById('spot-kicker').textContent = el._spot.kicker;
    document.getElementById('spot-title').textContent = el._spot.title;
    document.getElementById('spot-sub').textContent = el._spot.sub;
  }

  function applyFocus() {
    clearFocus();
    if (activeSheet) {
      if (sheetItems[sheetIdx]) {
        var el = sheetItems[sheetIdx];
        el.classList.add('focus');
        el.focus();
        if (el.scrollIntoView) try { el.scrollIntoView({ block: 'nearest' }); } catch (e) {}
      }
      return;
    }

    if (zone === 'top') {
      if (topBtns[topIdx]) {
        topBtns[topIdx].classList.add('focus');
        updateSpotlight(topBtns[topIdx]);
      }
    } else if (zone === 'shelf') {
      if (shelfTiles[shelfIdx]) {
        shelfTiles[shelfIdx].classList.add('focus');
        updateSpotlight(shelfTiles[shelfIdx]);
        if (shelfIdx < shelfScroll) shelfScroll = shelfIdx;
        else if (shelfIdx >= shelfScroll + MAX_VISIBLE_TILES) shelfScroll = shelfIdx - MAX_VISIBLE_TILES + 1;
        var dx = -shelfScroll * TILE_STEP;
        var container = document.getElementById('tiles');
        container.style.webkitTransform = 'translate3d(' + dx + 'px,0,0)';
        container.style.transform = 'translate3d(' + dx + 'px,0,0)';
      }
    } else if (zone === 'drawer') {
      var row = drawerRows[dRow];
      if (row && row[dCol]) row[dCol].classList.add('focus');
    }
  }

  function openDrawer() {
    zone = 'drawer';
    dRow = 0;
    dCol = 0;
    applyLook();
    applyFocus();
  }

  function closeDrawer() {
    zone = 'shelf';
    applyLook();
    applyFocus();
  }

  /* ---------- TV Actions ---------- */

  function launchApp(appId, name) {
    if (typeof tizen !== 'undefined' && tizen.application) {
      try {
        tizen.application.launch(appId, function () {}, function (err) {
          showToast('Could not open ' + name + ': ' + err.message);
        });
      } catch (e) {
        showToast('Error launching ' + name);
      }
    } else {
      showToast('Preview: ' + name);
    }
  }

  function openSite(url) {
    var target = String(url || '').trim();
    if (!target) return;
    if (!/^[a-z]+:\/\//i.test(target)) target = 'https://' + target;
    if (typeof tizen !== 'undefined' && tizen.application) {
      try {
        var ctrl = new tizen.ApplicationControl('http://tizen.org/appcontrol/operation/view', target, null, null);
        tizen.application.launchAppControl(ctrl, 'org.tizen.browser', function () {}, function () {
          tizen.application.launch('org.tizen.browser');
        }, null);
      } catch (e) {
        showToast('Could not open browser');
      }
    } else {
      window.open(target, '_blank');
    }
  }

  function loadInputs() {
    if (typeof tizen === 'undefined' || !tizen.systeminfo || !tizen.systeminfo.getPropertyValue) return;
    try {
      tizen.systeminfo.getPropertyValue('VIDEOSOURCE', function (vs) {
        if (!vs || !vs.connected) return;
        var list = [];
        vs.connected.forEach(function (s) {
          if (s.type === 'HDMI' || s.type === 'TV') {
            list.push({ type: s.type, number: s.number, source: s, label: s.type === 'TV' ? 'Live TV' : ('HDMI ' + s.number), connected: true });
          }
        });
        if (list.length) { tvInputs = list; renderDrawer(); }
      }, function () {});
    } catch (e) {}
  }

  function switchInput(src) {
    if (typeof tizen !== 'undefined' && tizen.tvwindow && src.source) {
      try {
        tizen.tvwindow.setSource(src.source, function () {
          try { tizen.application.launch('org.tizen.tv-viewer'); } catch (e) {
            try { tizen.application.getCurrentApplication().hide(); } catch (e2) {}
          }
        }, function () { showToast('Could not switch to ' + src.label); });
        return;
      } catch (e) {}
    }
    showToast('Switch to ' + src.label);
  }

  function loadApps() {
    if (typeof tizen !== 'undefined' && tizen.application && tizen.application.getAppsInfo) {
      try {
        tizen.application.getAppsInfo(function (list) {
          var clean = [];
          list.forEach(function (a) {
            if (!a.id || SYSTEM_NOISE.test(a.id) || (a.show === false && !DEFAULT_ALLOW[a.id])) return;
            var icon = a.iconPath || '';
            if (icon && icon.indexOf('://') < 0) icon = 'file://' + icon;
            clean.push({ id: a.id, name: a.name || a.id, icon: icon });
          });
          clean.sort(function (a, b) {
            var aa = DEFAULT_ALLOW[a.id] ? 0 : 1;
            var bb = DEFAULT_ALLOW[b.id] ? 0 : 1;
            if (aa !== bb) return aa - bb;
            return a.name.localeCompare(b.name);
          });
          apps = clean;
          renderAll();
        }, fallbackApps);
        return;
      } catch (e) {}
    }
    fallbackApps();
  }

  function fallbackApps() {
    apps = [
      { id: 'org.tizen.netflix-app', name: 'Netflix' },
      { id: 'org.tizen.primevideo', name: 'Prime Video' },
      { id: '9Ur5IzDKqV.TizenYouTube', name: 'YouTube' },
      { id: 'fiZNCxMH9Y.Hotstar', name: 'JioHotstar' },
      { id: 'KCKrPXpbAS.JioCinema', name: 'JioCinema' },
      { id: 'EUKHUxrGQA.SonyLIV', name: 'SonyLIV' },
      { id: 'wKDM33Rods.ZEE5', name: 'Zee 5' },
      { id: 'rJeHak5zRg.Spotify', name: 'Spotify' },
      { id: 'org.tizen.browser', name: 'Internet' }
    ];
    renderAll();
  }

  function renderAll() {
    renderTopButtons();
    renderShelf();
    renderDrawer();
    applyLook();
    applyFocus();
  }

  /* ---------- Sheets (All Apps / Settings / Website / Photo) ---------- */

  function collectSheetItems(sheetId) {
    var nodes = document.querySelectorAll('#' + sheetId + ' .s-nav, #' + sheetId + ' .sheet-btn, #' + sheetId + ' .grid-tile');
    var out = [];
    for (var i = 0; i < nodes.length; i++) out.push(nodes[i]);
    return out;
  }

  function openAppsSheet() {
    var grid = document.getElementById('all-apps-grid');
    grid.innerHTML = '';
    apps.forEach(function (app) {
      if (prefs.hiddenIds[app.id]) return;
      var t = document.createElement('button');
      t.type = 'button';
      t.className = 'grid-tile';
      renderTileContent(t, app);
      t.addEventListener('click', function () { closeSheet(); launchApp(app.id, app.name); });
      grid.appendChild(t);
    });
    activeSheet = 'sheet-apps';
    document.getElementById('sheet-apps').className = 'layer sheet open';
    sheetItems = collectSheetItems('sheet-apps');
    sheetIdx = sheetItems.length > 1 ? 1 : 0;
    applyFocus();
  }

  function renderSettingsSheet() {
    document.getElementById('input-title').value = prefs.title;

    var tp = document.getElementById('theme-pills');
    tp.innerHTML = '';
    [
      { id: 'night', lbl: 'Dark Glass' },
      { id: 'day', lbl: 'Light Glass' },
      { id: 'auto', lbl: 'Auto (Sunset)' }
    ].forEach(function (opt) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 's-pill s-nav' + (prefs.appearance === opt.id ? ' active' : '');
      b.textContent = opt.lbl;
      b.addEventListener('click', function () {
        prefs.appearance = opt.id;
        savePrefs();
        applyLook();
        renderSettingsSheet();
        sheetItems = collectSheetItems('sheet-settings');
        sheetIdx = Math.max(0, sheetItems.indexOf(tp.querySelector('.active')));
        applyFocus();
      });
      tp.appendChild(b);
    });

    var topP = document.getElementById('top-pills');
    topP.innerHTML = '';
    [
      { lbl: 'Top: Big Clock', active: prefs.topMode === 'clock', fn: function () { prefs.topMode = 'clock'; } },
      { lbl: 'Top: App Spotlight', active: prefs.topMode === 'spotlight', fn: function () { prefs.topMode = 'spotlight'; } },
      { lbl: 'Tile Labels: Off', active: !prefs.showCaps, fn: function () { prefs.showCaps = false; } },
      { lbl: 'Tile Labels: On', active: prefs.showCaps, fn: function () { prefs.showCaps = true; } }
    ].forEach(function (opt, idx) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 's-pill s-nav' + (opt.active ? ' active' : '');
      b.textContent = opt.lbl;
      b.addEventListener('click', function () {
        opt.fn();
        savePrefs();
        applyLook();
        renderSettingsSheet();
        sheetItems = collectSheetItems('sheet-settings');
        sheetIdx = Math.max(0, sheetItems.indexOf(topP.children[idx]));
        applyFocus();
      });
      topP.appendChild(b);
    });

    var ed = document.getElementById('shelf-editor');
    ed.innerHTML = '';
    apps.forEach(function (app) {
      var onShelf = prefs.shelfIds.indexOf(app.id) !== -1;
      var hidden = !!prefs.hiddenIds[app.id];

      var row = document.createElement('div');
      row.className = 'ed-row';
      var left = document.createElement('div');
      left.innerHTML = '<div class="ed-name">' + app.name + '</div><div class="ed-sub">' + (hidden ? 'Hidden' : (onShelf ? 'Pinned on Glass Shelf' : 'In All Apps')) + '</div>';

      var btns = document.createElement('div');
      btns.className = 'ed-btns';

      if (onShelf) {
        var bL = document.createElement('button');
        bL.type = 'button'; bL.className = 'ed-btn s-nav'; bL.textContent = '◀';
        bL.addEventListener('click', function () { moveShelfId(app.id, -1); });
        var bR = document.createElement('button');
        bR.type = 'button'; bR.className = 'ed-btn s-nav'; bR.textContent = '▶';
        bR.addEventListener('click', function () { moveShelfId(app.id, 1); });
        btns.appendChild(bL);
        btns.appendChild(bR);
      }

      var bPin = document.createElement('button');
      bPin.type = 'button'; bPin.className = 'ed-btn s-nav';
      bPin.textContent = onShelf ? 'Unpin' : 'Pin to Shelf';
      bPin.addEventListener('click', function () {
        var i = prefs.shelfIds.indexOf(app.id);
        if (i !== -1) prefs.shelfIds.splice(i, 1);
        else { delete prefs.hiddenIds[app.id]; prefs.shelfIds.push(app.id); }
        savePrefs();
        renderShelf();
        refreshSettingsFocus(app.id);
      });

      var bVis = document.createElement('button');
      bVis.type = 'button'; bVis.className = 'ed-btn s-nav';
      bVis.textContent = hidden ? 'Show' : 'Hide';
      bVis.addEventListener('click', function () {
        if (prefs.hiddenIds[app.id]) delete prefs.hiddenIds[app.id];
        else {
          prefs.hiddenIds[app.id] = true;
          var i = prefs.shelfIds.indexOf(app.id);
          if (i !== -1) prefs.shelfIds.splice(i, 1);
        }
        savePrefs();
        renderShelf();
        refreshSettingsFocus(app.id);
      });

      btns.appendChild(bPin);
      btns.appendChild(bVis);
      row.appendChild(left);
      row.appendChild(btns);
      ed.appendChild(row);
    });

    if (prefs.sites.length > 0) {
      var sl = document.createElement('div');
      sl.className = 's-label';
      sl.style.marginTop = '18px';
      sl.textContent = 'Web Shortcuts (Remove)';
      ed.appendChild(sl);
      prefs.sites.forEach(function (site, sIdx) {
        var row = document.createElement('div');
        row.className = 'ed-row';
        row.innerHTML = '<div><div class="ed-name">' + site.name + '</div><div class="ed-sub">' + site.url + '</div></div>';
        var del = document.createElement('button');
        del.type = 'button'; del.className = 'ed-btn s-nav'; del.textContent = 'Remove';
        del.addEventListener('click', function () {
          prefs.sites.splice(sIdx, 1);
          savePrefs();
          renderDrawer();
          renderSettingsSheet();
          sheetItems = collectSheetItems('sheet-settings');
          sheetIdx = 0;
          applyFocus();
        });
        row.appendChild(del);
        ed.appendChild(row);
      });
    }
  }

  function moveShelfId(id, delta) {
    var i = prefs.shelfIds.indexOf(id);
    var n = i + delta;
    if (i < 0 || n < 0 || n >= prefs.shelfIds.length) return;
    var t = prefs.shelfIds[i];
    prefs.shelfIds[i] = prefs.shelfIds[n];
    prefs.shelfIds[n] = t;
    savePrefs();
    renderShelf();
    refreshSettingsFocus(id);
  }

  function refreshSettingsFocus() {
    renderSettingsSheet();
    sheetItems = collectSheetItems('sheet-settings');
    if (sheetIdx >= sheetItems.length) sheetIdx = 0;
    applyFocus();
  }

  function openSettingsSheet() {
    renderSettingsSheet();
    activeSheet = 'sheet-settings';
    document.getElementById('sheet-settings').className = 'layer sheet open';
    sheetItems = collectSheetItems('sheet-settings');
    sheetIdx = 0;
    applyFocus();
  }

  function openSiteSheet() {
    document.getElementById('site-name').value = '';
    document.getElementById('site-url').value = '';
    activeSheet = 'sheet-site';
    document.getElementById('sheet-site').className = 'layer sheet open';
    sheetItems = collectSheetItems('sheet-site');
    sheetIdx = 1;
    applyFocus();
  }

  function openPhotoSheet() {
    document.getElementById('immich-url').value = prefs.immichUrl || '';
    activeSheet = 'sheet-photo';
    document.getElementById('sheet-photo').className = 'layer sheet open';
    sheetItems = collectSheetItems('sheet-photo');
    sheetIdx = 1;
    applyFocus();
  }

  function closeSheet() {
    if (!activeSheet) return;
    if (activeSheet === 'sheet-settings') {
      prefs.title = document.getElementById('input-title').value.trim() || 'Home';
      savePrefs();
      applyLook();
    }
    document.getElementById(activeSheet).className = 'layer sheet';
    activeSheet = '';
    sheetItems = [];
    applyFocus();
  }

  /* ---------- Key Handling ---------- */

  document.addEventListener('keydown', function (e) {
    var k = e.keyCode;
    var isInput = document.activeElement && document.activeElement.tagName === 'INPUT';

    if (k === 10009 || k === 27 || (k === 8 && !isInput)) {
      e.preventDefault();
      if (activeSheet) { closeSheet(); return; }
      if (zone === 'drawer') { closeDrawer(); return; }
      if (backArmed) {
        if (typeof tizen !== 'undefined' && tizen.application) {
          try { tizen.application.getCurrentApplication().exit(); } catch (err) {}
        }
        return;
      }
      backArmed = true;
      showToast('Press Back again to exit');
      setTimeout(function () { backArmed = false; }, 2200);
      return;
    }

    if (activeSheet) {
      if (k === 37 || k === 38) {
        if (isInput && k === 37) return;
        e.preventDefault();
        sheetIdx = Math.max(0, sheetIdx - 1);
        applyFocus();
      } else if (k === 39 || k === 40) {
        if (isInput && k === 39) return;
        e.preventDefault();
        sheetIdx = Math.min(sheetItems.length - 1, sheetIdx + 1);
        applyFocus();
      } else if (k === 13 && !isInput && sheetItems[sheetIdx]) {
        e.preventDefault();
        sheetItems[sheetIdx].click();
      }
      return;
    }

    if (zone === 'top') {
      if (k === 37 && topIdx > 0) { e.preventDefault(); topIdx--; applyFocus(); }
      else if (k === 39 && topIdx < topBtns.length - 1) { e.preventDefault(); topIdx++; applyFocus(); }
      else if (k === 40) { e.preventDefault(); zone = 'shelf'; applyFocus(); }
      else if (k === 13 && topBtns[topIdx]) { e.preventDefault(); topBtns[topIdx].click(); }
      return;
    }

    if (zone === 'shelf') {
      if (k === 37 && shelfIdx > 0) { e.preventDefault(); shelfIdx--; applyFocus(); }
      else if (k === 39 && shelfIdx < shelfTiles.length - 1) { e.preventDefault(); shelfIdx++; applyFocus(); }
      else if (k === 38) { e.preventDefault(); zone = 'top'; topIdx = Math.min(topIdx, topBtns.length - 1); applyFocus(); }
      else if (k === 40) { e.preventDefault(); openDrawer(); }
      else if (k === 13 && shelfTiles[shelfIdx]) { e.preventDefault(); shelfTiles[shelfIdx].click(); }
      return;
    }

    if (zone === 'drawer') {
      var row = drawerRows[dRow] || [];
      if (k === 37 && dCol > 0) { e.preventDefault(); dCol--; applyFocus(); }
      else if (k === 39 && dCol < row.length - 1) { e.preventDefault(); dCol++; applyFocus(); }
      else if (k === 38) {
        e.preventDefault();
        if (dRow === 0) closeDrawer();
        else { dRow--; dCol = Math.min(dCol, drawerRows[dRow].length - 1); applyFocus(); }
      } else if (k === 40 && dRow < drawerRows.length - 1) {
        e.preventDefault();
        dRow++;
        dCol = Math.min(dCol, drawerRows[dRow].length - 1);
        applyFocus();
      } else if (k === 13 && row[dCol]) {
        e.preventDefault();
        row[dCol].click();
      }
    }
  });

  document.getElementById('close-apps').addEventListener('click', closeSheet);
  document.getElementById('close-settings').addEventListener('click', closeSheet);
  document.getElementById('close-site').addEventListener('click', closeSheet);
  document.getElementById('close-photo').addEventListener('click', closeSheet);

  document.getElementById('save-site').addEventListener('click', function () {
    var n = document.getElementById('site-name').value.trim();
    var u = document.getElementById('site-url').value.trim();
    if (!u) { showToast('Enter a URL'); return; }
    if (!/^[a-z]+:\/\//i.test(u)) u = 'https://' + u;
    if (!n) try { n = new URL(u).hostname.replace(/^www\./, ''); } catch (e) { n = u; }
    prefs.sites.push({ name: n, url: u });
    savePrefs();
    renderDrawer();
    closeSheet();
    showToast('Added ' + n);
  });

  document.getElementById('save-immich').addEventListener('click', function () {
    prefs.immichUrl = document.getElementById('immich-url').value.trim();
    savePrefs();
    closeSheet();
    showToast('Immich URL saved');
  });

  document.getElementById('btn-reset').addEventListener('click', function () {
    prefs = {
      title: DEFAULT_PREFS.title,
      appearance: DEFAULT_PREFS.appearance,
      topMode: DEFAULT_PREFS.topMode,
      showCaps: DEFAULT_PREFS.showCaps,
      shelfIds: DEFAULT_SHELF.slice(),
      hiddenIds: {},
      immichUrl: '',
      sites: DEFAULT_PREFS.sites.slice()
    };
    savePrefs();
    renderAll();
    renderSettingsSheet();
    sheetItems = collectSheetItems('sheet-settings');
    sheetIdx = 0;
    applyFocus();
    showToast('Settings reset');
  });

  scaleStage();
  window.addEventListener('resize', scaleStage);
  applyLook();
  setInterval(updateClock, 15000);
  loadInputs();
  loadApps();
})();
