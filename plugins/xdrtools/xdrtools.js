/*
 * xdrtools — barra de sintonía rápida para OpenWebRX+ (plugin oficial)
 * Añade: frecuencia editable, pasos rápidos, zoom rápido, presets y S-meter grande.
 * No modifica archivos del paquete: se carga vía plugins/receiver/init.js
 */
(function () {
  'use strict';

  var PRESETS = [
    { label: 'FM 98.0',     f: 98000000,   m: 'wfm' },
    { label: 'Aire 120',    f: 120000000,  m: 'am'  },
    { label: 'Marino 156.8',f: 156800000,  m: 'nfm' },
    { label: 'Clima 162.55',f: 162550000,  m: 'nfm' },
    { label: '2m 145.5',    f: 145500000,  m: 'nfm' },
    { label: '70cm 438.5',  f: 438500000,  m: 'nfm' },
    { label: 'PMR 446.0',   f: 446006250,  m: 'nfm' },
    { label: 'ISM 433.92',  f: 433920000,  m: 'nfm' },
    { label: 'ADSB 1090',   f: 1090000000, m: 'am'  }
  ];

  var toastTimer = null;

  function byId(id) { return document.getElementById(id); }

  function wsAlive() {
    try { return (typeof ws !== 'undefined') && ws && ws.readyState === 1; }
    catch (e) { return false; }
  }

  function send(obj) {
    if (!wsAlive()) return false;
    try { ws.send(JSON.stringify(obj)); return true; } catch (e) { return false; }
  }

  function magicKey() {
    try {
      var k = UI.getDemodulatorPanel().getMagicKey();
      if (k) return k;
    } catch (e) {}
    // El servidor exige la clave por defecto si no se envió otra por hash (#key=...)
    return 'memagic';
  }

  function getDemod() {
    try { return UI.getDemodulator(); } catch (e) { return null; }
  }

  function fmt(hz) {
    if (!(hz > 0)) return '--.------ MHz';
    var s = (hz / 1e6).toFixed(6).split('.');
    var dec = (s[1] || '000000');
    return s[0] + '.' + dec.substr(0, 3) + ' ' + dec.substr(3, 3) + ' MHz';
  }

  function toast(msg) {
    var el = byId('xdrtools-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'xdrtools-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.style.opacity = '0'; }, 2600);
  }

  function updateFreq() {
    var el = byId('xdrtools-freq');
    if (!el) return;
    var f = 0;
    try { f = UI.getFrequency(); } catch (e) { f = 0; }
    el.textContent = fmt(f);
  }

  function updateMeter() {
    var dbEl = byId('openwebrx-smeter-db');
    var fill = byId('xdrtools-meterfill');
    var lbl = byId('xdrtools-db');
    if (!dbEl) return;
    var txt = (dbEl.textContent || '').trim();
    if (lbl) lbl.textContent = txt || '-- dB';
    var val = parseFloat(txt);
    if (fill && !isNaN(val)) {
      var pct = (val + 120) / 120;               // -120..0 dB -> 0..1
      pct = Math.max(0, Math.min(1, pct));
      fill.style.width = (pct * 100).toFixed(1) + '%';
      fill.style.background = val > -20 ? 'linear-gradient(90deg,#8a6a00,#ffcc00)'
                            : val > -60 ? 'linear-gradient(90deg,#1c7c3a,#43d17a)'
                                        : 'linear-gradient(90deg,#0b4f7a,#2aa9e0)';
    }
  }

  function tuneTo(hz, retry) {
    hz = Math.round(hz);
    if (!(hz > 0)) return;
    retry = retry || 0;

    if (!wsAlive()) {
      if (retry < 8) setTimeout(function () { tuneTo(hz, retry + 1); }, 700);
      else toast('Sin conexión con el receptor. Recarga la página.');
      return;
    }

    var demod = getDemod();
    if (!demod) {
      // No hay banda/SDR activo: intenta arrancar el perfil seleccionado y reintenta.
      try { sdr_profile_changed(); } catch (e) {}
      if (retry < 8) setTimeout(function () { tuneTo(hz, retry + 1); }, 900);
      else toast('Selecciona una banda en el panel derecho y vuelve a intentar.');
      return;
    }

    // ¿La frecuencia cae dentro del ancho de banda ya sintonizado?
    // Entonces basta un offset local (sin reiniciar la SDR).
    var cf = 0, bw = 0;
    try { cf = center_freq; } catch (e) {}
    try { bw = bandwidth; } catch (e) {}
    if (cf > 0 && bw > 0 && Math.abs(hz - cf) < bw * 0.48) {
      try { UI.setFrequency(hz, false); } catch (e) {}
      try { UI.toggleScanner(false); } catch (e) {}
      updateFreq();
      return;
    }

    // Fuera de banda: recentrar la SDR en el objetivo (offset 0 al llegar
    // la nueva config) y asentar la sintonía exacta tras el reinicio.
    send({ type: 'setfrequency', params: { frequency: hz, key: magicKey() } });
    try { demod.set_offset_frequency(0); } catch (e) {}
    try { UI.toggleScanner(false); } catch (e) {}
    updateFreq();
    settleTune(hz);
  }

  var settleTimer = null;

  // Tras un recentrado, el servidor reinicia el demodulador reaplicando
  // start_offset_freq (start_freq - center_freq), lo que puede desplazar
  // la sintonía. Corregimos hasta que UI.getFrequency() == objetivo.
  function settleTune(hz) {
    clearInterval(settleTimer);
    var tries = 0;
    settleTimer = setInterval(function () {
      tries++;
      var ok = false;
      try {
        if (Math.abs(UI.getFrequency() - hz) < 1) {
          ok = true;
        } else {
          UI.setFrequency(hz, false);
          if (Math.abs(UI.getFrequency() - hz) < 1) ok = true;
        }
      } catch (e) {}
      updateFreq();
      if (ok || tries > 40) { clearInterval(settleTimer); settleTimer = null; }
    }, 150);
  }

  function applyPreset(p) {
    if (p.m) { try { UI.setModulation(p.m); } catch (e) {} }
    tuneTo(p.f, 0);
  }

  function promptFreq() {
    var cur = 0;
    try { cur = UI.getFrequency(); } catch (e) {}
    var def = cur > 0 ? (cur / 1e6).toFixed(6) : '';
    var v = window.prompt('Frecuencia en MHz (ej. 145.500) o en Hz (ej. 145500000):', def);
    if (v == null) return;
    v = v.trim().replace(/\s+/g, '').replace(',', '.');
    if (!v) return;
    var num = parseFloat(v);
    if (isNaN(num) || num <= 0) return;
    var hz = (num < 100000) ? Math.round(num * 1e6) : Math.round(num);
    tuneTo(hz, 0);
  }

  function setStep(hz) {
    var sel = byId('openwebrx-tuning-step-listbox');
    if (sel) sel.value = String(hz);
    try { tuning_step_changed(); } catch (e) {}
    highlightSteps(hz);
  }

  function highlightSteps(active) {
    var cur = active;
    if (cur == null) { try { cur = tuning_step; } catch (e) { cur = 1; } }
    var btns = document.querySelectorAll('#xdrtools-bar .xdt-step');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('active', parseInt(btns[i].dataset.xdtStep, 10) === cur);
    }
  }

  function doZoom(kind) {
    try {
      if (kind === 'in') zoomInOneStep();
      else if (kind === 'out') zoomOutOneStep();
      else if (kind === 'fit') zoom_set(0);
    } catch (e) {}
  }

  function toggleCollapse() {
    var body = byId('xdrtools-body');
    var btn = byId('xdrtools-toggle');
    if (!body) return;
    var hidden = body.style.display === 'none';
    body.style.display = hidden ? 'flex' : 'none';
    if (btn) btn.textContent = hidden ? '▾' : '▴';
    try { localStorage.setItem('xdrtools_hidden', hidden ? '0' : '1'); } catch (e) {}
  }

  function build() {
    if (byId('xdrtools-bar')) return;

    var bar = document.createElement('div');
    bar.id = 'xdrtools-bar';
    bar.innerHTML = [
      '<button id="xdrtools-toggle" title="Mostrar/ocultar barra">▾</button>',
      '<div id="xdrtools-body">',
        '<div class="xdt-group">',
          '<div id="xdrtools-freq" class="xdt-freq" title="Clic para escribir una frecuencia">--.------ MHz</div>',
          '<button class="xdt-btn" data-xdt-tune="-1" title="Bajar un paso">◀</button>',
          '<button class="xdt-btn" data-xdt-tune="1" title="Subir un paso">▶</button>',
        '</div>',
        '<div class="xdt-group">',
          '<span class="xdt-lbl">Paso</span>',
          '<button class="xdt-btn xdt-step" data-xdt-step="1000" title="Paso 1 kHz">1k</button>',
          '<button class="xdt-btn xdt-step" data-xdt-step="5000" title="Paso 5 kHz">5k</button>',
          '<button class="xdt-btn xdt-step" data-xdt-step="12500" title="Paso 12.5 kHz">12.5k</button>',
          '<button class="xdt-btn xdt-step" data-xdt-step="25000" title="Paso 25 kHz">25k</button>',
        '</div>',
        '<div class="xdt-group">',
          '<span class="xdt-lbl">Zoom</span>',
          '<button class="xdt-btn" data-xdt-zoom="out" title="Alejar">−</button>',
          '<button class="xdt-btn" data-xdt-zoom="in" title="Acercar">+</button>',
          '<button class="xdt-btn" data-xdt-zoom="fit" title="Ver todo">⤢</button>',
        '</div>',
        '<div class="xdt-group xdt-meter">',
          '<div class="xdt-meterbar"><div id="xdrtools-meterfill"></div></div>',
          '<span id="xdrtools-db">-- dB</span>',
        '</div>',
        '<div class="xdt-presets" id="xdrtools-presets"></div>',
      '</div>'
    ].join('');
    document.body.appendChild(bar);

    // Presets
    var box = byId('xdrtools-presets');
    PRESETS.forEach(function (p) {
      var b = document.createElement('button');
      b.className = 'xdt-btn xdt-preset';
      b.textContent = p.label;
      b.title = 'Ir a ' + p.label + ' (' + fmt(p.f) + ')';
      b.addEventListener('click', function () { applyPreset(p); });
      box.appendChild(b);
    });

    // Acceso directo a la interfaz estilo SDR#
    var link = document.createElement('a');
    link.className = 'xdt-btn xdt-preset';
    link.href = '/static/sdrsharp.html';
    link.target = '_blank';
    link.textContent = 'SDR# Web ↗';
    link.title = 'Abrir la interfaz estilo SDRSharp en una pestaña nueva';
    link.style.textDecoration = 'none';
    link.style.display = 'inline-block';
    box.appendChild(link);

    // Delegación de clics
    bar.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t) return;
      if (t.id === 'xdrtools-toggle') { toggleCollapse(); return; }
      if (t.id === 'xdrtools-freq') { promptFreq(); return; }
      var d = t.dataset || {};
      if (d.xdtTune) { try { tuneBySteps(parseInt(d.xdtTune, 10)); } catch (e) {} updateFreq(); return; }
      if (d.xdtStep) { setStep(parseInt(d.xdtStep, 10)); return; }
      if (d.xdtZoom) { doZoom(d.xdtZoom); return; }
    });

    // Estado de colapso guardado
    try {
      if (localStorage.getItem('xdrtools_hidden') === '1') {
        byId('xdrtools-body').style.display = 'none';
        byId('xdrtools-toggle').textContent = '▴';
      }
    } catch (e) {}

    // Refrescos periódicos (frecuencia + S-meter espejo del original)
    setInterval(updateFreq, 200);
    setInterval(updateMeter, 150);
    updateFreq();
    updateMeter();
    highlightSteps(null);
  }

  // Registro del plugin en el sistema de OpenWebRX+
  Plugins.xdrtools = Plugins.xdrtools || {};
  Plugins.xdrtools._version = 1.0;
  Plugins.xdrtools.init = function () {
    try { build(); }
    catch (e) { console.error('xdrtools:', e); return false; }
    return true;
  };
})();
