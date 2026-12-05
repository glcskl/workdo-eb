/* WorkDo / ЭБ · волна 2 — reveal-анимации, счётчики-бары и 3D-карта выручки */
(function () {
  'use strict';

  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  /* ─────────────────────────  Header / nav  ───────────────────────── */

  function initChrome() {
    var header = $('#siteHeader');
    var progress = $('#scrollProgress');
    var nav = $('#nav');
    var toggle = $('#menuToggle');

    function onScroll() {
      var y = window.scrollY || window.pageYOffset;
      if (header) header.classList.toggle('is-scrolled', y > 10);
      var h = document.documentElement.scrollHeight - window.innerHeight;
      if (progress) progress.style.transform = 'scaleX(' + (h > 0 ? y / h : 0) + ')';
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    if (toggle && nav) {
      toggle.addEventListener('click', function () {
        var open = nav.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      nav.addEventListener('click', function (e) {
        if (e.target.tagName === 'A') {
          nav.classList.remove('is-open');
          toggle.setAttribute('aria-expanded', 'false');
        }
      });
    }

    var links = nav ? $$('#nav a') : [];
    var byId = {};
    links.forEach(function (a) {
      var href = a.getAttribute('href');
      if (href && href.charAt(0) === '#') byId[href.slice(1)] = a;
    });
    function navKey(id) {
      if (byId[id]) return id;
      if (/^(tema|vigirs|kp)/.test(id)) return 'wave1';
      if (/^lab/.test(id)) return 'wave2';
      return null;
    }
    var tracked = [];
    $$('main section[id]').forEach(function (s) {
      var key = navKey(s.id);
      if (key && byId[key]) tracked.push({ el: s, link: byId[key] });
    });
    function setActive() {
      var threshold = (window.innerHeight || 0) * 0.35;
      var current = null;
      tracked.forEach(function (t) {
        if (t.el.getBoundingClientRect().top <= threshold) current = t;
      });
      links.forEach(function (a) { a.classList.remove('is-active'); });
      if (current) current.link.classList.add('is-active');
    }
    window.addEventListener('scroll', setActive, { passive: true });
    window.addEventListener('resize', setActive, { passive: true });
    setTimeout(setActive, 300);

    /* Страховка для сред, где scroll-событие не доставляется. */
    var navStarted = Date.now();
    var navPump = setInterval(function () {
      if (Date.now() - navStarted > 180000) { clearInterval(navPump); return; }
      if (document.visibilityState !== 'hidden') setActive();
    }, 600);
  }

  /* ─────────────────────────  Reveal  ───────────────────────── */

  function initReveal() {
    var groups = [
      '.section-head',
      '.stats-grid',
      '.funnel-card',
      '.goals-grid',
      '.results-panel',
      '.map-card',
      '.city-grid',
      '.small-head',
      '.table-card',
      '.text-grid > *',
      '.swot-grid > *',
      '.avatar-grid > *',
      '.flow > *',
      '.tag-grid',
      '.verdict',
      '.final-grid > *',
      '.summary-grid > *',
      '.matrix',
      '.chart',
      '.chart-bars',
      '.wave-band',
      '.info-card',
      '.req-grid > *',
      '.pest-grid > *',
      '.bm-grid > *',
      '.split-grid > *',
      '.panel',
      '.calc-block',
      '.forces-list',
      '.notes-list',
      '.kp',
      '.material-card',
      '.scope-strip'
    ];

    var targets = [];
    function addTarget(el, delay) {
      if (!el || el.nodeType !== 1) return;
      if (targets.indexOf(el) !== -1) return;
      if (!el.hasAttribute('data-reveal')) el.setAttribute('data-reveal', '');
      if (delay != null) el.style.transitionDelay = delay;
      targets.push(el);
    }
    var gridSelectors = { '.stats-grid': 1, '.goals-grid': 1, '.city-grid': 1 };

    /* Все элементы, у которых data-reveal уже стоит в разметке (hero, шапки,
       карта, воронка, результаты), тоже должны получить класс .in. */
    $$('[data-reveal]').forEach(function (el) { addTarget(el); });

    groups.forEach(function (sel) {
      $$(sel).forEach(function (el) {
        if (gridSelectors[sel]) {
          Array.prototype.forEach.call(el.children, function (child, i) {
            if (child.nodeType !== 1) return;
            addTarget(child, Math.min(i * 55, 440) + 'ms');
          });
          return;
        }
        addTarget(el);
      });
    });

    if (!('IntersectionObserver' in window)) {
      targets.forEach(function (el) { el.classList.add('in'); });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0, rootMargin: '0px 0px -6% 0px' });

    function revealVisible() {
      var vh = window.innerHeight || document.documentElement.clientHeight;
      for (var i = targets.length - 1; i >= 0; i--) {
        var el = targets[i];
        if (el.classList.contains('in')) { targets.splice(i, 1); continue; }
        var rect = el.getBoundingClientRect();
        /* Раскрываем всё, что уже во вьюпорте или выше него: при переходе
           по якорю вниз страницы контент выше не должен остаться скрытым. */
        if (rect.top <= vh - 24) {
          el.classList.add('in');
          observer.unobserve(el);
          targets.splice(i, 1);
        }
      }
    }

    targets.forEach(function (el) {
      var rect = el.getBoundingClientRect();
      if (rect.top <= window.innerHeight + 40) el.classList.add('in');
      else observer.observe(el);
    });

    /* Страховка на случай, если IntersectionObserver не сработал
       (встроенный браузер, отключённые анимации, печать). */
    var lastRun = 0;
    var trailing = null;
    function onScrollReveal() {
      var now = Date.now();
      if (now - lastRun > 90) {
        lastRun = now;
        revealVisible();
      } else if (!trailing) {
        trailing = setTimeout(function () {
          trailing = null;
          lastRun = Date.now();
          revealVisible();
        }, 110);
      }
    }
    window.addEventListener('scroll', onScrollReveal, { passive: true });
    window.addEventListener('resize', onScrollReveal, { passive: true });
    window.addEventListener('load', onScrollReveal);
    setTimeout(onScrollReveal, 900);

    /* Периодическая проверка вьюпорта: страховка для браузеров и сценариев,
       где scroll-события приходят редко (переходы по якорям, встроенные
       браузеры, программный скролл). Отключается, когда всё раскрыто. */
    var pumpStarted = Date.now();
    var pump = setInterval(function () {
      if (!targets.length || Date.now() - pumpStarted > 120000) {
        clearInterval(pump);
        return;
      }
      if (document.visibilityState !== 'hidden') revealVisible();
    }, 350);

    /* старый bar-chart в lab2: переносим ширину в --w и анимируем */
    $$('.chart-bars .cb-fill').forEach(function (el) {
      var w = el.style.width;
      if (w) el.style.setProperty('--w', w);
      el.style.width = '';
    });
  }

  /* ─────────────────────────  Revenue map  ───────────────────────── */

  var REV_PER_CLIENT = 3672000 / 1650; // ≈ 2 225,45 BYN в год на клиента

  var CITIES = [
    ['Минск', 27.5590, 53.9006, 308],
    ['Гомель', 30.9931, 52.4412, 110],
    ['Гродно', 23.8258, 53.6694, 95],
    ['Витебск', 30.2049, 55.1904, 90],
    ['Брест', 23.7000, 52.0933, 85],
    ['Могилёв', 30.3325, 53.9000, 80],
    ['Бобруйск', 29.2214, 53.1384, 40],
    ['Барановичи', 26.0139, 53.1327, 30],
    ['Борисов', 28.5000, 54.2279, 26],
    ['Пинск', 26.0953, 52.1111, 24],
    ['Мозырь', 29.2455, 52.0495, 22],
    ['Солигорск', 27.5422, 52.7876, 20],
    ['Орша', 30.4212, 54.5138, 18],
    ['Новополоцк', 28.6606, 55.5318, 16],
    ['Лида', 25.2997, 53.8833, 14],
    ['Молодечно', 26.8500, 54.3167, 12],
    ['Москва', 37.6173, 55.7558, 260],
    ['Санкт-Петербург', 30.3351, 59.9343, 130],
    ['Смоленск', 32.0453, 54.7818, 40],
    ['Брянск', 34.3634, 53.2434, 35],
    ['Псков', 28.3496, 57.8194, 25],
    ['Калининград', 21.6174, 54.7104, 35],
    ['Тверь', 35.9176, 56.8587, 25],
    ['Калуга', 36.2612, 54.5138, 20],
    ['Орёл', 36.0639, 52.9651, 20],
    ['Курск', 36.1926, 51.7304, 25],
    ['Великий Новгород', 31.2755, 58.5213, 15],
    ['Мурманск', 33.0827, 68.9585, 15],
    ['Архангельск', 40.5506, 64.5393, 15]
  ].map(function (row) {
    return {
      name: row[0], lon: row[1], lat: row[2], clients: row[3],
      position: [row[1], row[2]],
      revenue: Math.round(row[3] * REV_PER_CLIENT),
      kind: 'city'
    };
  });

  var TOTAL_CLIENTS = CITIES.reduce(function (s, c) { return s + c.clients; }, 0);
  var TOTAL_REVENUE = CITIES.reduce(function (s, c) { return s + c.revenue; }, 0);

  var RELIEF_COLORS = [
    [1, 152, 189], [73, 227, 206], [216, 254, 181],
    [254, 237, 177], [254, 173, 84], [209, 55, 78]
  ];

  var MAP_HOME = { center: [32.5, 56.0], zoom: 4.55, pitch: 42, bearing: -24 };
  var CITY_CHARSET = Array.from(new Set(
    CITIES.map(function (c) { return c.name; }).join('') + ' -'
  ));

  function hash(seed) {
    var v = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return v - Math.floor(v);
  }

  function fmt(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }

  function fmtMoney(n) {
    return fmt(n) + ' BYN';
  }

  /* Точки-«население» вокруг города: детерминированный диск */
  function buildPoints(metric) {
    var points = [];
    CITIES.forEach(function (city, ci) {
      var n = Math.max(8, Math.min(180, Math.round(city.clients / 2)));
      var spread = 0.16 + Math.sqrt(city.clients) * 0.012;
      for (var i = 0; i < n; i++) {
        var a = hash(ci * 131 + i * 17.3) * Math.PI * 2;
        var r = Math.sqrt(hash(ci * 57.7 + i * 7.1)) * spread;
        points.push({
          position: [
            city.lon + Math.cos(a) * r * 1.25,
            city.lat + Math.sin(a) * r * 0.78
          ],
          city: city.name,
          clients: city.clients / n,
          revenue: city.revenue / n,
          weight: metric === 'revenue' ? city.revenue / n : city.clients / n
        });
      }
    });
    return points;
  }

  function basemapStyle() {
    function placeLabel(id, cls, size, color) {
      return {
        id: id,
        type: 'symbol',
        source: 'openmaptiles',
        'source-layer': 'place',
        filter: ['all',
          ['match', ['geometry-type'], ['Point', 'MultiPoint'], true, false],
          ['==', ['get', 'class'], cls]],
        layout: {
          'text-field': ['coalesce', ['get', 'name:ru'], ['get', 'name:nonlatin'], ['get', 'name:en'], ['get', 'name']],
          'text-font': ['Noto Sans Regular'],
          'text-size': size,
          'text-transform': 'uppercase'
        },
        paint: { 'text-color': color, 'text-halo-color': '#08090c', 'text-halo-width': 1.2 }
      };
    }

    return {
      version: 8,
      glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
      sources: {
        openmaptiles: { type: 'vector', url: 'https://tiles.openfreemap.org/backup_planet' }
      },
      layers: [
        { id: 'map-background', type: 'background', paint: { 'background-color': '#08090c' } },
        {
          id: 'map-water', type: 'fill', source: 'openmaptiles', 'source-layer': 'water',
          paint: { 'fill-color': '#0c1016', 'fill-opacity': 0.95 }
        },
        {
          id: 'map-country-borders', type: 'line', source: 'openmaptiles', 'source-layer': 'boundary',
          filter: ['==', ['get', 'admin_level'], 2],
          paint: {
            'line-color': '#4b5563', 'line-opacity': 0.55,
            'line-width': ['interpolate', ['linear'], ['zoom'], 2, 0.8, 6, 2]
          }
        },
        {
          id: 'map-region-borders', type: 'line', source: 'openmaptiles', 'source-layer': 'boundary',
          filter: ['==', ['get', 'admin_level'], 4],
          paint: {
            'line-color': '#303845', 'line-opacity': 0.4, 'line-dasharray': [2, 3],
            'line-width': ['interpolate', ['linear'], ['zoom'], 2, 0.5, 6, 1.4]
          }
        },
        placeLabel('map-country-labels', 'country', 11, '#8b93a1'),
        placeLabel('map-city-labels', 'city', 10, '#aab2c0')
      ]
    };
  }

  function buildLayers(mode) {
    var deck = window.deck;
    var layers = [];
    var points = buildPoints(mode === 'revenue' ? 'revenue' : 'clients');

    if (mode !== 'dots') {
      layers.push(new deck.HexagonLayer({
        id: 'revenue-hex',
        data: points,
        getPosition: function (d) { return d.position; },
        getColorWeight: function (d) {
          return mode === 'revenue' ? d.revenue : d.clients;
        },
        colorAggregation: 'SUM',
        getElevationWeight: function (d) { return d.clients; },
        elevationAggregation: 'SUM',
        elevationRange: [0, 3000],
        elevationScale: 25,
        radius: 15000,
        coverage: 0.7,
        upperPercentile: 100,
        colorRange: RELIEF_COLORS,
        extruded: true,
        pickable: true,
        gpuAggregation: false,
        material: { ambient: 0.64, diffuse: 0.6, shininess: 32, specularColor: [51, 51, 51] },
        transitions: { elevationScale: 1600, getFillColor: 600 }
      }));
    } else {
      layers.push(new deck.ScatterplotLayer({
        id: 'revenue-dots',
        data: points,
        getPosition: function (d) { return d.position; },
        getFillColor: function (d) {
          var t = Math.min(1, Math.log(1 + d.clients) / Math.log(6));
          return RELIEF_COLORS[Math.min(5, Math.floor(t * 6))];
        },
        getRadius: 1.6,
        radiusUnits: 'pixels',
        opacity: 0.85,
        pickable: true
      }));
    }

    layers.push(new deck.ScatterplotLayer({
      id: 'city-markers',
      data: CITIES,
      getPosition: function (d) { return d.position; },
      getFillColor: [94, 234, 212, 215],
      getLineColor: [13, 15, 19, 230],
      getRadius: function (d) { return 3.5 + Math.sqrt(d.clients) / 2; },
      radiusUnits: 'pixels',
      stroked: true,
      lineWidthUnits: 'pixels',
      getLineWidth: 1.4,
      pickable: true,
      autoHighlight: true,
      highlightColor: [255, 255, 255, 90]
    }));

    layers.push(new deck.TextLayer({
      id: 'city-labels',
      data: CITIES.filter(function (c) { return c.clients >= 80; }),
      getPosition: function (d) { return d.position; },
      getText: function (d) { return d.name; },
      getSize: 11.5,
      sizeUnits: 'pixels',
      getColor: [255, 255, 255, 230],
      getTextAnchor: 'middle',
      getAlignmentBaseline: 'top',
      getPixelOffset: [0, 13],
      fontFamily: 'Inter, Arial, sans-serif',
      fontWeight: 600,
      characterSet: CITY_CHARSET,
      background: true,
      getBackgroundColor: [13, 15, 19, 175],
      backgroundPadding: [5, 3, 5, 3],
      pickable: false
    }));

    return layers;
  }

  function mapTooltip(info) {
    var o = info.object;
    if (!o) return null;
    var style = {
      background: '#101318', color: '#fff', border: '1px solid rgba(255,255,255,.16)',
      borderRadius: '12px', padding: '10px 12px', boxShadow: '0 12px 32px rgba(0,0,0,.4)',
      maxWidth: '260px', fontFamily: 'Inter, sans-serif'
    };
    if (o.kind === 'city') {
      return {
        html: '<div style="font-size:12px;line-height:1.55">' +
          '<b style="font-size:13px">' + o.name + '</b><br>' +
          'Клиентов: <b>' + fmt(o.clients) + '</b><br>' +
          'Выручка подписки: <b>' + fmtMoney(o.revenue) + '</b></div>',
        style: style
      };
    }
    if (o.position && (o.clients !== undefined || o.revenue !== undefined)) {
      return {
        html: '<div style="font-size:12px;line-height:1.55">' +
          '<b style="font-size:13px">' + (o.city || 'Точка') + '</b><br>' +
          'Клиентов: <b>' + fmt(o.clients) + '</b><br>' +
          'Выручка: <b>' + fmtMoney(o.revenue) + '</b></div>',
        style: style
      };
    }
    if (o.points && o.points.length) {
      var clients = 0, revenue = 0, names = {};
      o.points.forEach(function (p) {
        clients += p.clients || 0;
        revenue += p.revenue || 0;
        if (p.city) names[p.city] = (names[p.city] || 0) + 1;
      });
      var top = Object.keys(names).sort(function (a, b) { return names[b] - names[a]; }).slice(0, 2).join(', ');
      return {
        html: '<div style="font-size:12px;line-height:1.55">' +
          '<b style="font-size:13px">' + (top || 'Гексагон выручки') + '</b><br>' +
          'Клиентов: <b>' + fmt(clients) + '</b><br>' +
          'Выручка: <b>' + fmtMoney(revenue) + '</b></div>',
        style: style
      };
    }
    return null;
  }

  function renderCityGrid() {
    var grid = $('#cityGrid');
    if (!grid) return;
    var list = CITIES.slice().sort(function (a, b) { return b.revenue - a.revenue; }).slice(0, 12);
    var max = list[0] ? list[0].revenue : 1;
    grid.innerHTML = list.map(function (c) {
      return '<article class="city-card">' +
        '<div class="city-card__name">' + c.name + '</div>' +
        '<div class="city-card__meta"><span>клиентов <b>' + fmt(c.clients) + '</b></span>' +
        '<span><b>' + fmt(c.revenue) + '</b> BYN</span></div>' +
        '<div class="city-card__bar"><i style="--w:' + Math.max(5, c.revenue / max * 100).toFixed(1) + '%"></i></div>' +
        '</article>';
    }).join('');
  }

  function initMap() {
    var canvas = $('#deckMap');
    var fallback = $('#mapFallback');
    var desc = $('#mapDescription');
    if (!canvas) return;

    if (desc) {
      desc.textContent = '1 650 клиентов и 3,67 млн BYN выручки подписки превращаются в 3D-рельеф: высота и цвет гексагонов — плотность выручки по 28 городам присутствия. Всего в базе 2028 года ' + fmt(TOTAL_CLIENTS) + ' клиентов и ' + fmt(TOTAL_REVENUE) + ' BYN подписки.';
    }

    renderCityGrid();

    var hasDeck = window.deck && window.deck.HexagonLayer && window.deck.ScatterplotLayer &&
      window.deck.TextLayer && window.deck.MapboxOverlay && window.deck.LightingEffect &&
      window.deck.AmbientLight && window.deck.PointLight;
    var hasGL = !!(window.WebGLRenderingContext && document.createElement('canvas').getContext('webgl'));

    if (!window.maplibregl || !hasDeck || !hasGL) {
      if (fallback) {
        fallback.hidden = false;
        fallback.textContent = 'Интерактивная 3D-карта недоступна в этом браузере (нет WebGL или не загрузились библиотеки). Все данные по городам — в карточках ниже.';
      }
      return;
    }

    try {
      var map = new window.maplibregl.Map({
        container: canvas,
        style: basemapStyle(),
        center: MAP_HOME.center,
        zoom: MAP_HOME.zoom,
        pitch: MAP_HOME.pitch,
        bearing: MAP_HOME.bearing,
        maxPitch: 65,
        minZoom: 2.2,
        maxZoom: 9,
        maxBounds: [[12, 40], [70, 75]],
        renderWorldCopies: false,
        attributionControl: true
      });
      map.once('load', function () { canvas.classList.add('is-ready'); });

      var mode = 'revenue';
      var overlay = new window.deck.MapboxOverlay({
        interleaved: false,
        layers: buildLayers(mode),
        getTooltip: mapTooltip,
        effects: [new window.deck.LightingEffect({
          ambientLight: new window.deck.AmbientLight({ color: [255, 255, 255], intensity: 1.1 }),
          pointLight: new window.deck.PointLight({ color: [255, 255, 255], intensity: 0.9, position: [37.6, 55.7, 60000] })
        })],
        onClick: function (info) {
          var o = info && info.object;
          if (!o || o.kind !== 'city') return;
          map.flyTo({
            center: o.position, zoom: Math.max(6, map.getZoom() + 1.2),
            pitch: MAP_HOME.pitch, bearing: MAP_HOME.bearing, duration: 900
          });
        }
      });
      map.addControl(overlay);

      function refresh() {
        overlay.setProps({ layers: buildLayers(mode) });
        var lmin = $('#legendMin');
        var lmax = $('#legendMax');
        if (lmin && lmax) {
          var word = mode === 'clients' ? 'клиентов' : 'выручки';
          lmin.textContent = 'меньше ' + word;
          lmax.textContent = 'больше ' + word;
        }
      }

      $$('#mapMetric button').forEach(function (btn) {
        btn.addEventListener('click', function () {
          mode = btn.dataset.metric || 'revenue';
          $$('#mapMetric button').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
          refresh();
        });
      });

      var zin = $('#mapZoomIn'), zout = $('#mapZoomOut'), zreset = $('#mapReset');
      if (zin) zin.addEventListener('click', function () { map.zoomIn({ duration: 350 }); });
      if (zout) zout.addEventListener('click', function () { map.zoomOut({ duration: 350 }); });
      if (zreset) zreset.addEventListener('click', function () {
        map.jumpTo({ center: MAP_HOME.center, zoom: MAP_HOME.zoom, pitch: MAP_HOME.pitch, bearing: MAP_HOME.bearing });
        refresh();
      });
    } catch (err) {
      if (fallback) {
        fallback.hidden = false;
        fallback.textContent = 'Не удалось отрисовать карту: ' + (err && err.message ? err.message : err) + '. Данные по городам — в карточках ниже.';
      }
    }
  }

  /* ─────────────────────────  Boot  ───────────────────────── */

  initChrome();
  initReveal();
  initMap();
})();
