(function () {
  'use strict';

  var HISTORY_LEN = 36;
  var cpuHistory = [];
  var ramHistory = [];
  var netHistory = [];
  var paused = false;
  var pollTimer = 0;
  var tickCount = 0;
  var toastTimer = 0;
  var focusIdx = 0;
  var speedTesting = false;
  var lastSpeed = { mbps: null, lanMs: null, wanMs: null, testedAt: '' };
  var appNameMap = {};
  var cachedAppsInfo = [];
  var lastCpuPct = null;

  var btns = [
    document.getElementById('btn-speed'),
    document.getElementById('btn-pause'),
    document.getElementById('btn-refresh'),
    document.getElementById('btn-exit')
  ];

  function scaleStage() {
    var st = document.getElementById('stage');
    var sx = window.innerWidth / 1920;
    var sy = window.innerHeight / 1080;
    var s = Math.min(sx, sy);
    var ox = Math.floor((window.innerWidth - 1920 * s) / 2);
    var oy = Math.floor((window.innerHeight - 1080 * s) / 2);
    st.style.left = ox + 'px';
    st.style.top = oy + 'px';
    st.style.webkitTransform = 'scale(' + s + ')';
    st.style.transform = 'scale(' + s + ')';
  }

  function showToast(msg) {
    var el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2600);
  }

  function setFocus(idx) {
    focusIdx = Math.max(0, Math.min(btns.length - 1, idx));
    btns.forEach(function (b, i) {
      if (i === focusIdx) b.classList.add('focus');
      else b.classList.remove('focus');
    });
  }

  function pushHist(arr, val) {
    if (typeof val !== 'number' || isNaN(val)) return;
    arr.push(Math.max(0, val));
    if (arr.length > HISTORY_LEN) arr.shift();
  }

  function renderSpark(svgId, arr, maxVal, strokeColor, fillColor) {
    var svg = document.getElementById(svgId);
    if (!svg) return;
    if (!arr.length) { svg.innerHTML = ''; return; }
    var w = 360;
    var h = 72;
    var topPad = 6;
    var span = Math.max(1, maxVal || Math.max.apply(null, arr.concat([10])));
    var pts = [];
    for (var i = 0; i < arr.length; i++) {
      var x = arr.length === 1 ? w : Math.round((i / (HISTORY_LEN - 1)) * w);
      var ratio = Math.min(1, Math.max(0, arr[i] / span));
      var y = Math.round(h - topPad - ratio * (h - topPad * 2));
      pts.push(x + ',' + y);
    }
    var lastX = pts[pts.length - 1].split(',')[0];
    var area = '0,' + h + ' ' + pts.join(' ') + ' ' + lastX + ',' + h;
    svg.innerHTML =
      '<polygon points="' + area + '" fill="' + fillColor + '"></polygon>' +
      '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + strokeColor + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"></polyline>';
  }

  function setKv(id, rows) {
    var el = document.getElementById(id);
    if (!el) return;
    el.innerHTML = rows.map(function (r) {
      return '<div class="kv"><span class="k">' + esc(r[0]) + '</span><span class="v">' + esc(r[1]) + '</span></div>';
    }).join('');
  }

  function esc(s) {
    return String(s === undefined || s === null ? '--' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function fmtBytes(bytes) {
    if (typeof bytes !== 'number' || isNaN(bytes) || bytes < 0) return '--';
    if (bytes >= 1073741824) return (bytes / 1073741824).toFixed(2) + ' GB';
    if (bytes >= 1048576) return (bytes / 1048576).toFixed(0) + ' MB';
    if (bytes >= 1024) return (bytes / 1024).toFixed(0) + ' KB';
    return bytes + ' B';
  }

  function updateClock() {
    var d = new Date();
    var h = d.getHours();
    var m = d.getMinutes();
    var s = d.getSeconds();
    var hr12 = h % 12 || 12;
    var str = hr12 + ':' + (m < 10 ? '0' + m : m) + ':' + (s < 10 ? '0' + s : s) + (h >= 12 ? ' PM' : ' AM');
    document.getElementById('clock').textContent = str;
  }

  function hasSysInfo() {
    return typeof tizen !== 'undefined' && tizen.systeminfo;
  }

  function getCap(uri) {
    if (!hasSysInfo() || !tizen.systeminfo.getCapability) return null;
    try { return tizen.systeminfo.getCapability(uri); } catch (e) { return null; }
  }

  function getProp(name, ok, fail) {
    if (!hasSysInfo() || !tizen.systeminfo.getPropertyValue) {
      if (fail) fail('Unavailable');
      return;
    }
    try {
      tizen.systeminfo.getPropertyValue(name, ok, function (err) {
        if (fail) fail(err && err.message ? err.message : 'Restricted');
      });
    } catch (e) {
      if (fail) fail(e.message || 'Error');
    }
  }

  function classifyContext(appId) {
    if (/^(org\.tizen\.(netflix-app|primevideo|browser)|com\.samsung\.tv\.(aria-video|cobalt-yt)|rJeHak5zRg\.SpotifyService)/.test(appId)) {
      return { role: 'preload', label: 'Preload' };
    }
    if (/bixby|voice|assistant|utterance|action-planner|fuzzy-search|ondevice|smartthings|samsung-cloud|samsung-pass|autofill|billing-helper|content-tiles|plateau|vif|welcome-mode|hbbtv|easysetup|ssoservice/.test(appId)) {
      return { role: 'parasite', label: 'Daemon' };
    }
    return { role: 'core', label: 'Core OS' };
  }

  function friendlyAppName(appId) {
    if (appNameMap[appId]) return appNameMap[appId];
    var known = {
      'com.samsung.tv.cobalt-yt': 'YouTube (Cobalt)',
      'com.samsung.tv.aria-video': 'Apple TV',
      'org.tizen.netflix-app': 'Netflix',
      'org.tizen.primevideo': 'Prime Video',
      'org.tizen.browser': 'Samsung Internet',
      'rJeHak5zRg.SpotifyService': 'Spotify Service',
      'org.tizen.tv-viewer': 'Live TV Viewer',
      'com.samsung.tizen.smartthings-thing': 'SmartThings Client',
      'org.tizen.content-tiles-provider': 'Smart Hub Ad/Content Tiles',
      'com.samsung.tv.vif': 'Visual/ACR Intelligence',
      'com.samsung.ep-plateau-agent-service': 'Samsung Promo Agent',
      'com.samsung.tv.bixby-prov': 'Bixby Provider',
      'com.samsung.tv.bixbycapsuleviewer': 'Bixby Capsule Viewer',
      'org.tizen.voice-app': 'Voice App',
      'org.tizen.voice-client': 'Voice Client',
      'org.tizen.multi-assistant-service': 'Multi-Assistant Daemon',
      'com.samsung.tv.ondevice-voice': 'On-Device Voice',
      'com.samsung.tv.utterance-recommender-core': 'Voice Recommender',
      'com.samsung.tizen.samsung-cloud': 'Samsung Cloud',
      'com.samsung.tizen.samsung-pass-agent': 'Samsung Pass',
      'org.tizen.autofilld': 'Autofill Daemon',
      'com.samsung.tv.billing-helper': 'Samsung Billing',
      'org.tizen.hbbtv': 'HbbTV',
      'org.tizen.hbbtv-service': 'HbbTV Service',
      'org.tizen.welcome-mode': 'Welcome / Ambient Mode',
      'org.tizen.ScreenMirroring-daemon': 'Screen Mirroring'
    };
    return known[appId] || appId.split('.').pop();
  }

  function sampleCpu() {
    var arch = getCap('http://tizen.org/feature/platform.core.cpu.arch') || navigator.platform || '--';
    var cores = navigator.hardwareConcurrency || '--';
    document.getElementById('cpu-arch').textContent = arch + (cores !== '--' ? ' · ' + cores + ' cores' : '');

    getProp('CPU', function (cpu) {
      var load = (cpu && typeof cpu.load === 'number') ? cpu.load : null;
      var pct = load !== null ? Math.round((load <= 1 ? load * 100 : load)) : null;
      if (pct !== null) {
        pct = Math.max(0, Math.min(100, pct));
        lastCpuPct = pct;
        document.getElementById('cpu-val').textContent = pct + '%';
        document.getElementById('cpu-bar').style.width = pct + '%';
        pushHist(cpuHistory, pct);
        renderSpark('cpu-spark', cpuHistory, 100, '#38BDF8', 'rgba(56,189,248,0.16)');
      } else {
        document.getElementById('cpu-val').textContent = 'N/A';
      }
      setKv('cpu-kv', [
        ['Raw Load', load !== null ? load.toFixed(3) : 'N/A'],
        ['Poll Rate', 'Every 2.0s (Low CPU)'],
        ['Architecture', arch]
      ]);
    }, function (msg) {
      document.getElementById('cpu-val').textContent = 'N/A';
      setKv('cpu-kv', [
        ['Tizen CPU API', msg],
        ['Poll Rate', 'Every 2.0s'],
        ['Logical Cores', String(cores)]
      ]);
    });
  }

  function sampleMemory() {
    var total = null;
    var avail = null;
    if (hasSysInfo()) {
      try {
        if (tizen.systeminfo.getTotalMemory) total = tizen.systeminfo.getTotalMemory();
        if (tizen.systeminfo.getAvailableMemory) avail = tizen.systeminfo.getAvailableMemory();
      } catch (e) {}
    }

    var pmsUsed = '--';
    var pmsLimit = '--';
    if (typeof webapis !== 'undefined' && webapis.pms) {
      try {
        if (webapis.pms.getWebAppMemoryUsage) pmsUsed = Math.round(webapis.pms.getWebAppMemoryUsage() / 1024) + ' MB';
        if (webapis.pms.getWebAppMemoryLimit) pmsLimit = Math.round(webapis.pms.getWebAppMemoryLimit() / 1024) + ' MB';
      } catch (e) {}
    }

    var jsHeap = '--';
    if (window.performance && performance.memory) {
      jsHeap = Math.round(performance.memory.usedJSHeapSize / 1048576) + ' / ' +
               Math.round(performance.memory.jsHeapSizeLimit / 1048576) + ' MB';
    }

    function applyMem(tBytes, aBytes, memStatus) {
      if (typeof tBytes === 'number' && tBytes > 0 && typeof aBytes === 'number' && aBytes >= 0) {
        var used = Math.max(0, tBytes - aBytes);
        var pct = Math.round((used / tBytes) * 100);
        document.getElementById('ram-total').textContent = fmtBytes(tBytes);
        document.getElementById('ram-val').textContent = pct + '%';
        document.getElementById('ram-bar').style.width = pct + '%';
        pushHist(ramHistory, pct);
        renderSpark('ram-spark', ramHistory, 100, '#34D399', 'rgba(52,211,153,0.16)');
        setKv('ram-kv', [
          ['Used / Free', fmtBytes(used) + ' / ' + fmtBytes(aBytes)],
          ['App Memory (PMS)', pmsUsed + (pmsLimit !== '--' ? ' / ' + pmsLimit : '')],
          ['JS Heap', jsHeap]
        ]);
      } else {
        document.getElementById('ram-total').textContent = memStatus || 'System';
        document.getElementById('ram-val').textContent = pmsUsed !== '--' ? pmsUsed : (memStatus || 'N/A');
        setKv('ram-kv', [
          ['Memory State', memStatus || 'Unavailable'],
          ['App Memory (PMS)', pmsUsed],
          ['JS Heap', jsHeap]
        ]);
      }
    }

    if (total && avail !== null) {
      applyMem(total, avail, '');
      return;
    }

    getProp('MEMORY', function (m) {
      var t = m && (m.totalMemory || m.capacity);
      var a = m && (m.availMemory !== undefined ? m.availMemory : m.availableCapacity);
      applyMem(t, a, m && m.status ? m.status : '');
    }, function (msg) {
      applyMem(null, null, msg);
    });
  }

  function sampleNetwork() {
    var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    var estMbps = conn && typeof conn.downlink === 'number' ? conn.downlink : null;
    var rtt = conn && typeof conn.rtt === 'number' ? conn.rtt + ' ms' : '--';
    var eff = conn && conn.effectiveType ? conn.effectiveType : '--';

    var displayVal = lastSpeed.mbps !== null ? (lastSpeed.mbps.toFixed(1) + ' Mbps') : (estMbps !== null ? ('~' + estMbps + ' Mbps') : 'Online');
    document.getElementById('net-val').textContent = displayVal;

    var barVal = lastSpeed.mbps !== null ? lastSpeed.mbps : (estMbps || 0);
    document.getElementById('net-bar').style.width = Math.min(100, Math.round((barVal / 100) * 100)) + '%';
    if (barVal > 0) {
      pushHist(netHistory, barVal);
      renderSpark('net-spark', netHistory, Math.max(25, Math.max.apply(null, netHistory)), '#60A5FA', 'rgba(96,165,250,0.16)');
    }

    function updateNetKv(kind, signal, ip, mac, ssid) {
      document.getElementById('net-type').textContent = kind || '--';
      setKv('net-kv', [
        ['Wi-Fi Signal', signal],
        ['IP / SSID', (ip || '--') + (ssid && ssid !== '--' ? ' (' + ssid + ')' : '')],
        ['RTT / Measured', (lastSpeed.wanMs !== null ? (lastSpeed.wanMs + ' ms') : rtt) + (lastSpeed.lanMs !== null ? ' · TV ' + lastSpeed.lanMs + 'ms' : '')]
      ]);
      if (mac && mac !== '--') {
        document.getElementById('net-kv').dataset.mac = mac;
      }
      if (eff !== '--' && signal === '--') {
        document.getElementById('net-type').textContent = (kind || 'Link') + ' · ' + eff;
      }
    }

    getProp('WIFI_NETWORK', function (w) {
      if (w && w.status && w.status !== 'DISCONNECTED') {
        var sig = '--';
        if (typeof w.signalStrength === 'number') {
          if (w.signalStrength > 0 && w.signalStrength <= 1) sig = Math.round(w.signalStrength * 100) + '%';
          else sig = w.signalStrength + (w.signalStrength < 0 ? ' dBm' : '%');
        }
        updateNetKv('Wi-Fi (' + w.status + ')', sig, w.ipAddress || '--', w.macAddress || '--', w.ssid || '--');
      } else {
        getProp('NETWORK', function (n) {
          updateNetKv(n && n.networkType ? n.networkType : 'Network', '--', n && n.ipAddress ? n.ipAddress : '--', '--', '--');
        }, function () {
          updateNetKv(navigator.onLine ? 'Online' : 'Offline', '--', '--', '--', '--');
        });
      }
    }, function () {
      getProp('NETWORK', function (n) {
        updateNetKv(n && n.networkType ? n.networkType : 'Network', '--', n && n.ipAddress ? n.ipAddress : '--', '--', '--');
      }, function () {
        updateNetKv(navigator.onLine ? 'Online' : 'Offline', '--', '--', '--', '--');
      });
    });
  }

  function runSpeedTest() {
    if (speedTesting) return;
    speedTesting = true;
    showToast('Measuring TV latency & bandwidth...');

    var tLan = performance.now();
    fetchLocalTvInfo(function () {
      lastSpeed.lanMs = Math.max(1, Math.round(performance.now() - tLan));
    });

    var tStart = performance.now();
    var xhr = new XMLHttpRequest();
    xhr.open('GET', 'https://speed.cloudflare.com/__down?bytes=2000000&r=' + Date.now(), true);
    xhr.responseType = 'arraybuffer';
    xhr.timeout = 10000;
    xhr.onload = function () {
      speedTesting = false;
      var elapsedSec = (performance.now() - tStart) / 1000;
      var bytes = (xhr.response && xhr.response.byteLength) ? xhr.response.byteLength : 0;
      if (xhr.status >= 200 && xhr.status < 400 && bytes > 0 && elapsedSec > 0.02) {
        var mbps = (bytes * 8) / (elapsedSec * 1000000);
        lastSpeed.mbps = mbps;
        lastSpeed.wanMs = Math.round(elapsedSec * 1000);
        lastSpeed.testedAt = new Date().toLocaleTimeString();
        pushHist(netHistory, mbps);
        sampleNetwork();
        showToast('Bandwidth: ' + mbps.toFixed(1) + ' Mbps');
      } else {
        showToast('Bandwidth test HTTP ' + xhr.status);
      }
    };
    xhr.onerror = xhr.ontimeout = function () {
      speedTesting = false;
      showToast('Internet speed check failed (LAN ok)');
      sampleNetwork();
    };
    xhr.send();
  }

  var cachedLocalRest = {};
  function fetchLocalTvInfo(cb) {
    try {
      var xhr = new XMLHttpRequest();
      xhr.open('GET', 'http://127.0.0.1:8001/api/v2/', true);
      xhr.timeout = 2000;
      xhr.onload = function () {
        if (xhr.status === 200) {
          try {
            var d = JSON.parse(xhr.responseText);
            if (d && d.device) cachedLocalRest = d.device;
          } catch (e) {}
        }
        if (cb) cb();
      };
      xhr.onerror = xhr.ontimeout = function () { if (cb) cb(); };
      xhr.send();
    } catch (e) { if (cb) cb(); }
  }

  function samplePowerAndHardware() {
    var displayStr = window.innerWidth + 'x' + window.innerHeight;
    var model = cachedLocalRest.modelName || 'Samsung TV';
    var pwrState = cachedLocalRest.PowerState ? ('Power: ' + cachedLocalRest.PowerState.toUpperCase()) : 'Power: ON';
    document.getElementById('pwr-state').textContent = pwrState;
    document.getElementById('model-badge').textContent = model + (cachedLocalRest.OS ? ' · ' + cachedLocalRest.OS : '');

    var panelRes = displayStr;
    var ppiStr = '--';
    getProp('DISPLAY', function (disp) {
      if (disp && disp.resolutionWidth && disp.resolutionHeight) {
        panelRes = disp.resolutionWidth + 'x' + disp.resolutionHeight;
      }
      if (disp && disp.dotsPerInchWidth) {
        ppiStr = Math.round(disp.dotsPerInchWidth) + ' DPI';
      }
      finalizePower(panelRes, ppiStr);
    }, function () {
      finalizePower(panelRes, ppiStr);
    });
  }

  function finalizePower(panelRes, ppiStr) {
    var fw = '--';
    if (typeof webapis !== 'undefined' && webapis.productinfo) {
      try {
        if (webapis.productinfo.getFirmware) fw = webapis.productinfo.getFirmware();
      } catch (e) {}
    }

    var battInfo = 'AC Mains (No wattage API)';
    getProp('BATTERY', function (bat) {
      if (bat && typeof bat.level === 'number') {
        battInfo = Math.round(bat.level * 100) + '% ' + (bat.isCharging ? 'Charging' : 'On Battery');
      }
      renderPwrKv();
    }, function () {
      renderPwrKv();
    });

    function renderPwrKv() {
      document.getElementById('pwr-val').textContent = cachedLocalRest.PowerState === 'standby' ? 'Standby' : 'Active (ON)';
      setKv('pwr-kv', [
        ['Power Sensor', battInfo],
        ['Screen Resolution', cachedLocalRest.resolution || panelRes],
        ['Pixel Density', ppiStr],
        ['Firmware', fw]
      ]);
      setKv('hw-kv', [
        ['Model', cachedLocalRest.modelName || '--'],
        ['Board / Platform', cachedLocalRest.model || '--'],
        ['Wi-Fi MAC', cachedLocalRest.wifiMac || document.getElementById('net-kv').dataset.mac || '--'],
        ['Tizen Runtime', navigator.userAgent.match(/Chrome\/[\d.]+/) ? navigator.userAgent.match(/Chrome\/[\d.]+/)[0] : 'Tizen Web']
      ]);
      document.getElementById('hdr-sub').textContent =
        (cachedLocalRest.name || 'Samsung Smart TV') + ' · LAN ' + (cachedLocalRest.ip || 'TV Localhost');
    }
  }

  function sampleStorage() {
    getProp('STORAGE', function (st) {
      var units = Array.isArray(st) ? st : (st && Array.isArray(st.units) ? st.units : []);
      var box = document.getElementById('stor-list');
      if (!units.length) {
        document.getElementById('stor-summary').textContent = 'Unavailable';
        box.innerHTML = '<div class="stor-item"><div class="stor-top"><span>Storage</span><span>Not exposed</span></div></div>';
        return;
      }
      var totalAll = 0;
      var availAll = 0;
      box.innerHTML = units.slice(0, 3).map(function (u) {
        var cap = u.capacity || 0;
        var free = u.availableCapacity !== undefined ? u.availableCapacity : (u.availCapacity || 0);
        var used = Math.max(0, cap - free);
        var pct = cap > 0 ? Math.round((used / cap) * 100) : 0;
        totalAll += cap;
        availAll += free;
        return '<div class="stor-item">' +
          '<div class="stor-top"><span>' + esc(u.type || 'Internal') + '</span><span>' + fmtBytes(used) + ' used / ' + fmtBytes(cap) + ' (' + pct + '%)</span></div>' +
          '<div class="bar-track" style="margin-bottom:0;"><div class="bar-fill sky" style="width:' + pct + '%;"></div></div>' +
          '</div>';
      }).join('');
      document.getElementById('stor-summary').textContent = fmtBytes(availAll) + ' free of ' + fmtBytes(totalAll);
    }, function (msg) {
      document.getElementById('stor-summary').textContent = msg;
    });
  }

  function sampleApps() {
    var box = document.getElementById('apps-list');
    if (typeof tizen === 'undefined' || !tizen.application) {
      document.getElementById('apps-summary').textContent = 'Browser preview';
      box.innerHTML = '<div class="app-chip"><div class="aname"><span>TV Monitor</span></div><div class="aid">tVMon1t0R1.TVMonitor</div></div>';
      return;
    }
    if (!cachedAppsInfo.length && tizen.application.getAppsInfo) {
      try {
        tizen.application.getAppsInfo(function (infos) {
          cachedAppsInfo = infos || [];
          cachedAppsInfo.forEach(function (a) { appNameMap[a.id] = a.name || a.id; });
          loadRunning(cachedAppsInfo.length);
        }, function () { loadRunning('--'); });
        return;
      } catch (e) {}
    }
    loadRunning(cachedAppsInfo.length || '--');

    function loadRunning(totalCount) {
      try {
        tizen.application.getAppsContext(function (ctxs) {
          var counts = { preload: 0, parasite: 0, core: 0 };
          var enriched = ctxs.map(function (c) {
            var info = classifyContext(c.appId);
            counts[info.role]++;
            return { id: c.id, appId: c.appId, name: friendlyAppName(c.appId), role: info.role, label: info.label };
          });
          var order = { preload: 0, parasite: 1, core: 2 };
          enriched.sort(function (a, b) {
            if (order[a.role] !== order[b.role]) return order[a.role] - order[b.role];
            return a.name.localeCompare(b.name);
          });

          document.getElementById('apps-summary').textContent =
            ctxs.length + ' running · ' + totalCount + ' installed';

          var summaryHtml =
            '<div class="app-summary-bar">' +
              '<span>Preloaded Streaming: ' + counts.preload + '</span>' +
              '<span>Background Daemons: ' + counts.parasite + '</span>' +
              '<span>Core TV OS: ' + counts.core + '</span>' +
            '</div>';

          var chipsHtml = enriched.slice(0, 8).map(function (item) {
            return '<div class="app-chip ' + item.role + '">' +
              '<div class="aname"><span>' + esc(item.name) + '</span><span class="tag ' + item.role + '">' + item.label + '</span></div>' +
              '<div class="aid">PID ' + esc(item.id) + ' · ' + esc(item.appId) + '</div>' +
            '</div>';
          }).join('');

          box.innerHTML = summaryHtml + chipsHtml;
        }, function (err) {
          document.getElementById('apps-summary').textContent = totalCount + ' installed';
          box.innerHTML = '<div class="app-chip"><div class="aname"><span>Running list restricted</span></div><div class="aid">' + esc(err && err.message) + '</div></div>';
        });
      } catch (e) {
        document.getElementById('apps-summary').textContent = totalCount + ' installed';
      }
    }
  }

  function pollAll(forceSlow) {
    updateClock();
    sampleCpu();
    sampleMemory();
    sampleNetwork();
    if (forceSlow || tickCount % 5 === 0) {
      samplePowerAndHardware();
      sampleStorage();
      sampleApps();
    }
    tickCount++;
  }

  function startPolling() {
    clearInterval(pollTimer);
    pollAll(true);
    pollTimer = setInterval(function () {
      if (!paused) pollAll(false);
    }, 2000);
  }

  function exitApp() {
    if (typeof tizen !== 'undefined' && tizen.application) {
      try {
        tizen.application.launch('mH0m3L4unC.MinimalHome', function () {}, function () {
          try { tizen.application.getCurrentApplication().exit(); } catch (e) {}
        });
        return;
      } catch (e) {}
      try { tizen.application.getCurrentApplication().exit(); } catch (e2) {}
    }
  }

  btns[0].addEventListener('click', function () { setFocus(0); runSpeedTest(); });
  btns[1].addEventListener('click', function () {
    setFocus(1);
    paused = !paused;
    btns[1].textContent = paused ? 'Resume' : 'Pause';
    document.getElementById('live-dot').className = 'live-dot' + (paused ? ' paused' : '');
    showToast(paused ? 'Live polling paused' : 'Live polling resumed');
  });
  btns[2].addEventListener('click', function () { setFocus(2); pollAll(true); showToast('Refreshed telemetry'); });
  btns[3].addEventListener('click', function () { setFocus(3); exitApp(); });

  document.addEventListener('keydown', function (e) {
    var k = e.keyCode;
    if (k === 10009 || k === 27 || k === 8) { e.preventDefault(); exitApp(); return; }
    if (k === 37) { e.preventDefault(); setFocus(focusIdx - 1); return; }
    if (k === 39) { e.preventDefault(); setFocus(focusIdx + 1); return; }
    if (k === 13) { e.preventDefault(); btns[focusIdx].click(); }
  });

  scaleStage();
  window.addEventListener('resize', scaleStage);
  fetchLocalTvInfo(function () { pollAll(true); });
  startPolling();
})();
