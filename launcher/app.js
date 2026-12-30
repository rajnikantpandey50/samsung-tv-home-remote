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
    'org.tizen.browser': true,
    'AprZAARz4r.Jellyfin': true,
    'tVMon1t0R1.TVMonitor': true
  };

  var DEFAULT_SHELF = [
    'org.tizen.netflix-app',
    'org.tizen.primevideo',
    '9Ur5IzDKqV.TizenYouTube',
    'fiZNCxMH9Y.Hotstar',
    'AprZAARz4r.Jellyfin',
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
    'org.tizen.browser': { bg: '#1D4ED8', svg: '<svg class="brand-svg" viewBox="0 0 140 80"><circle cx="70" cy="40" r="22" fill="none" stroke="#FFF" stroke-width="3"/><ellipse cx="70" cy="40" rx="10" ry="22" fill="none" stroke="#FFF" stroke-width="2.5"/><line x1="48" y1="40" x2="92" y2="40" stroke="#FFF" stroke-width="2.5"/></svg>', kicker: 'Web Browser', sub: 'Browse the web and saved shortcuts.' },
    'AprZAARz4r.Jellyfin': { bg: '#1F2D6B', icon: 'icons/jellyfin.svg', kicker: 'Media Server', sub: 'Movies, shows, and media from your Jellyfin server.' },
    'tVMon1t0R1.TVMonitor': { bg: '#0F293A', svg: '<svg class="brand-svg" viewBox="0 0 140 80"><rect x="34" y="14" width="72" height="44" rx="8" fill="none" stroke="#38BDF8" stroke-width="3"/><polyline points="42,44 56,36 66,42 78,24 90,34 98,28" fill="none" stroke="#34D399" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><text x="70" y="72" text-anchor="middle" fill="#E2E8F0" font-size="14" font-weight="700" font-family="sans-serif">TV Monitor</text></svg>', kicker: 'Diagnostics', sub: 'Live CPU, RAM, storage, network, and power status.' }
  };

  var DEFAULT_PREFS = {
    title: 'Home',
    appearance: 'night',
    topMode: 'clock',
    showCaps: false,
    shelfIds: DEFAULT_SHELF.slice(),
    hiddenIds: {},
    immichUrl: '',
    immichKey: '',
    immichAlbumIds: [],
    immichAlbums: [],
    immichInterval: 30,
    immichShuffle: true,
    immichFit: 'contain',
    immichOverlay: true,
    immichHomeFrame: true,
    immichIdle: 0,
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
        var loadedShelf = Array.isArray(p.shelfIds) ? p.shelfIds : DEFAULT_SHELF.slice();
        var loadedHidden = p.hiddenIds || {};
        var migrated = false;
        if (!p.addedJellyfin) {
          if (loadedShelf.indexOf('AprZAARz4r.Jellyfin') === -1) loadedShelf.push('AprZAARz4r.Jellyfin');
          delete loadedHidden['AprZAARz4r.Jellyfin'];
          migrated = true;
        }
        var out = {
          title: typeof p.title === 'string' ? p.title : DEFAULT_PREFS.title,
          appearance: (p.appearance === 'day' || p.appearance === 'auto') ? p.appearance : 'night',
          topMode: p.topMode === 'spotlight' ? 'spotlight' : 'clock',
          showCaps: !!p.showCaps,
          shelfIds: loadedShelf,
          hiddenIds: loadedHidden,
          immichUrl: typeof p.immichUrl === 'string' ? p.immichUrl : '',
          immichKey: typeof p.immichKey === 'string' ? p.immichKey : '',
          immichAlbumIds: Array.isArray(p.immichAlbumIds) ? p.immichAlbumIds : [],
          immichAlbums: Array.isArray(p.immichAlbums) ? p.immichAlbums : [],
          immichInterval: (typeof p.immichInterval === 'number' && p.immichInterval >= 5) ? p.immichInterval : 30,
          immichShuffle: p.immichShuffle !== false,
          immichFit: p.immichFit === 'cover' ? 'cover' : 'contain',
          immichOverlay: p.immichOverlay !== false,
          immichHomeFrame: p.immichHomeFrame !== false,
          immichIdle: typeof p.immichIdle === 'number' ? p.immichIdle : 0,
          addedJellyfin: true,
          sites: Array.isArray(p.sites) ? p.sites : DEFAULT_PREFS.sites.slice()
        };
        if (migrated) {
          try { localStorage.setItem(STORAGE_KEY, JSON.stringify(out)); } catch (e2) {}
        }
        return out;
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
      immichKey: '',
      immichAlbumIds: [],
      immichAlbums: [],
      immichInterval: 30,
      immichShuffle: true,
      immichFit: 'contain',
      immichOverlay: true,
      immichHomeFrame: true,
      immichIdle: 0,
      addedJellyfin: true,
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
    if (hfActive) cls += ' has-photo-bg';
    document.body.className = cls.trim();
    document.documentElement.style.background = night ? '#0B0B0D' : '#EBEBEF';
    var titleEl = document.getElementById('title');
    if (titleEl) titleEl.textContent = prefs.title || 'Home';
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
    var timeText = timeStr + (h >= 12 ? ' PM' : ' AM');
    var dateText = days[d.getDay()] + ', ' + d.getDate() + ' ' + months[d.getMonth()];
    document.getElementById('big-time').textContent = timeText;
    document.getElementById('big-date').textContent = dateText;
    document.getElementById('smallclock').textContent = timeText;
    document.getElementById('pf-clock').textContent = timeText;
    document.getElementById('pf-date').textContent = dateText;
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
        fn: launchOrConfigurePhotoFrame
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
      { icon: '🖼️', lbl: 'Photo Frame', fn: launchOrConfigurePhotoFrame },
      { icon: '🎨', lbl: 'Photo Settings', fn: openPhotoSheet },
      { icon: '📊', lbl: 'TV Monitor', fn: function () { launchApp('tVMon1t0R1.TVMonitor', 'TV Monitor'); } },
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
      if (document.activeElement && document.activeElement.tagName === 'INPUT') {
        try { document.activeElement.blur(); } catch (e) {}
      }
      if (sheetItems[sheetIdx]) {
        var el = sheetItems[sheetIdx];
        el.classList.add('focus');
        if (el.tagName !== 'INPUT') {
          try { el.focus(); } catch (e2) {}
        }
        if (el.scrollIntoView) try { el.scrollIntoView({ block: 'nearest' }); } catch (e3) {}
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

  /* ---------- Native Immich Photo Frame & Screensaver ---------- */

  var pfActive = false;
  var pfPaused = false;
  var pfFocusSettings = false;
  var pfLoading = false;
  var pfLoadTimer = 0;
  var pfGen = 0;
  var pfPhotos = [];
  var pfIndex = 0;
  var pfTimer = 0;
  var pfHintTimer = 0;
  var pfIdleTimer = 0;
  var pfSlot = 'a';
  var pfUrls = { a: '', b: '' };
  var pfActiveXhr = null;

  /* Embedded Home Screen Photo Frame state */
  var hfActive = false;
  var hfGen = 0;
  var hfPhotos = [];
  var hfIndex = 0;
  var hfTimer = 0;
  var hfSlot = 'a';
  var hfUrls = { a: '', b: '' };
  var hfXhr = null;

  function cleanImmichBase(url) {
    var u = String(url || '').trim().replace(/\/+$/, '');
    if (u && !/^https?:\/\//i.test(u)) u = 'http://' + u;
    return u;
  }

  function immichRequest(method, path, bodyObj, apiKey, onOk, onErr, timeoutMs) {
    var base = cleanImmichBase(prefs.immichUrl);
    if (!base) { onErr('Enter your Immich Server URL first'); return; }
    var settled = false;
    function fail(msg) {
      if (settled) return;
      settled = true;
      onErr(msg);
    }
    var xhr = new XMLHttpRequest();
    xhr.open(method, base + path, true);
    xhr.timeout = timeoutMs || 20000;
    xhr.setRequestHeader('x-api-key', apiKey);
    xhr.setRequestHeader('Accept', 'application/json');
    if (bodyObj !== null) xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4 || settled) return;
      if (xhr.status >= 200 && xhr.status < 300) {
        settled = true;
        try {
          var parsed = JSON.parse(xhr.responseText);
          onOk(parsed);
        } catch (e) {
          onErr('Immich JSON error: ' + (e && e.message ? e.message : 'parse failed'));
        }
      } else if (xhr.status === 401 || xhr.status === 403) {
        fail('Invalid Immich API key (' + xhr.status + ')');
      } else if (xhr.status === 0) {
        fail('Cannot reach Immich server (check URL & Wi-Fi)');
      } else {
        fail('Immich error HTTP ' + xhr.status);
      }
    };
    xhr.onerror = function () { fail('Network error reaching Immich'); };
    xhr.ontimeout = function () { fail('Timed out connecting to Immich'); };
    try { xhr.send(bodyObj !== null ? JSON.stringify(bodyObj) : null); }
    catch (e) { fail('Failed to contact Immich server'); }
  }

  function immichJson(path, apiKey, onOk, onErr) {
    immichRequest('GET', path, null, apiKey, onOk, onErr, 20000);
  }

  function immichPostJson(path, bodyObj, apiKey, onOk, onErr) {
    immichRequest('POST', path, bodyObj, apiKey, onOk, onErr, 15000);
  }

  function immichBlob(path, apiKey, onOk, onErr, slotRef) {
    var base = cleanImmichBase(prefs.immichUrl);
    if (!slotRef) {
      if (pfActiveXhr) { try { pfActiveXhr.abort(); } catch (e) {} }
    } else if (hfXhr) {
      try { hfXhr.abort(); } catch (e) {}
    }
    var settled = false;
    var xhr = new XMLHttpRequest();
    function clearRef() {
      if (!slotRef && pfActiveXhr === xhr) pfActiveXhr = null;
      if (slotRef && hfXhr === xhr) hfXhr = null;
    }
    function fail(msg) {
      if (settled) return;
      settled = true;
      clearRef();
      onErr(msg);
    }
    if (!slotRef) pfActiveXhr = xhr;
    else hfXhr = xhr;
    xhr.open('GET', base + path, true);
    xhr.timeout = 18000;
    xhr.responseType = 'blob';
    xhr.setRequestHeader('x-api-key', apiKey);
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4 || settled) return;
      if (xhr.status >= 200 && xhr.status < 300 && xhr.response) {
        settled = true;
        clearRef();
        var ct = '';
        try { ct = xhr.getResponseHeader('Content-Type') || ''; } catch (e) {}
        onOk(xhr.response, ct);
      } else {
        fail('Failed to load photo (' + xhr.status + ')');
      }
    };
    xhr.onerror = function () { fail('Photo download error'); };
    xhr.ontimeout = function () { fail('Photo download timeout'); };
    try { xhr.send(); } catch (e) { fail('Photo request failed'); }
  }

  function setImmichStatus(msg) {
    var el = document.getElementById('immich-status');
    if (el) el.textContent = msg;
  }

  function renderPhotoSheetControls() {
    document.getElementById('immich-url').value = prefs.immichUrl || '';
    document.getElementById('immich-key').value = prefs.immichKey || '';
    var chooseBtn = document.getElementById('open-immich-albums');
    if (chooseBtn) {
      chooseBtn.textContent = 'Choose Albums (' + prefs.immichAlbumIds.length + ')';
    }

    var ip = document.getElementById('immich-interval-pills');
    ip.innerHTML = '';
    [
      { s: 10, lbl: '10s' },
      { s: 15, lbl: '15s' },
      { s: 30, lbl: '30s' },
      { s: 60, lbl: '1m' },
      { s: 300, lbl: '5m' }
    ].forEach(function (opt, idx) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 's-pill s-nav' + (prefs.immichInterval === opt.s ? ' active' : '');
      b.textContent = opt.lbl;
      b.addEventListener('click', function () {
        prefs.immichInterval = opt.s;
        savePrefs();
        renderPhotoSheetControls();
        sheetItems = collectSheetItems('sheet-photo');
        sheetIdx = Math.max(0, sheetItems.indexOf(ip.children[idx]));
        applyFocus();
      });
      ip.appendChild(b);
    });

    var idleRow = document.getElementById('immich-idle-pills');
    if (idleRow) {
      idleRow.innerHTML = '';
      [
        { s: 0, lbl: 'Off' },
        { s: 15, lbl: '15s' },
        { s: 30, lbl: '30s' },
        { s: 60, lbl: '1m' },
        { s: 120, lbl: '2m' },
        { s: 300, lbl: '5m' },
        { s: 600, lbl: '10m' },
        { s: 900, lbl: '15m' }
      ].forEach(function (opt, idx) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 's-pill s-nav' + (prefs.immichIdle === opt.s ? ' active' : '');
        b.textContent = opt.lbl;
        b.addEventListener('click', function () {
          prefs.immichIdle = opt.s;
          savePrefs();
          resetIdleTimer();
          renderPhotoSheetControls();
          sheetItems = collectSheetItems('sheet-photo');
          sheetIdx = Math.max(0, sheetItems.indexOf(idleRow.children[idx]));
          applyFocus();
          showToast(opt.s ? ('Auto-start after ' + opt.lbl + ' idle') : 'Idle auto-start turned off');
        });
        idleRow.appendChild(b);
      });
    }

    var op = document.getElementById('immich-options-pills');
    op.innerHTML = '';
    var opts = [
      { lbl: 'Home Frame: On', active: prefs.immichHomeFrame, fn: function () { prefs.immichHomeFrame = true; } },
      { lbl: 'Home Frame: Off', active: !prefs.immichHomeFrame, fn: function () { prefs.immichHomeFrame = false; } },
      { lbl: 'Order: Shuffle', active: prefs.immichShuffle, fn: function () { prefs.immichShuffle = true; } },
      { lbl: 'Order: In Order', active: !prefs.immichShuffle, fn: function () { prefs.immichShuffle = false; } },
      { lbl: 'Fit: Full Photo', active: prefs.immichFit === 'contain', fn: function () { prefs.immichFit = 'contain'; } },
      { lbl: 'Fit: Fill Screen', active: prefs.immichFit === 'cover', fn: function () { prefs.immichFit = 'cover'; } },
      { lbl: 'Clock/Info: On', active: prefs.immichOverlay, fn: function () { prefs.immichOverlay = true; } },
      { lbl: 'Clock/Info: Off', active: !prefs.immichOverlay, fn: function () { prefs.immichOverlay = false; } }
    ];
    opts.forEach(function (opt, idx) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 's-pill s-nav' + (opt.active ? ' active' : '');
      b.textContent = opt.lbl;
      b.addEventListener('click', function () {
        opt.fn();
        savePrefs();
        resetIdleTimer();
        renderPhotoSheetControls();
        sheetItems = collectSheetItems('sheet-photo');
        sheetIdx = Math.max(0, sheetItems.indexOf(op.children[idx]));
        applyFocus();
      });
      op.appendChild(b);
    });

    renderImmichAlbumsList();
  }

  function renderImmichAlbumsList() {
    var listEl = document.getElementById('immich-albums-list');
    listEl.innerHTML = '';
    var chooseBtn = document.getElementById('open-immich-albums');
    if (chooseBtn) chooseBtn.textContent = 'Choose Albums (' + prefs.immichAlbumIds.length + ')';
    if (!prefs.immichAlbums || !prefs.immichAlbums.length) {
      listEl.innerHTML = '<div class="ed-sub" style="padding:16px 0;">No albums loaded yet. Go back and press Connect &amp; Load Albums first.</div>';
      return;
    }
    prefs.immichAlbums.forEach(function (alb, idx) {
      var selected = prefs.immichAlbumIds.indexOf(alb.id) !== -1;
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'alb-card s-nav' + (selected ? ' selected' : '');
      card.innerHTML =
        '<div><div class="alb-title">' + alb.name + '</div><div class="alb-count">' + alb.count + ' items</div></div>' +
        '<div class="alb-check">' + (selected ? '☑' : '☐') + '</div>';
      card.addEventListener('click', function () {
        var i = prefs.immichAlbumIds.indexOf(alb.id);
        if (i !== -1) prefs.immichAlbumIds.splice(i, 1);
        else prefs.immichAlbumIds.push(alb.id);
        savePrefs();
        setImmichStatus(prefs.immichAlbumIds.length + ' album(s) selected');
        renderImmichAlbumsList();
        sheetItems = collectSheetItems('sheet-albums');
        var cards = listEl.querySelectorAll('.alb-card');
        if (cards[idx]) sheetIdx = Math.max(0, sheetItems.indexOf(cards[idx]));
        applyFocus();
      });
      listEl.appendChild(card);
    });
  }

  function openAlbumsSheet() {
    if (activeSheet === 'sheet-photo') {
      savePhotoFieldsFromInputs();
      document.getElementById('sheet-photo').className = 'layer sheet';
    }
    renderImmichAlbumsList();
    activeSheet = 'sheet-albums';
    document.getElementById('sheet-albums').className = 'layer sheet open';
    sheetItems = collectSheetItems('sheet-albums');
    sheetIdx = sheetItems.length > 3 ? 3 : 0;
    applyFocus();
  }

  function closeAlbumsSheet() {
    document.getElementById('sheet-albums').className = 'layer sheet';
    openPhotoSheet();
  }

  function savePhotoFieldsFromInputs() {
    prefs.immichUrl = cleanImmichBase(document.getElementById('immich-url').value);
    prefs.immichKey = document.getElementById('immich-key').value.trim();
    savePrefs();
  }

  function loadImmichAlbums() {
    savePhotoFieldsFromInputs();
    clearImmichCache();
    if (!prefs.immichUrl || !prefs.immichKey) {
      setImmichStatus('Enter both Server URL and API Key.');
      showToast('Enter URL & API Key');
      return;
    }
    setImmichStatus('Connecting to Immich...');
    immichJson('/api/albums', prefs.immichKey, function (owned) {
      immichJson('/api/albums?shared=true', prefs.immichKey, function (shared) {
        mergeAlbums(owned, shared);
      }, function () {
        mergeAlbums(owned, []);
      });
    }, function (err) {
      setImmichStatus(err);
      showToast(err);
    });
  }

  function mergeAlbums(a1, a2) {
    var seen = {};
    var out = [];
    [a1, a2].forEach(function (arr) {
      if (!Array.isArray(arr)) return;
      arr.forEach(function (alb) {
        if (!alb || !alb.id || seen[alb.id]) return;
        seen[alb.id] = true;
        out.push({
          id: alb.id,
          name: alb.albumName || 'Untitled Album',
          count: typeof alb.assetCount === 'number' ? alb.assetCount : 0
        });
      });
    });
    out.sort(function (x, y) { return x.name.localeCompare(y.name); });
    prefs.immichAlbums = out;
    savePrefs();
    setImmichStatus('Loaded ' + out.length + ' albums (' + prefs.immichAlbumIds.length + ' selected)');
    renderPhotoSheetControls();
    if (out.length > 0 && prefs.immichAlbumIds.length === 0) {
      openAlbumsSheet();
    } else {
      sheetItems = collectSheetItems('sheet-photo');
      applyFocus();
    }
  }

  function shuffleArray(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i];
      arr[i] = arr[j];
      arr[j] = t;
    }
  }

  function launchOrConfigurePhotoFrame() {
    if (prefs.immichUrl && prefs.immichKey && prefs.immichAlbumIds && prefs.immichAlbumIds.length > 0) {
      startPhotoFrame();
    } else {
      openPhotoSheet();
    }
  }

  var immichCache = { key: '', items: [], ts: 0 };

  function clearImmichCache() {
    immichCache = { key: '', items: [], ts: 0 };
  }

  function albumNameById(id) {
    for (var i = 0; i < prefs.immichAlbums.length; i++) {
      if (prefs.immichAlbums[i].id === id) return prefs.immichAlbums[i].name || '';
    }
    return '';
  }

  function extractAssets(arr, defaultAlbum, collected, seenAssets) {
    if (!Array.isArray(arr)) return;
    for (var i = 0; i < arr.length; i++) {
      var as = arr[i];
      if (!as || !as.id || seenAssets[as.id]) continue;
      if (String(as.type || '').toUpperCase() !== 'IMAGE') continue;
      seenAssets[as.id] = true;
      var ex = as.exifInfo || {};
      collected.push({
        id: as.id,
        album: defaultAlbum || '',
        date: ex.dateTimeOriginal || as.fileCreatedAt || '',
        city: ex.city || '',
        country: ex.country || ''
      });
    }
  }

  function fetchImmichAssets(onDone, onErr, onProgress) {
    var ids = prefs.immichAlbumIds.slice();
    var cacheKey = cleanImmichBase(prefs.immichUrl) + '|' + prefs.immichKey.slice(-6) + '|' + ids.join(',');
    if (immichCache.key === cacheKey && immichCache.items.length > 0 && (Date.now() - immichCache.ts) < 600000) {
      var cachedCopy = immichCache.items.slice();
      if (prefs.immichShuffle) shuffleArray(cachedCopy);
      else cachedCopy.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
      onDone(cachedCopy);
      return;
    }

    var collected = [];
    var seenAssets = {};

    function finalize(firstErr) {
      if (collected.length === 0) {
        onErr(firstErr || 'No photos found in selected albums');
        return;
      }
      immichCache = { key: cacheKey, items: collected.slice(), ts: Date.now() };
      var out = collected.slice();
      if (prefs.immichShuffle) shuffleArray(out);
      else out.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
      onDone(out);
    }

    var perAlbum = Math.max(25, Math.min(100, Math.floor(240 / Math.max(1, ids.length))));
    var albIdx = 0;
    var firstErr = '';

    function fetchNextAlbum() {
      if (albIdx >= ids.length) {
        finalize(firstErr);
        return;
      }
      var albId = ids[albIdx];
      var pos = albIdx + 1;
      var albTitle = albumNameById(albId) || 'Immich Album';
      albIdx++;
      if (onProgress) onProgress('Loading album ' + pos + '/' + ids.length + ' (' + collected.length + ' photos)...');

      immichPostJson('/api/search/metadata', {
        albumIds: [albId],
        type: 'IMAGE',
        page: 1,
        size: perAlbum
      }, prefs.immichKey, function (res) {
        var items = (res && res.assets && Array.isArray(res.assets.items)) ? res.assets.items
          : (res && Array.isArray(res.items)) ? res.items
          : (Array.isArray(res) ? res : []);
        extractAssets(items, albTitle, collected, seenAssets);
        fetchNextAlbum();
      }, function (searchErr) {
        immichJson('/api/albums/' + encodeURIComponent(albId), prefs.immichKey, function (alb) {
          var arr = (alb && Array.isArray(alb.assets)) ? alb.assets : [];
          extractAssets(arr.slice(0, perAlbum), (alb && alb.albumName) || albTitle, collected, seenAssets);
          fetchNextAlbum();
        }, function (albErr) {
          if (!firstErr) firstErr = albErr || searchErr;
          fetchNextAlbum();
        });
      });
    }

    fetchNextAlbum();
  }

  function stopHomeFrame() {
    hfActive = false;
    hfGen++;
    clearTimeout(hfTimer);
    if (hfXhr) { try { hfXhr.abort(); } catch (e) {} hfXhr = null; }
    var el = document.getElementById('home-frame');
    if (el) el.className = 'layer';
    var meta = document.getElementById('hf-meta');
    if (meta) meta.textContent = '';
    var a = document.getElementById('hf-img-a');
    var b = document.getElementById('hf-img-b');
    if (a) { a.classList.remove('visible'); a.removeAttribute('src'); }
    if (b) { b.classList.remove('visible'); b.removeAttribute('src'); }
    if (hfUrls.a) { URL.revokeObjectURL(hfUrls.a); hfUrls.a = ''; }
    if (hfUrls.b) { URL.revokeObjectURL(hfUrls.b); hfUrls.b = ''; }
    applyLook();
  }

  function startHomeFrame() {
    stopHomeFrame();
    if (!prefs.immichHomeFrame || !prefs.immichUrl || !prefs.immichKey || !prefs.immichAlbumIds || !prefs.immichAlbumIds.length) {
      return;
    }
    if (pfActive || document.hidden) return;
    var gen = hfGen;

    fetchImmichAssets(function (collected) {
      if (gen !== hfGen || pfActive || document.hidden || !prefs.immichHomeFrame) return;
      hfActive = true;
      var el = document.getElementById('home-frame');
      el.className = 'layer active' + (prefs.immichFit === 'contain' ? ' fit-contain' : '');
      applyLook();
      hfPhotos = collected;
      hfIndex = 0;
      showHomePhotoAt(0, gen);
    }, function () {
      if (gen === hfGen) stopHomeFrame();
    });
  }

  function showHomePhotoAt(idx, gen) {
    if (gen !== hfGen || pfActive || document.hidden || !prefs.immichHomeFrame || !hfPhotos.length) return;
    clearTimeout(hfTimer);
    hfIndex = ((idx % hfPhotos.length) + hfPhotos.length) % hfPhotos.length;
    var item = hfPhotos[hfIndex];

    immichBlob('/api/assets/' + encodeURIComponent(item.id) + '/thumbnail?size=preview', prefs.immichKey, function (blob) {
      if (gen !== hfGen || pfActive || document.hidden || !prefs.immichHomeFrame) return;
      var nextSlot = hfSlot === 'a' ? 'b' : 'a';
      var nextImg = document.getElementById('hf-img-' + nextSlot);
      var prevImg = document.getElementById('hf-img-' + hfSlot);
      var objUrl = URL.createObjectURL(blob);

      nextImg.onload = function () {
        if (gen !== hfGen || pfActive || document.hidden) { URL.revokeObjectURL(objUrl); return; }
        nextImg.classList.add('visible');
        prevImg.classList.remove('visible');
        if (hfUrls[nextSlot]) URL.revokeObjectURL(hfUrls[nextSlot]);
        hfUrls[nextSlot] = objUrl;
        hfSlot = nextSlot;
        document.getElementById('hf-meta').textContent = prefs.immichOverlay ? formatPhotoMeta(item) : '';
        hfTimer = setTimeout(function () { showHomePhotoAt(hfIndex + 1, gen); }, prefs.immichInterval * 1000);
      };
      nextImg.onerror = function () {
        URL.revokeObjectURL(objUrl);
        if (gen === hfGen) hfTimer = setTimeout(function () { showHomePhotoAt(hfIndex + 1, gen); }, 2500);
      };
      nextImg.src = objUrl;
    }, function () {
      if (gen === hfGen) hfTimer = setTimeout(function () { showHomePhotoAt(hfIndex + 1, gen); }, 4000);
    }, true);
  }

  function startPhotoFrame(fromIdle) {
    if (activeSheet === 'sheet-photo') savePhotoFieldsFromInputs();
    if (!prefs.immichUrl || !prefs.immichKey) {
      if (!fromIdle) {
        showToast('Configure Immich URL & API key first');
        openPhotoSheet('Enter both Server URL and API Key.');
      }
      return;
    }
    if (!prefs.immichAlbumIds || prefs.immichAlbumIds.length === 0) {
      if (!fromIdle) {
        showToast('Select at least one album');
        if (activeSheet !== 'sheet-photo') openPhotoSheet('Select at least one album first.');
      }
      return;
    }

    if (pfLoading) {
      if (!fromIdle) {
        clearTimeout(pfLoadTimer);
        pfLoading = false;
        openPhotoSheet('Previous request cancelled — verify Server URL & API key.');
      }
      return;
    }
    pfLoading = true;
    clearTimeout(pfLoadTimer);
    pfLoadTimer = setTimeout(function () {
      if (!pfLoading) return;
      pfLoading = false;
      if (!fromIdle) openPhotoSheet('Timed out loading photos from Immich.');
    }, 30000);
    if (!fromIdle) {
      setImmichStatus('Fetching photos from Immich...');
      showToast('Loading photos from Immich...');
    }

    fetchImmichAssets(function (collected) {
      try {
        clearTimeout(pfLoadTimer);
        pfLoading = false;
        pfActive = true;
        if (activeSheet) {
          document.getElementById(activeSheet).className = 'layer sheet';
          activeSheet = '';
          sheetItems = [];
        }
        if (zone === 'drawer') closeDrawer();
        stopHomeFrame();
        pfGen++;
        clearTimeout(pfTimer);
        clearTimeout(pfIdleTimer);
        pfPhotos = collected;
        pfIndex = 0;
        pfPaused = false;
        pfFocusSettings = false;
        updatePhotoFrameClasses();
        document.getElementById('photo-saver').classList.add('open');
        showPhotoHint();
        showPhotoAt(0, true);
      } catch (e) {
        pfLoading = false;
        pfActive = false;
        var em = 'Frame error: ' + (e && e.message ? e.message : String(e));
        showToast(em);
        if (!fromIdle) openPhotoSheet(em);
      }
    }, function (err) {
      clearTimeout(pfLoadTimer);
      pfLoading = false;
      showToast(err);
      if (!fromIdle) openPhotoSheet(err);
      else setImmichStatus(err);
    }, function (prog) {
      if (!fromIdle) setImmichStatus(prog);
    });
  }

  function updatePhotoFrameClasses() {
    var el = document.getElementById('photo-saver');
    var cls = ['layer'];
    if (pfActive) cls.push('open');
    if (pfPaused) cls.push('paused');
    if (prefs.immichFit === 'cover') cls.push('fit-cover');
    if (!prefs.immichOverlay) cls.push('hide-overlay');
    el.className = cls.join(' ');
    var sb = document.getElementById('pf-settings-btn');
    if (sb) sb.className = 'round-btn' + (pfFocusSettings ? ' focus' : '');
  }

  function showPhotoHint() {
    var h = document.getElementById('pf-hint');
    h.className = 'show';
    clearTimeout(pfHintTimer);
    pfHintTimer = setTimeout(function () { h.className = ''; }, 4500);
  }

  function formatPhotoMeta(item) {
    var parts = [];
    if (item.album) parts.push(item.album);
    if (item.city || item.country) {
      parts.push([item.city, item.country].filter(Boolean).join(', '));
    }
    if (item.date) {
      try {
        var d = new Date(item.date);
        if (!isNaN(d.getTime())) parts.push(d.toLocaleDateString());
      } catch (e) {}
    }
    return parts.join('  ·  ');
  }

  function showPhotoAt(idx, manual, sizeOpt) {
    if (!pfActive || !pfPhotos.length) return;
    if (!manual && pfPaused) return;
    clearTimeout(pfTimer);
    var gen = pfGen;
    var reqSize = sizeOpt || 'preview';
    pfIndex = ((idx % pfPhotos.length) + pfPhotos.length) % pfPhotos.length;
    var item = pfPhotos[pfIndex];

    immichBlob('/api/assets/' + encodeURIComponent(item.id) + '/thumbnail?size=' + reqSize, prefs.immichKey, function (blob, ct) {
      if (!pfActive || gen !== pfGen || (!manual && pfPaused)) return;
      var nextSlot = pfSlot === 'a' ? 'b' : 'a';
      var nextImg = document.getElementById('pf-img-' + nextSlot);
      var prevImg = document.getElementById('pf-img-' + pfSlot);
      var objUrl = URL.createObjectURL(blob);

      nextImg.onload = function () {
        if (!pfActive || gen !== pfGen || (!manual && pfPaused)) {
          URL.revokeObjectURL(objUrl);
          return;
        }
        nextImg.classList.add('visible');
        prevImg.classList.remove('visible');
        if (pfUrls[nextSlot]) URL.revokeObjectURL(pfUrls[nextSlot]);
        pfUrls[nextSlot] = objUrl;
        pfSlot = nextSlot;
        document.getElementById('pf-meta').textContent = formatPhotoMeta(item);
        scheduleNextPhoto();
      };
      nextImg.onerror = function () {
        URL.revokeObjectURL(objUrl);
        if (reqSize === 'preview' && pfActive && gen === pfGen) {
          showPhotoAt(idx, manual, 'thumbnail');
          return;
        }
        document.getElementById('pf-meta').textContent = 'Decode failed (' + (ct || 'unknown') + ', ' + (blob ? blob.size : 0) + 'B) — ▲ Settings';
        if (pfActive && gen === pfGen && !pfPaused) scheduleNextPhoto(2500);
      };
      nextImg.src = objUrl;
    }, function (err) {
      if (reqSize === 'preview' && pfActive && gen === pfGen) {
        showPhotoAt(idx, manual, 'thumbnail');
        return;
      }
      document.getElementById('pf-meta').textContent = (err || 'Photo load failed') + ' — press ▲ for Settings';
      if (pfActive && gen === pfGen && !pfPaused) scheduleNextPhoto(2500);
    });
  }

  function scheduleNextPhoto(overrideMs) {
    clearTimeout(pfTimer);
    if (!pfActive || pfPaused) return;
    var gen = pfGen;
    var ms = typeof overrideMs === 'number' ? overrideMs : (prefs.immichInterval * 1000);
    pfTimer = setTimeout(function () {
      if (!pfActive || pfPaused || gen !== pfGen) return;
      showPhotoAt(pfIndex + 1, false);
    }, ms);
  }

  function stopPhotoFrame() {
    if (!pfActive) return;
    pfActive = false;
    pfPaused = false;
    pfFocusSettings = false;
    pfGen++;
    clearTimeout(pfTimer);
    clearTimeout(pfHintTimer);
    if (pfActiveXhr) { try { pfActiveXhr.abort(); } catch (e) {} pfActiveXhr = null; }
    document.getElementById('pf-img-a').classList.remove('visible');
    document.getElementById('pf-img-b').classList.remove('visible');
    document.getElementById('pf-img-a').removeAttribute('src');
    document.getElementById('pf-img-b').removeAttribute('src');
    if (pfUrls.a) { URL.revokeObjectURL(pfUrls.a); pfUrls.a = ''; }
    if (pfUrls.b) { URL.revokeObjectURL(pfUrls.b); pfUrls.b = ''; }
    updatePhotoFrameClasses();
    resetIdleTimer();
    startHomeFrame();
  }

  function resetIdleTimer() {
    clearTimeout(pfIdleTimer);
    if (pfActive || activeSheet || document.hidden || !prefs.immichIdle || !prefs.immichUrl || !prefs.immichKey || !prefs.immichAlbumIds.length) return;
    pfIdleTimer = setTimeout(function () {
      if (!pfActive && !activeSheet && !document.hidden) startPhotoFrame(true);
    }, prefs.immichIdle * 1000);
  }

  var lastMouseReset = 0;
  ['mousedown', 'click', 'wheel', 'touchstart'].forEach(function (evt) {
    document.addEventListener(evt, resetIdleTimer, true);
  });
  document.addEventListener('mousemove', function () {
    var now = Date.now();
    if (now - lastMouseReset > 600) {
      lastMouseReset = now;
      resetIdleTimer();
    }
  }, true);

  function openPhotoSheet(errMsg) {
    var msg = (typeof errMsg === 'string' && errMsg) ? errMsg : '';
    if (activeSheet && activeSheet !== 'sheet-photo') {
      document.getElementById(activeSheet).className = 'layer sheet';
    }
    renderPhotoSheetControls();
    if (msg) {
      setImmichStatus(msg);
    } else {
      setImmichStatus(prefs.immichAlbums.length ? (prefs.immichAlbums.length + ' albums (' + prefs.immichAlbumIds.length + ' selected)') : 'Enter URL and API key, then load albums.');
    }
    activeSheet = 'sheet-photo';
    document.getElementById('sheet-photo').className = 'layer sheet open';
    sheetItems = collectSheetItems('sheet-photo');
    sheetIdx = msg ? 2 : ((prefs.immichUrl && prefs.immichKey && prefs.immichAlbumIds.length > 0) ? 0 : 2);
    applyFocus();
  }

  function moveSheetFocus(dx, dy) {
    if (!sheetItems.length) return;
    var items = [];
    for (var i = 0; i < sheetItems.length; i++) {
      var el = sheetItems[i];
      if (!el || el.offsetParent === null) continue;
      var cr = el.getBoundingClientRect();
      if (cr.width <= 0 || cr.height <= 0) continue;
      items.push({
        idx: i,
        el: el,
        left: cr.left,
        right: cr.right,
        w: cr.width,
        h: cr.height,
        cx: cr.left + cr.width / 2,
        cy: cr.top + cr.height / 2
      });
    }
    if (!items.length) return;

    items.sort(function (a, b) { return a.cy - b.cy; });
    var rows = [];
    for (var j = 0; j < items.length; j++) {
      var it = items[j];
      var placed = false;
      for (var rIdx = rows.length - 1; rIdx >= 0; rIdx--) {
        var row = rows[rIdx];
        var tol = Math.max(14, Math.min(it.h, row.h) * 0.6);
        if (Math.abs(it.cy - row.cy) <= tol) {
          row.items.push(it);
          row.cy = (row.cy * (row.items.length - 1) + it.cy) / row.items.length;
          row.h = Math.max(row.h, it.h);
          placed = true;
          break;
        }
      }
      if (!placed) rows.push({ cy: it.cy, h: it.h, items: [it] });
    }

    rows.sort(function (a, b) { return a.cy - b.cy; });
    var curRowIdx = -1;
    var curColIdx = -1;
    var curItem = null;
    for (var ri = 0; ri < rows.length; ri++) {
      rows[ri].items.sort(function (a, b) { return a.cx - b.cx; });
      for (var ci = 0; ci < rows[ri].items.length; ci++) {
        if (rows[ri].items[ci].idx === sheetIdx) {
          curRowIdx = ri;
          curColIdx = ci;
          curItem = rows[ri].items[ci];
        }
      }
    }
    if (curRowIdx === -1 || !curItem) return;

    if (dx !== 0) {
      var nextCol = curColIdx + (dx > 0 ? 1 : -1);
      var curRowItems = rows[curRowIdx].items;
      if (nextCol >= 0 && nextCol < curRowItems.length) {
        sheetIdx = curRowItems[nextCol].idx;
        applyFocus();
      }
      return;
    }

    if (dy !== 0) {
      var nextRowIdx = curRowIdx + (dy > 0 ? 1 : -1);
      if (nextRowIdx < 0 || nextRowIdx >= rows.length) return;
      var targetRow = rows[nextRowIdx].items;
      if (!targetRow.length) return;

      /* Stepping off a full-width input lands cleanly on the leftmost control of the adjacent row */
      if (curItem.el.tagName === 'INPUT') {
        sheetIdx = targetRow[0].idx;
        applyFocus();
        return;
      }

      /* Pick item in adjacent row with best horizontal overlap, else closest center */
      var best = targetRow[0];
      var bestOverlap = -1;
      var bestDist = Infinity;
      for (var ti = 0; ti < targetRow.length; ti++) {
        var cand = targetRow[ti];
        var overlap = Math.min(curItem.right, cand.right) - Math.max(curItem.left, cand.left);
        var dist = Math.abs(cand.cx - curItem.cx);
        if (overlap > bestOverlap || (overlap === bestOverlap && dist < bestDist)) {
          bestOverlap = overlap;
          bestDist = dist;
          best = cand;
        }
      }
      sheetIdx = best.idx;
      applyFocus();
    }
  }

  function closeSheet() {
    if (!activeSheet) return;
    if (activeSheet === 'sheet-albums') {
      closeAlbumsSheet();
      return;
    }
    if (activeSheet === 'sheet-settings') {
      prefs.title = document.getElementById('input-title').value.trim() || 'Home';
      savePrefs();
      applyLook();
    } else if (activeSheet === 'sheet-photo') {
      savePhotoFieldsFromInputs();
      startHomeFrame();
    }
    document.getElementById(activeSheet).className = 'layer sheet';
    activeSheet = '';
    sheetItems = [];
    applyFocus();
    resetIdleTimer();
  }

  /* ---------- Key Handling ---------- */

  document.addEventListener('keydown', function (e) {
    var k = e.keyCode;
    var isInput = document.activeElement && document.activeElement.tagName === 'INPUT';
    resetIdleTimer();

    if (pfActive) {
      if (k === 10009 || k === 27 || k === 8) { e.preventDefault(); stopPhotoFrame(); return; }
      if (k === 38) {
        e.preventDefault();
        pfFocusSettings = true;
        updatePhotoFrameClasses();
        return;
      }
      if (k === 40) {
        e.preventDefault();
        if (pfFocusSettings) {
          pfFocusSettings = false;
          updatePhotoFrameClasses();
        } else {
          prefs.immichOverlay = !prefs.immichOverlay;
          savePrefs();
          updatePhotoFrameClasses();
          showPhotoHint();
        }
        return;
      }
      if (k === 37) {
        e.preventDefault();
        pfFocusSettings = false;
        updatePhotoFrameClasses();
        pfGen++;
        showPhotoAt(pfIndex - 1, true);
        showPhotoHint();
        return;
      }
      if (k === 39) {
        e.preventDefault();
        pfFocusSettings = false;
        updatePhotoFrameClasses();
        pfGen++;
        showPhotoAt(pfIndex + 1, true);
        showPhotoHint();
        return;
      }
      if (k === 13 || k === 10252 || k === 415 || k === 19) {
        e.preventDefault();
        if (k === 13 && pfFocusSettings) {
          stopPhotoFrame();
          openPhotoSheet();
          return;
        }
        pfPaused = !pfPaused;
        updatePhotoFrameClasses();
        if (pfPaused) {
          pfGen++;
          clearTimeout(pfTimer);
          if (pfActiveXhr) { try { pfActiveXhr.abort(); } catch (err) {} pfActiveXhr = null; }
        } else {
          scheduleNextPhoto();
        }
        return;
      }
      return;
    }

    if (k === 10009 || k === 27 || (k === 8 && !isInput)) {
      e.preventDefault();
      if (isInput && document.activeElement) {
        try { document.activeElement.blur(); } catch (err0) {}
        return;
      }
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
      if (k === 37) { if (!isInput) { e.preventDefault(); moveSheetFocus(-1, 0); } return; }
      if (k === 39) { if (!isInput) { e.preventDefault(); moveSheetFocus(1, 0); } return; }
      if (k === 38) { e.preventDefault(); moveSheetFocus(0, -1); return; }
      if (k === 40) { e.preventDefault(); moveSheetFocus(0, 1); return; }
      if (k === 13 && !isInput && sheetItems[sheetIdx]) {
        e.preventDefault();
        var target = sheetItems[sheetIdx];
        if (target.tagName === 'INPUT') {
          try { target.focus(); } catch (ef) {}
          showToast('Press Back or ▼ to finish editing');
        } else {
          target.click();
        }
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

  document.getElementById('load-immich-albums').addEventListener('click', loadImmichAlbums);
  document.getElementById('open-immich-albums').addEventListener('click', openAlbumsSheet);
  document.getElementById('close-albums').addEventListener('click', closeAlbumsSheet);
  document.getElementById('albums-select-all').addEventListener('click', function () {
    prefs.immichAlbumIds = prefs.immichAlbums.map(function (a) { return a.id; });
    savePrefs();
    setImmichStatus(prefs.immichAlbumIds.length + ' album(s) selected');
    renderImmichAlbumsList();
    sheetItems = collectSheetItems('sheet-albums');
    sheetIdx = 0;
    applyFocus();
  });
  document.getElementById('albums-clear-all').addEventListener('click', function () {
    prefs.immichAlbumIds = [];
    savePrefs();
    setImmichStatus('0 album(s) selected');
    renderImmichAlbumsList();
    sheetItems = collectSheetItems('sheet-albums');
    sheetIdx = 1;
    applyFocus();
  });
  document.getElementById('start-immich').addEventListener('click', function () { startPhotoFrame(false); });
  document.getElementById('btn-open-photo-settings').addEventListener('click', function () { openPhotoSheet(); });
  document.getElementById('pf-settings-btn').addEventListener('click', function () {
    stopPhotoFrame();
    openPhotoSheet();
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
      immichKey: '',
      immichAlbumIds: [],
      immichAlbums: [],
      immichInterval: 30,
      immichShuffle: true,
      immichFit: 'contain',
      immichOverlay: true,
      immichHomeFrame: true,
      immichIdle: 0,
      addedJellyfin: true,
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

  if (typeof tizen !== 'undefined' && tizen.tvinputdevice) {
    try {
      tizen.tvinputdevice.registerKey('MediaPlayPause');
      tizen.tvinputdevice.registerKey('MediaPlay');
      tizen.tvinputdevice.registerKey('MediaPause');
    } catch (e) {}
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      clearTimeout(pfIdleTimer);
      stopHomeFrame();
    } else if (!pfActive) {
      startHomeFrame();
      resetIdleTimer();
    }
  });

  scaleStage();
  window.addEventListener('resize', scaleStage);
  applyLook();
  setInterval(updateClock, 15000);
  loadInputs();
  loadApps();
  resetIdleTimer();
  startHomeFrame();
})();
