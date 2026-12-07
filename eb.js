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

  }

  /* ─────────────────────────  Revenue map · 1:1 с эталоном WorkDoCustDev  ───────────────────────── */

  var MAP_GEO = window.WORKDO_MAP || { fill: [], border: [], pattern: { core: [], region: [] } };
  var MAP_DATA = MAP_GEO;

  /* Точные цвета и параметры рельефа из deck.gl hexagon-layer (эталон). */
  var RELIEF_COLORS = [
    [1, 152, 189], [73, 227, 206], [216, 254, 181],
    [254, 237, 177], [254, 173, 84], [209, 55, 78]
  ];
  var DOT_COLORS = RELIEF_COLORS;
  var CITY_CHARSET = Array.from(new Set(
    'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюя -'
  ));
  var MAP_HOME = { center: [47.75, 56.25], zoom: 5.2, pitch: 40.5, bearing: -27 };
  var EXAMPLE_RADIUS = 2000;
  var EXAMPLE_ELEVATION_SCALE = 50;

  /* Реальные данные WorkDo: 6 клиентов, тариф от 58 BYN/мес (1 740 ₽). */
  var REAL_CLIENTS = 6;
  var REAL_PRICE_BYN = 58;
  var REAL_MRR = REAL_CLIENTS * REAL_PRICE_BYN;

  /* Прогноз 2028: 28 городов, 1 650 клиентов, 3 672 000 BYN подписки. */
  var REV_PER_CLIENT = 3672000 / 1650;

  var CITIES = [
    ['Минск', 27.5590, 53.9006, 308],
    ['Гомель', 30.9931, 52.4412, 110],
    ['Гродно', 23.8258, 53.6694, 95],
    ['Витебск', 30.2049, 55.1904, 108],
    ['Брест', 23.7000, 52.0933, 85],
    ['Могилёв', 30.3325, 53.9000, 80],
    ['Бобруйск', 29.2214, 53.1384, 40],
    ['Барановичи', 26.0139, 53.1327, 30],
    ['Борисов', 28.5000, 54.2279, 26],
    ['Пинск', 26.0953, 52.1111, 24],
    ['Мозырь', 29.2455, 52.0495, 22],
    ['Солигорск', 27.5422, 52.7876, 20],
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
  /* Точная цифра финмодели: 1 650 клиентов × ARPU 2028 = 3 672 000 BYN. */
  var TOTAL_REVENUE = 3672000;

  var MAJOR_NAMES = CITIES.slice().sort(function (a, b) { return b.revenue - a.revenue; })
    .slice(0, 5).map(function (c) { return c.name; });
  var MAJOR_SET = new Set(MAJOR_NAMES);

  /* Города-ориентиры эталонной карты: нужны для силуэта рельефа и масштаба. */
  var MILLION_CITIES = [
    ['Москва', 37.6173, 55.7558], ['Санкт-Петербург', 30.3351, 59.9343],
    ['Новосибирск', 82.9357, 55.0084], ['Екатеринбург', 60.5975, 56.8389],
    ['Казань', 49.1064, 55.7963], ['Нижний Новгород', 44.0059, 56.3269],
    ['Челябинск', 61.4035, 55.1644], ['Самара', 50.1002, 53.1959],
    ['Омск', 73.3242, 54.9885], ['Ростов-на-Дону', 39.7231, 47.2357],
    ['Уфа', 55.9721, 54.7388], ['Красноярск', 92.8932, 56.0153],
    ['Воронеж', 39.1836, 51.6720], ['Пермь', 56.2265, 58.0105],
    ['Волгоград', 44.5133, 48.7080], ['Краснодар', 38.9760, 45.0355],
    ['Саратов', 46.0343, 51.5336], ['Тюмень', 65.5302, 57.1526],
    ['Тольятти', 49.4187, 53.5078], ['Ижевск', 53.1959, 56.8525],
    ['Барнаул', 83.7899, 53.3549], ['Ульяновск', 48.3143, 54.3146],
    ['Иркутск', 104.3050, 52.2864], ['Хабаровск', 135.0838, 48.4827],
    ['Владивосток', 131.8855, 43.1155], ['Якутск', 129.6755, 62.0355],
    ['Махачкала', 47.5028, 42.9764], ['Минск', 27.5590, 53.9006]
  ];

  var mapOverlay = null;
  var mapMode = 'relief';
  var heatCache = null;

  function hashNoise(a, b) {
    var value = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
    return value - Math.floor(value);
  }

  function fmt(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }

  function fmtMoney(n) {
    return fmt(n) + ' BYN';
  }

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function stampPattern(lines, lon, lat, regLon, regLat, coreLon, coreLat, weight, meta) {
    var pattern = MAP_DATA.pattern || { core: [], region: [] };
    (pattern.region || []).forEach(function (uv) {
      lines.push({
        position: [lon + uv[0] * regLon, lat + uv[1] * regLat],
        weight: weight,
        city: meta ? meta.name : null,
        clients: meta ? meta.clientsPerPoint : 0,
        revenue: meta ? meta.revenuePerPoint : 0,
        reference: !!(meta && meta.reference)
      });
    });
    (pattern.core || []).forEach(function (uv) {
      lines.push({
        position: [lon + uv[0] * coreLon, lat + uv[1] * coreLat],
        weight: weight,
        city: meta ? meta.name : null,
        clients: meta ? meta.clientsPerPoint : 0,
        revenue: meta ? meta.revenuePerPoint : 0,
        reference: !!(meta && meta.reference)
      });
    });
  }

  function cityData() {
    var known = new Set(CITIES.map(function (c) { return c.name; }));
    var regular = CITIES.filter(function (c) { return !MAJOR_SET.has(c.name); })
      .map(function (c) { return Object.assign({}, c, { kind: 'city', major: false }); });
    var major = CITIES.filter(function (c) { return MAJOR_SET.has(c.name); })
      .map(function (c) { return Object.assign({}, c, { kind: 'city', major: true }); });
    var million = MILLION_CITIES
      .filter(function (row) { return !known.has(row[0]); })
      .map(function (row) {
        return {
          name: row[0], lon: row[1], lat: row[2], position: [row[1], row[2]],
          kind: 'city', major: false, reference: true, clients: 0, revenue: 0
        };
      });
    return { regular: regular, major: major, million: million };
  }

  /* Рельеф: та же геометрия и тот же рисунок кластеров, что в эталоне.
     Вес точек нормирован на прогнозную выручку городов, поэтому высота
     и цвет гексагонов читаются как плотность выручки. */
  function buildHeatData() {
    var points = [];
    var add = function (lon, lat, weight, meta) {
      points.push({
        position: [lon, lat],
        weight: weight,
        city: meta ? meta.name : null,
        clients: meta ? meta.clientsPerPoint : 0,
        revenue: meta ? meta.revenuePerPoint : 0,
        reference: !!(meta && meta.reference)
      });
    };

    MAP_DATA.fill.forEach(function (d) {
      var scatter = hashNoise(d[0] + 4.7, d[1] + 9.1);
      if (scatter > 0.08) return;
      add(d[0], d[1], 0.05, null);
      add(
        d[0] + (hashNoise(d[1], d[0]) - 0.5) * 0.05,
        d[1] + (hashNoise(d[0], d[1]) - 0.5) * 0.03,
        0.05, null
      );
    });
    MAP_DATA.border.forEach(function (d) {
      if (hashNoise(d[1] + 2.2, d[0] + 5.5) > 0.06) return;
      add(d[0], d[1], 0.05, null);
      add(
        d[0] + (hashNoise(d[0], d[1]) - 0.5) * 0.04,
        d[1] + (hashNoise(d[1], d[0]) - 0.5) * 0.025,
        0.05, null
      );
    });

    var pattern = MAP_DATA.pattern || { core: [], region: [] };
    var patternPoints = (pattern.region || []).length + (pattern.core || []).length;
    var TOTAL_HEAT = 56000;
    var major = cityData().major;
    var regular = cityData().regular;
    var ours = regular.concat(major);

    ours.forEach(function (city, ci) {
      var cityWeight = TOTAL_HEAT * (city.revenue / TOTAL_REVENUE);
      var perPoint = cityWeight / (patternPoints + 55);
      var meta = {
        name: city.name,
        clientsPerPoint: city.clients / (patternPoints + 55),
        revenuePerPoint: city.revenue / (patternPoints + 55),
        reference: false
      };
      for (var i = 0; i < 55; i++) {
        var angle = hashNoise(i + ci * 17, 3.3) * Math.PI * 2;
        var distance = Math.pow(hashNoise(i * 3, ci + 7), 1.4) * 0.1;
        add(
          city.lon + Math.cos(angle) * distance,
          city.lat + Math.sin(angle) * distance * 0.7,
          perPoint, meta
        );
      }
      stampPattern(points, city.lon, city.lat, 3.0, 1.8, 0.6, 0.35, perPoint, meta);
    });

    /* Города вне географии выручки дают мягкий силуэт страны, как в эталоне. */
    cityData().million.forEach(function (city) {
      stampPattern(points, city.lon, city.lat, 3.0, 1.8, 0.6, 0.35, 0.3, {
        name: city.name, clientsPerPoint: 0, revenuePerPoint: 0, reference: true
      });
    });

    return points;
  }

  function heatData() {
    if (!heatCache) heatCache = buildHeatData();
    return heatCache;
  }

  function buildLighting() {
    var deck = window.deck;
    return new deck.LightingEffect({
      ambientLight: new deck.AmbientLight({ color: [255, 255, 255], intensity: 1 }),
      pointLight1: new deck.PointLight({ color: [255, 255, 255], intensity: 0.8, position: [37.6173, 55.7558, 80000] }),
      pointLight2: new deck.PointLight({ color: [255, 255, 255], intensity: 0.8, position: [135.0838, 48.4827, 8000] })
    });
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

  function dotLayers(mode) {
    var deck = window.deck;
    var data = cityData();
    var regular = data.regular, major = data.major, million = data.million;
    var relief = mode === 'relief';
    var layers = [];

    if (mode === 'dots') {
      layers.push(
        new deck.ScatterplotLayer({
          id: 'dotmap-territory',
          data: MAP_DATA.fill,
          getPosition: function (d) { return [d[0], d[1]]; },
          getFillColor: function (d) { return DOT_COLORS[d[2]] || DOT_COLORS[0]; },
          getRadius: 1.15,
          radiusUnits: 'pixels',
          opacity: 0.82,
          pickable: false
        }),
        new deck.ScatterplotLayer({
          id: 'dotmap-borders',
          data: MAP_DATA.border,
          getPosition: function (d) { return [d[0], d[1]]; },
          getFillColor: function (d) { return DOT_COLORS[d[2]] || DOT_COLORS[2]; },
          getRadius: 1.5,
          radiusUnits: 'pixels',
          opacity: 1,
          pickable: false
        })
      );
    }

    if (relief) {
      layers.push(new deck.HexagonLayer({
        id: 'dotmap-relief',
        data: heatData(),
        getPosition: function (d) { return d.position; },
        getColorWeight: function (d) { return d.weight; },
        colorAggregation: 'SUM',
        getElevationWeight: function (d) { return d.weight; },
        elevationAggregation: 'SUM',
        elevationRange: [0, 3000],
        elevationScale: EXAMPLE_ELEVATION_SCALE,
        radius: EXAMPLE_RADIUS,
        coverage: 0.7,
        upperPercentile: 100,
        colorRange: RELIEF_COLORS,
        extruded: true,
        pickable: true,
        gpuAggregation: false,
        material: {
          ambient: 0.64, diffuse: 0.6, shininess: 32, specularColor: [51, 51, 51]
        },
        transitions: { elevationScale: 2000 }
      }));
    }

    layers.push(
      new deck.ScatterplotLayer({
        id: 'dotmap-halos',
        data: major,
        getPosition: function (d) { return d.position; },
        getFillColor: [94, 234, 212, 38],
        getLineColor: [94, 234, 212, 130],
        getRadius: 18,
        radiusUnits: 'pixels',
        stroked: true,
        lineWidthUnits: 'pixels',
        getLineWidth: 1,
        pickable: false
      }),
      new deck.ScatterplotLayer({
        id: 'dotmap-cities',
        data: regular.concat(major, million),
        getPosition: function (d) { return d.position; },
        getFillColor: function (d) {
          return d.major ? [94, 234, 212] : d.reference ? [216, 254, 181] : [73, 227, 206];
        },
        getLineColor: [13, 15, 19, 230],
        getRadius: function (d) { return d.major ? 9 : d.reference ? 6 : 4.5; },
        radiusUnits: 'pixels',
        stroked: true,
        lineWidthUnits: 'pixels',
        getLineWidth: 1.5,
        pickable: true,
        autoHighlight: true,
        highlightColor: [255, 255, 255, 80]
      }),
      new deck.TextLayer({
        id: 'dotmap-labels',
        data: major,
        getPosition: function (d) { return d.position; },
        getText: function (d) { return d.name; },
        getSize: 12,
        sizeUnits: 'pixels',
        getColor: [255, 255, 255, 235],
        getTextAnchor: 'middle',
        getAlignmentBaseline: 'top',
        getPixelOffset: [0, 14],
        fontFamily: 'Inter, Arial, sans-serif',
        fontWeight: 600,
        characterSet: CITY_CHARSET,
        background: true,
        getBackgroundColor: [13, 15, 19, 185],
        backgroundPadding: [5, 3, 5, 3],
        pickable: false
      })
    );

    return layers;
  }

  function mapTooltip(info) {
    var object = info.object;
    if (!object) return null;
    var style = {
      background: '#101318', color: '#fff', border: '1px solid rgba(255,255,255,.16)',
      borderRadius: '12px', padding: '10px 12px', boxShadow: '0 12px 32px rgba(0,0,0,.4)',
      maxWidth: '260px'
    };

    if (object.kind === 'city') {
      var stats = object.reference
        ? 'Город-ориентир · вне географии выручки'
        : 'Клиентов: <b>' + fmt(object.clients) + '</b><br>Выручка подписки: <b>' + fmtMoney(object.revenue) + '</b>';
      return {
        html: '<div style="font-family:Inter,sans-serif;font-size:12px;line-height:1.55">' +
          '<b style="font-size:13px">' + esc(object.name) + '</b><br>' + stats + '</div>',
        style: style
      };
    }

    if (object.points && object.points.length) {
      var clients = 0, revenue = 0, byCity = {};
      object.points.forEach(function (p) {
        clients += p.clients || 0;
        revenue += p.revenue || 0;
        if (p.city) byCity[p.city] = (byCity[p.city] || 0) + (p.revenue || 1);
      });
      var top = Object.keys(byCity).sort(function (a, b) { return byCity[b] - byCity[a]; })[0];
      if (revenue > 0) {
        return {
          html: '<div style="font-family:Inter,sans-serif;font-size:12px;line-height:1.55">' +
            '<b style="font-size:13px">' + esc(top || 'Гексагон выручки') + '</b><br>' +
            'Клиентов: <b>' + fmt(clients) + '</b><br>' +
            'Выручка: <b>' + fmtMoney(revenue) + '</b></div>',
          style: style
        };
      }
      return {
        html: '<div style="font-family:Inter,sans-serif;font-size:12px;line-height:1.55">' +
          '<b style="font-size:13px">Рыночный рельеф</b><br>' +
          (top ? 'Город-ориентир: <b>' + esc(top) + '</b><br>' : '') +
          '<span style="opacity:.65">Вне географии выручки WorkDo</span></div>',
        style: style
      };
    }

    return null;
  }

  function renderCityGrid() {
    var grid = $('#cityGrid');
    if (!grid) return;
    var list = CITIES.slice().sort(function (a, b) { return b.revenue - a.revenue; });
    var max = list[0] ? list[0].revenue : 1;
    grid.innerHTML = list.map(function (city) {
      return '<article class="city-card" data-reveal>' +
        '<div class="city-card__name">' + esc(city.name) + '</div>' +
        '<div class="city-card__meta"><span>клиентов <b>' + fmt(city.clients) + '</b></span>' +
        '<span><b>' + fmt(city.revenue) + '</b> BYN</span></div>' +
        '<div class="city-card__bar"><i style="--w:' + Math.max(4, city.revenue / max * 100).toFixed(1) + '%"></i></div>' +
        '</article>';
    }).join('');
  }

  function initMap() {
    var canvas = $('#deckMap');
    var fallback = $('#mapFallback');
    var desc = $('#mapDescription');
    var hint = $('#mapHint');
    if (!canvas) return;

    if (desc) {
      desc.textContent = fmt(TOTAL_CLIENTS) + ' клиентов и ' + fmtMoney(TOTAL_REVENUE) +
        ' выручки подписки к 2028 году — 28 городов присутствия. Сейчас у WorkDo ' +
        REAL_CLIENTS + ' клиентов и ' + fmt(REAL_MRR) + ' BYN/мес по тарифу ' +
        REAL_PRICE_BYN + ' BYN. Высота и цвет гексагонов — плотность выручки.';
    }
    if (hint) {
      var touch = window.matchMedia('(pointer: coarse)').matches;
      hint.textContent = touch
        ? 'Параметры рельефа deck.gl применены ко всей карте. Нажмите на город, чтобы приблизить. Карту можно тянуть одним пальцем, масштаб — двумя.'
        : 'Параметры рельефа deck.gl применены ко всей карте. Кликните по городу, чтобы приблизить. Зажмите Shift и потяните, чтобы повернуть карту.';
    }

    renderCityGrid();

    var hasDeck = window.deck && window.deck.ScatterplotLayer && window.deck.TextLayer &&
      window.deck.HexagonLayer && window.deck.LightingEffect && window.deck.AmbientLight &&
      window.deck.PointLight && window.deck.MapboxOverlay;
    var hasGL = !!(window.WebGLRenderingContext && document.createElement('canvas').getContext('webgl'));

    if (!window.maplibregl || !hasDeck || !hasGL) {
      if (fallback) {
        fallback.hidden = false;
        fallback.textContent = 'Интерактивная карта недоступна в этом браузере (нет WebGL или не загрузились библиотеки). Все данные по городам — в карточках ниже.';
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
        minZoom: 1.5,
        maxZoom: 8,
        maxBounds: [[19, 41], [180, 78]],
        renderWorldCopies: false,
        attributionControl: true
      });
      map.once('load', function () { canvas.classList.add('is-ready'); });

      var refresh = function () {
        if (mapOverlay) mapOverlay.setProps({ layers: dotLayers(mapMode) });
      };

      var focusCity = function (info) {
        var city = info && info.object;
        if (!city || city.kind !== 'city') return;
        mapMode = 'relief';
        $$('#mapMetric button').forEach(function (b) {
          b.classList.toggle('is-active', b.dataset.metric === 'relief');
        });
        map.flyTo({
          center: city.position, zoom: 6.6, pitch: MAP_HOME.pitch, bearing: MAP_HOME.bearing,
          duration: 900
        });
        refresh();
      };

      mapOverlay = new window.deck.MapboxOverlay({
        interleaved: false,
        layers: dotLayers(mapMode),
        getTooltip: mapTooltip,
        onClick: focusCity,
        effects: [buildLighting()]
      });
      map.addControl(mapOverlay);

      $$('#mapMetric button').forEach(function (button) {
        button.addEventListener('click', function () {
          mapMode = button.dataset.metric || 'relief';
          $$('#mapMetric button').forEach(function (b) { b.classList.toggle('is-active', b === button); });
          refresh();
        });
      });

      var zin = $('#mapZoomIn'), zout = $('#mapZoomOut'), zreset = $('#mapReset');
      if (zin) zin.addEventListener('click', function () { map.zoomIn({ duration: 350 }); });
      if (zout) zout.addEventListener('click', function () { map.zoomOut({ duration: 350 }); });
      if (zreset) zreset.addEventListener('click', function () {
        map.jumpTo({
          center: MAP_HOME.center, zoom: MAP_HOME.zoom, pitch: MAP_HOME.pitch, bearing: MAP_HOME.bearing
        });
        refresh();
      });
    } catch (err) {
      if (fallback) {
        fallback.hidden = false;
        fallback.textContent = 'Не удалось отрисовать карту: ' + (err && err.message ? err.message : err) + '. Данные по городам — в карточках ниже.';
      }
    }
  }


  /* ─────────────────────────  Interactive widgets  ───────────────────────── */

  function qsa(root, sel) {
    return Array.prototype.slice.call(root.querySelectorAll(sel));
  }

  function initTabs() {
    qsa(document, '[data-tabs]').forEach(function (wrap) {
      var buttons = qsa(wrap, '[data-tab]');
      var panels = qsa(wrap, '[data-tab-panel]');
      if (!buttons.length) return;
      var insight = wrap.querySelector('[data-tab-insight]');
      var insightText = wrap.querySelector('[data-insight-text]');
      var insightLink = wrap.querySelector('[data-insight-link]');

      function activate(name) {
        buttons.forEach(function (b) {
          var on = b.getAttribute('data-tab') === name;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-selected', on ? 'true' : 'false');
          b.setAttribute('tabindex', on ? '0' : '-1');
          if (on && insightText) {
            insightText.textContent = b.getAttribute('data-insight') || insightText.textContent;
            if (insightLink) {
              insightLink.setAttribute('href', b.getAttribute('data-insight-link') || '#');
              insightLink.textContent = (b.getAttribute('data-insight-label') || 'К разделу') + ' →';
            }
            if (insight) {
              insight.classList.remove('is-swap');
              void insight.offsetWidth;
              insight.classList.add('is-swap');
            }
          }
        });
        panels.forEach(function (p) {
          var on = p.getAttribute('data-tab-panel') === name;
          p.classList.toggle('is-active', on);
          if (on) p.removeAttribute('hidden');
          else p.setAttribute('hidden', '');
        });
      }

      buttons.forEach(function (b) {
        b.setAttribute('role', 'tab');
        b.addEventListener('click', function () { activate(b.getAttribute('data-tab')); });
        b.addEventListener('keydown', function (e) {
          var i = buttons.indexOf(b);
          var next = null;
          if (e.key === 'ArrowRight') next = buttons[(i + 1) % buttons.length];
          if (e.key === 'ArrowLeft') next = buttons[(i - 1 + buttons.length) % buttons.length];
          if (next) { e.preventDefault(); next.focus(); next.click(); }
        });
      });

      var initial = buttons.filter(function (b) { return b.classList.contains('is-active'); })[0] || buttons[0];
      activate(initial.getAttribute('data-tab'));
    });
  }

  function initDonuts() {
    qsa(document, '[data-donut]').forEach(function (donut) {
      var wrap = donut.closest('[data-donut-wrap]') || donut.parentElement;
      var buttons = qsa(wrap, '[data-donut-seg]');
      var valueEl = wrap.querySelector('[data-donut-value]');
      var labelEl = wrap.querySelector('[data-donut-label]');
      if (!buttons.length) return;

      function apply(btn) {
        var p = btn.getAttribute('data-p') || '50';
        var c1 = btn.getAttribute('data-color') || '#3b82f6';
        var c2 = btn.getAttribute('data-color2') || '#14b8a6';
        donut.style.background = 'conic-gradient(' + c1 + ' 0 ' + p + '%, ' + c2 + ' ' + p + '% 100%)';
        if (valueEl) valueEl.textContent = btn.getAttribute('data-value') || '';
        if (labelEl) labelEl.textContent = btn.getAttribute('data-label') || '';
        buttons.forEach(function (b) { b.classList.toggle('is-active', b === btn); });
      }

      buttons.forEach(function (b) {
        b.addEventListener('click', function () { apply(b); });
      });
      apply(buttons[0]);
    });
  }

  function initPyramid() {
    qsa(document, '[data-pyramid]').forEach(function (row) {
      var wrap = row.closest('[data-pyramid-wrap]') || row.parentElement;
      var rows = qsa(wrap, '[data-pyramid]');
      var note = wrap.querySelector('[data-pyramid-note]');

      function apply(r) {
        rows.forEach(function (x) { x.classList.toggle('is-active', x === r); });
        if (note) note.textContent = r.getAttribute('data-note') || '';
      }

      rows.forEach(function (r) {
        r.addEventListener('click', function () { apply(r); });
      });
      var active = rows.filter(function (r) { return r.classList.contains('is-active'); })[0] || rows[0];
      if (active) apply(active);
    });
  }

  function initMatrix() {
    var META = {
      keep: {
        icon: '◉',
        title: 'Держать удовлетворёнными · 1 группа',
        text: 'Высокое влияние, низкий интерес. Регуляторы задают правила игры, но не пользуются продуктом: стратегия — комплаенс, прозрачная отчётность и спокойные коммуникации.'
      },
      key: {
        icon: '★',
        title: 'Ключевые игроки · 3 группы',
        text: 'Высокое влияние и высокий интерес. Вовлекаем в CustDev, показываем метрики и роадмап: это клиенты, инвесторы и ключевые сотрудники WorkDo.'
      },
      mono: {
        icon: '◌',
        title: 'Мониторить · 1 группа',
        text: 'Низкое влияние и низкий интерес. Конкурентов держим в поле зрения — бенчмаркинг цен и фич, без вовлечения в продукт.'
      },
      info: {
        icon: 'ℹ',
        title: 'Информировать · 3 группы',
        text: 'Низкое влияние, высокий интерес. Нужны понятные коммуникации и удобные интерфейсы: сотрудники клиентов, партнёры-интеграторы и платёжные провайдеры.'
      }
    };

    qsa(document, '[data-matrix]').forEach(function (matrix) {
      var cells = qsa(matrix, '[data-quadrant]');
      if (!cells.length) return;
      var readout = matrix.parentElement.querySelector('[data-matrix-readout]');
      var icon = readout ? readout.querySelector('[data-matrix-icon]') : null;
      var kicker = readout ? readout.querySelector('[data-matrix-kicker]') : null;
      var text = readout ? readout.querySelector('[data-matrix-text]') : null;
      var reset = readout ? readout.querySelector('[data-matrix-reset]') : null;
      var table = document.querySelector('[data-matrix-table]');
      var rows = table ? qsa(table, '[data-matrix-row]') : [];
      var defaultText = text ? text.textContent : '';
      var current = '';

      function apply(id) {
        current = current === id ? '' : id;
        var meta = META[current] || null;

        cells.forEach(function (c) {
          var on = c.getAttribute('data-quadrant') === current;
          c.classList.toggle('is-active', on);
          c.setAttribute('aria-pressed', on ? 'true' : 'false');
        });

        rows.forEach(function (row) {
          var on = !!meta && row.getAttribute('data-matrix-row') === current;
          row.classList.toggle('is-highlight', on);
          row.classList.toggle('is-dim', !!meta && !on);
        });

        if (!readout) return;
        readout.classList.toggle('is-active', !!meta);
        if (meta) {
          if (icon) icon.textContent = meta.icon;
          if (kicker) kicker.textContent = meta.title;
          if (text) text.textContent = meta.text;
          if (reset) reset.hidden = false;
        } else {
          if (icon) icon.textContent = '◎';
          if (kicker) kicker.textContent = 'Выберите квадрант';
          if (text) text.textContent = defaultText;
          if (reset) reset.hidden = true;
        }
      }

      cells.forEach(function (cell) {
        cell.addEventListener('click', function () { apply(cell.getAttribute('data-quadrant')); });
        cell.addEventListener('keydown', function (e) {
          if (e.key === 'Escape' && current) { e.preventDefault(); apply(current); }
        });
      });
      if (reset) reset.addEventListener('click', function () { if (current) apply(current); });
    });
  }

  function initStages() {
    qsa(document, '[data-stages]').forEach(function (wrap) {
      var buttons = qsa(wrap, '[data-stage]');
      var fields = {
        value: wrap.querySelector('[data-stage-value]'),
        label: wrap.querySelector('[data-stage-label]'),
        conv: wrap.querySelector('[data-stage-conv]'),
        metric: wrap.querySelector('[data-stage-metric]'),
        what: wrap.querySelector('[data-stage-what]')
      };
      if (!buttons.length) return;

      function apply(btn) {
        buttons.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        if (fields.value) fields.value.textContent = btn.getAttribute('data-value') || '';
        if (fields.label) fields.label.textContent = btn.getAttribute('data-label') || '';
        if (fields.conv) fields.conv.textContent = btn.getAttribute('data-conv') || '—';
        if (fields.metric) fields.metric.textContent = btn.getAttribute('data-metric') || '—';
        if (fields.what) fields.what.textContent = btn.getAttribute('data-what') || '';
      }

      buttons.forEach(function (b) {
        b.addEventListener('click', function () { apply(b); });
      });
      apply(buttons[0]);
    });
  }

  function initYears() {
    qsa(document, '[data-years]').forEach(function (wrap) {
      var buttons = qsa(wrap, '[data-year]');
      var fields = qsa(wrap, '[data-year-field]');
      var subFill = wrap.querySelector('[data-year-sub]');
      var implFill = wrap.querySelector('[data-year-impl]');
      var note = wrap.querySelector('[data-year-note]');
      if (!buttons.length) return;

      function apply(btn) {
        buttons.forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        fields.forEach(function (el) {
          var key = el.getAttribute('data-year-field');
          var v = btn.getAttribute('data-' + key);
          if (v != null) el.textContent = v;
        });
        if (subFill) subFill.style.width = (btn.getAttribute('data-subw') || '0') + '%';
        if (implFill) implFill.style.width = (btn.getAttribute('data-implw') || '0') + '%';
        if (note) note.textContent = btn.getAttribute('data-note') || '';
      }

      buttons.forEach(function (b) {
        b.addEventListener('click', function () { apply(b); });
      });
      var initial = buttons.filter(function (b) { return b.classList.contains('is-active'); })[0] || buttons[0];
      if (initial) apply(initial);
    });
  }

  function initRisk() {
    qsa(document, '[data-risk-wrap]').forEach(function (wrap) {
      var buttons = qsa(wrap, '[data-risk]');
      var title = wrap.querySelector('[data-risk-title]');
      var meta = wrap.querySelector('[data-risk-meta]');
      var note = wrap.querySelector('[data-risk-note]');
      if (!buttons.length) return;

      function apply(btn) {
        buttons.forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        if (title) title.textContent = btn.getAttribute('data-risk') || '';
        if (meta) {
          meta.textContent = 'Вероятность ' + btn.getAttribute('data-prob') + ' / 5 · ущерб ' +
            btn.getAttribute('data-damage') + ' / 5 · зона: ' + btn.getAttribute('data-zone');
        }
        if (note) note.textContent = btn.getAttribute('data-note') || '';
      }

      buttons.forEach(function (b) {
        b.addEventListener('click', function () { apply(b); });
      });
      apply(buttons[0]);
    });
  }

  function initTax() {
    qsa(document, '[data-taxcalc]').forEach(function (wrap) {
      var revInput = wrap.querySelector('[data-tax-revenue]');
      var costInput = wrap.querySelector('[data-tax-costshare]');
      if (!revInput || !costInput) return;
      var revOut = wrap.querySelector('[data-tax-rev]');
      var costOut = wrap.querySelector('[data-tax-costs]');
      var taxOut = wrap.querySelector('[data-tax-tax]');
      var netOut = wrap.querySelector('[data-tax-net]');
      var effOut = wrap.querySelector('[data-tax-eff]');
      var regimeOut = wrap.querySelector('[data-tax-regime]');
      var bestOut = wrap.querySelector('[data-tax-best]');
      var buttons = qsa(wrap, '[data-regime]');
      var bars = qsa(wrap, '[data-tax-bar]');
      var regimes = [
        { id: 'usn', name: 'УСН 5% + 1%', rate: 0.06, base: 'revenue' },
        { id: 'income', name: 'Подоходный 13%', rate: 0.13, base: 'profit' },
        { id: 'general', name: 'Общая система 20%', rate: 0.20, base: 'profit' },
        { id: 'pvt', name: 'ПВТ 0%', rate: 0, base: 'revenue' }
      ];
      var active = 'usn';

      function fmt(n) { return Math.round(n).toLocaleString('ru-RU'); }

      function calc() {
        var rev = +revInput.value;
        var costShare = +costInput.value;
        var costs = rev * costShare / 100;
        var profit = Math.max(0, rev - costs);
        if (revOut) revOut.textContent = fmt(rev) + ' BYN';
        if (costOut) costOut.textContent = costShare + '%';

        var results = regimes.map(function (r) {
          var tax = r.base === 'profit' ? profit * r.rate : rev * r.rate;
          return { r: r, tax: tax, net: rev - costs - tax, eff: rev ? tax / rev * 100 : 0 };
        });
        var current = results.filter(function (x) { return x.r.id === active; })[0] || results[0];
        if (taxOut) taxOut.textContent = fmt(current.tax) + ' BYN';
        if (netOut) netOut.textContent = fmt(current.net) + ' BYN';
        if (effOut) effOut.textContent = current.eff.toFixed(1).replace('.', ',') + '%';
        if (regimeOut) regimeOut.textContent = current.r.name;

        var min = results.reduce(function (a, b) { return b.tax < a.tax ? b : a; });
        if (bestOut) {
          bestOut.textContent = 'Минимальный налог в этой модели — ' + min.r.name + ': ' + fmt(min.tax) +
            ' BYN. ПВТ требует регистрации и условий; для точного расчёта — XLSX.';
        }

        results.forEach(function (x) {
          var bar = bars.filter(function (b) { return b.getAttribute('data-tax-bar') === x.r.id; })[0];
          if (!bar) return;
          var fill = bar.querySelector('.wd-bar__fill');
          var val = bar.querySelector('.wd-bar__value');
          if (fill) fill.style.setProperty('--w', Math.min(100, x.eff).toFixed(1) + '%');
          if (val) val.textContent = fmt(x.tax) + ' BYN';
          bar.classList.toggle('is-active', x.r.id === active);
        });
      }

      function select(id) {
        active = id;
        buttons.forEach(function (b) {
          b.classList.toggle('is-active', b.getAttribute('data-regime') === id);
        });
        calc();
      }

      buttons.forEach(function (b) {
        b.addEventListener('click', function () { select(b.getAttribute('data-regime')); });
      });
      bars.forEach(function (b) {
        b.addEventListener('click', function () { select(b.getAttribute('data-tax-bar')); });
      });
      revInput.addEventListener('input', calc);
      costInput.addEventListener('input', calc);
      select(active);
    });
  }

  function initPay() {
    qsa(document, '[data-pay]').forEach(function (wrap) {
      var dots = qsa(wrap, '[data-pay-step]');
      var title = wrap.querySelector('[data-pay-title]');
      var text = wrap.querySelector('[data-pay-text]');
      var badge = wrap.querySelector('[data-pay-badge]');
      var prev = wrap.querySelector('[data-pay-prev]');
      var next = wrap.querySelector('[data-pay-next]');
      if (!dots.length) return;
      var index = 0;

      function apply() {
        var dot = dots[index];
        dots.forEach(function (d, i) { d.classList.toggle('is-active', i === index); });
        if (title) title.textContent = dot.getAttribute('data-title') || '';
        if (text) text.textContent = dot.getAttribute('data-text') || '';
        if (badge) badge.textContent = 'Шаг ' + (index + 1) + ' из ' + dots.length;
        if (prev) prev.disabled = index === 0;
        if (next) next.disabled = index === dots.length - 1;
      }

      dots.forEach(function (d, i) {
        d.addEventListener('click', function () { index = i; apply(); });
      });
      if (prev) prev.addEventListener('click', function () { if (index > 0) { index--; apply(); } });
      if (next) next.addEventListener('click', function () { if (index < dots.length - 1) { index++; apply(); } });
      apply();
    });
  }

  function initChips() {
    qsa(document, '[data-chips]').forEach(function (wrap) {
      var chips = qsa(wrap, '[data-chip-target]');
      chips.forEach(function (chip) {
        chip.addEventListener('click', function () {
          chips.forEach(function (c) { c.classList.toggle('is-active', c === chip); });
          var target = document.getElementById(chip.getAttribute('data-chip-target'));
          if (!target) return;
          target.classList.remove('is-flash');
          void target.offsetWidth;
          target.classList.add('is-flash');
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setTimeout(function () { target.classList.remove('is-flash'); }, 1800);
        });
      });
    });
  }

  /* ─────────────────────────  Section decks: длинный текст → вкладки  ───────────────────────── */

  var DECK_LABELS = {
    tema2: ['Задание 1', 'Задание 2', 'Задание 3', 'Задание 4'],
    tema4: ['Теория', 'Кейсы НПД', 'ИП', 'ФСЗН', 'Самозанятые', 'Юрлица', 'Практика'],
    tema5: ['Задание 1', 'Остервальдер', 'PEST', 'Портер', 'SWOT'],
    vigirs: ['Обзор', 'Типы требований', 'Различия'],
    lab1: ['Сводка', 'Стейкхолдеры', 'TAM / SAM / SOM', 'Конкуренты', 'TOWS', 'Аватар', 'BPMN'],
    lab2: ['Сводка', 'Каналы', 'Воронка', 'Юнит-экономика', 'План'],
    lab3: ['Сводка', 'P&L', 'Юнит-экономика', 'NPV / IRR'],
    lab4: ['Сводка', 'Требования ТЗ', 'Вопросы', 'Qlik', 'KPI'],
    lab6: ['Сводка', 'Ресурсы', 'Данные', 'Угрозы', 'КЦД', 'Защита', 'Вход', 'Инцидент'],
    lab7: ['Сводка', 'Способы оплаты', 'Путь платежа', 'ЕРИП', 'Деньги / крипта', 'Крипта WorkDo', 'Мир', 'Регулирование', 'Криптобанки', 'Рынок']
  };

  function deckLabel(text) {
    var s = (text || '').replace(/\s+/g, ' ').trim();
    s = s.replace(/^Задание\s*(\d+)\.\s*/i, '$1 · ');
    s = s.replace(/^Задачи\.\s*/i, '');
    if (s.length > 34) s = s.slice(0, 32).replace(/[\s,.;:—–-]+$/, '') + '…';
    return s || 'Раздел';
  }

  function initDecks() {
    qsa(document, '[data-deck]').forEach(function (section) {
      if (section.getAttribute('data-deck-ready')) return;
      var container = section.querySelector('.container');
      if (!container) return;

      var nodes = Array.prototype.slice.call(container.children).filter(function (el) {
        return !el.classList.contains('section-head') && !el.classList.contains('wd-deck');
      });
      if (nodes.length < 4) return;

      var groups = [];
      var current = null;
      nodes.forEach(function (el) {
        if (el.classList.contains('small-head') && !el.hasAttribute('data-deck-ignore')) {
          current = { head: el, items: [el] };
          groups.push(current);
        } else {
          if (!current) {
            current = { head: null, items: [] };
            groups.push(current);
          }
          current.items.push(el);
        }
      });

      if (groups.length < 2) return;

      var labels = DECK_LABELS[section.id] || [];
      var deck = document.createElement('div');
      deck.className = 'wd-deck';
      var bar = document.createElement('div');
      bar.className = 'wd-deck__bar';
      bar.setAttribute('role', 'tablist');
      bar.setAttribute('aria-label', 'Подразделы: ' + section.id);
      var panels = document.createElement('div');
      panels.className = 'wd-deck__panels';
      var buttons = [];
      var panelEls = [];

      groups.forEach(function (group, i) {
        var label = labels[i] || deckLabel(group.head ? group.head.textContent : '');
        var id = 'deck-' + section.id + '-' + i;

        var panel = document.createElement('div');
        panel.className = 'wd-deck__panel' + (i === 0 ? ' is-active' : '');
        panel.id = id;
        panel.setAttribute('role', 'tabpanel');

        group.items.forEach(function (el) { panel.appendChild(el); });
        panels.appendChild(panel);
        panelEls.push(panel);

        var btn = document.createElement('button');
        btn.className = 'wd-deck__tab' + (i === 0 ? ' is-active' : '');
        btn.type = 'button';
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-controls', id);
        btn.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
        btn.setAttribute('tabindex', i === 0 ? '0' : '-1');
        btn.textContent = label;
        btn.title = group.head ? group.head.textContent.trim() : label;
        bar.appendChild(btn);
        buttons.push(btn);
      });

      deck.appendChild(bar);
      deck.appendChild(panels);
      container.appendChild(deck);
      section.setAttribute('data-deck-ready', '1');

      function activate(index, focus) {
        buttons.forEach(function (b, i) {
          var on = i === index;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-selected', on ? 'true' : 'false');
          b.setAttribute('tabindex', on ? '0' : '-1');
          panelEls[i].classList.toggle('is-active', on);
          if (on) {
            panelEls[i].removeAttribute('hidden');
            qsa(panelEls[i], '[data-reveal]').forEach(function (el) { el.classList.add('in'); });
          } else {
            panelEls[i].setAttribute('hidden', '');
          }
        });
        if (focus) buttons[index].focus();
      }

      buttons.forEach(function (btn, i) {
        btn.addEventListener('click', function () { activate(i, false); });
        btn.addEventListener('keydown', function (e) {
          var next = null;
          if (e.key === 'ArrowRight') next = (i + 1) % buttons.length;
          if (e.key === 'ArrowLeft') next = (i - 1 + buttons.length) % buttons.length;
          if (e.key === 'Home') next = 0;
          if (e.key === 'End') next = buttons.length - 1;
          if (next != null) { e.preventDefault(); activate(next, true); }
        });
      });

      activate(0, false);

      /* Если в URL есть якорь на скрытый элемент — открыть его вкладку. */
      function syncHash() {
        var id = (window.location.hash || '').replace('#', '');
        if (!id) return;
        var target = document.getElementById(id);
        if (!target || !panelEls.some(function (p) { return p.contains(target); })) return;
        for (var i = 0; i < panelEls.length; i++) {
          if (panelEls[i].contains(target)) { activate(i, false); break; }
        }
      }
      window.addEventListener('hashchange', syncHash);
      syncHash();
    });
  }

  function initMiniDecks() {
    qsa(document, '[data-minideck]').forEach(function (root) {
      if (root.getAttribute('data-minideck-ready')) return;
      var nodes = Array.prototype.slice.call(root.children);
      var groups = [];
      var current = null;
      nodes.forEach(function (el) {
        if (el.tagName === 'H4') {
          current = { title: el.textContent.trim(), items: [el] };
          groups.push(current);
        } else {
          if (!current) { current = { title: 'Введение', items: [] }; groups.push(current); }
          current.items.push(el);
        }
      });
      if (groups.length < 2) return;

      var deck = document.createElement('div');
      deck.className = 'wd-deck wd-deck--mini';
      var bar = document.createElement('div');
      bar.className = 'wd-deck__bar';
      bar.setAttribute('role', 'tablist');
      var panels = document.createElement('div');
      panels.className = 'wd-deck__panels';
      var buttons = [];
      var panelEls = [];

      groups.forEach(function (group, i) {
        var id = 'minideck-' + i + '-' + Math.random().toString(36).slice(2, 7);
        var panel = document.createElement('div');
        panel.className = 'wd-deck__panel' + (i === 0 ? ' is-active' : '');
        panel.id = id;
        group.items.forEach(function (el) { panel.appendChild(el); });
        panels.appendChild(panel);
        panelEls.push(panel);

        var btn = document.createElement('button');
        btn.className = 'wd-deck__tab' + (i === 0 ? ' is-active' : '');
        btn.type = 'button';
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-controls', id);
        btn.textContent = group.title;
        bar.appendChild(btn);
        buttons.push(btn);
      });

      deck.appendChild(bar);
      deck.appendChild(panels);
      root.appendChild(deck);
      root.setAttribute('data-minideck-ready', '1');

      function activate(index) {
        buttons.forEach(function (b, i) {
          b.classList.toggle('is-active', i === index);
          b.setAttribute('aria-selected', i === index ? 'true' : 'false');
          panelEls[i].classList.toggle('is-active', i === index);
          if (i === index) panelEls[i].removeAttribute('hidden');
          else panelEls[i].setAttribute('hidden', '');
        });
      }

      buttons.forEach(function (btn, i) {
        btn.addEventListener('click', function () { activate(i); });
      });
      activate(0);
    });
  }

  /* ─────────────────────────  SWOT и TOWS  ───────────────────────── */

  var SWOT_KIND = {
    S: 'Сильная сторона',
    W: 'Слабая сторона',
    O: 'Возможность',
    T: 'Угроза'
  };

  function initSwot() {
    qsa(document, '[data-swot]').forEach(function (wrap) {
      var items = qsa(wrap, '[data-swot-item]');
      if (!items.length) return;
      var cats = qsa(wrap, '[data-swot-cat]');
      var panes = qsa(wrap, '[data-swot-pane]');
      var badge = wrap.querySelector('[data-swot-badge]');
      var kind = wrap.querySelector('[data-swot-kind]');
      var title = wrap.querySelector('[data-swot-title]');
      var prio = wrap.querySelector('[data-swot-prio]');
      var prioBar = wrap.querySelector('[data-swot-prio-bar]');
      var note = wrap.querySelector('[data-swot-note]');
      var action = wrap.querySelector('[data-swot-action]');

      function apply(btn) {
        var cat = btn.getAttribute('data-cat') || 'S';
        var p = +(btn.getAttribute('data-prio') || 3);
        items.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        if (badge) {
          badge.textContent = cat;
          badge.className = 'wd-swot__badge wd-swot__badge--' + cat.toLowerCase();
        }
        if (kind) kind.textContent = SWOT_KIND[cat] || '';
        if (title) title.textContent = btn.getAttribute('data-title') || '';
        if (prio) prio.textContent = p + ' / 5';
        if (prioBar) prioBar.style.width = Math.max(0, Math.min(100, p / 5 * 100)) + '%';
        if (note) note.textContent = btn.getAttribute('data-note') || '';
        if (action) action.textContent = btn.getAttribute('data-action') || '';
      }

      function showCat(cat, focus) {
        cats.forEach(function (c) {
          var on = c.getAttribute('data-swot-cat') === cat;
          c.classList.toggle('is-active', on);
          c.setAttribute('aria-selected', on ? 'true' : 'false');
          c.setAttribute('tabindex', on ? '0' : '-1');
          if (on && focus) c.focus();
        });
        panes.forEach(function (p) {
          var on = p.getAttribute('data-swot-pane') === cat;
          p.classList.toggle('is-active', on);
          if (on) p.removeAttribute('hidden');
          else p.setAttribute('hidden', '');
        });
        var first = items.filter(function (b) { return b.getAttribute('data-cat') === cat; })[0];
        if (first) apply(first);
      }

      items.forEach(function (btn) {
        btn.setAttribute('aria-pressed', btn.classList.contains('is-active') ? 'true' : 'false');
        btn.addEventListener('click', function () { apply(btn); });
      });

      if (cats.length && panes.length) {
        cats.forEach(function (cat, i) {
          cat.addEventListener('click', function () { showCat(cat.getAttribute('data-swot-cat'), false); });
          cat.addEventListener('keydown', function (e) {
            var next = null;
            if (e.key === 'ArrowRight') next = (i + 1) % cats.length;
            if (e.key === 'ArrowLeft') next = (i - 1 + cats.length) % cats.length;
            if (e.key === 'Home') next = 0;
            if (e.key === 'End') next = cats.length - 1;
            if (next != null) {
              e.preventDefault();
              showCat(cats[next].getAttribute('data-swot-cat'), true);
            }
          });
        });
        var initialCat = cats.filter(function (c) { return c.classList.contains('is-active'); })[0] || cats[0];
        showCat(initialCat.getAttribute('data-swot-cat'), false);
      } else {
        var active = items.filter(function (b) { return b.classList.contains('is-active'); })[0] || items[0];
        apply(active);
      }
    });
  }

  function initTows() {
    qsa(document, '[data-tows-block]').forEach(function (wrap) {
      var cards = qsa(wrap, '[data-tows]');
      if (!cards.length) return;
      var tag = wrap.querySelector('[data-tows-tag]');
      var title = wrap.querySelector('[data-tows-title]');
      var note = wrap.querySelector('[data-tows-note]');
      var actions = wrap.querySelector('[data-tows-actions]');
      var metric = wrap.querySelector('[data-tows-metric]');

      function apply(card) {
        cards.forEach(function (c) {
          var on = c === card;
          c.classList.toggle('is-active', on);
          c.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        if (tag) tag.textContent = card.getAttribute('data-cat') || '';
        if (title) title.textContent = card.getAttribute('data-title') || '';
        if (note) note.textContent = card.getAttribute('data-note') || '';
        if (metric) metric.textContent = card.getAttribute('data-metric') || '';
        if (actions) {
          actions.innerHTML = '';
          (card.getAttribute('data-actions') || '').split('|').forEach(function (text) {
            if (!text.trim()) return;
            var li = document.createElement('li');
            li.textContent = text.trim();
            actions.appendChild(li);
          });
        }
      }

      cards.forEach(function (card) {
        card.setAttribute('aria-pressed', card.classList.contains('is-active') ? 'true' : 'false');
        card.addEventListener('click', function () { apply(card); });
      });
      var active = cards.filter(function (c) { return c.classList.contains('is-active'); })[0] || cards[0];
      apply(active);
    });
  }

  /* ─────────────────────────  Flip-карточки  ───────────────────────── */

  function initFlipCards() {
    qsa(document, '[data-flip]').forEach(function (card) {
      if (card.getAttribute('data-flip-ready')) return;
      var backText = card.getAttribute('data-back');
      if (!backText) return;

      var inner = document.createElement('div');
      inner.className = 'wd-flip__inner';
      var front = document.createElement('div');
      front.className = 'wd-flip__front';
      while (card.firstChild) front.appendChild(card.firstChild);

      var hint = document.createElement('span');
      hint.className = 'wd-flip__hint';
      hint.textContent = 'нажмите, чтобы перевернуть';
      front.appendChild(hint);

      var back = document.createElement('div');
      back.className = 'wd-flip__back';
      var kicker = document.createElement('span');
      kicker.className = 'wd-flip__backkick';
      kicker.textContent = card.getAttribute('data-back-kicker') || 'Что это значит';
      var text = document.createElement('p');
      text.textContent = backText;
      var backHint = document.createElement('span');
      backHint.className = 'wd-flip__backhint';
      backHint.textContent = 'нажмите, чтобы вернуть';
      back.appendChild(kicker);
      back.appendChild(text);
      back.appendChild(backHint);

      inner.appendChild(front);
      inner.appendChild(back);
      card.appendChild(inner);
      card.classList.add('wd-flip');
      card.setAttribute('data-flip-ready', '1');
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.setAttribute('aria-expanded', 'false');
      var title = card.querySelector('h4');
      card.setAttribute('aria-label', (title ? title.textContent + '. ' : '') + 'Нажмите, чтобы увидеть пояснение.');

      function toggle() {
        var open = card.classList.toggle('is-open');
        card.setAttribute('aria-expanded', open ? 'true' : 'false');
      }
      card.addEventListener('click', toggle);
      card.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
        if (e.key === 'Escape' && card.classList.contains('is-open')) {
          card.classList.remove('is-open');
          card.setAttribute('aria-expanded', 'false');
        }
      });
    });
  }

  /* ─────────────────────────  Тема 5: канва, PEST, пять сил  ───────────────────────── */

  function initCanvas() {
    qsa(document, '[data-canvas]').forEach(function (wrap) {
      var cells = qsa(wrap, '[data-canvas-cell]');
      if (!cells.length) return;
      var kicker = wrap.querySelector('[data-canvas-kicker]');
      var title = wrap.querySelector('[data-canvas-title]');
      var note = wrap.querySelector('[data-canvas-note]');
      var list = wrap.querySelector('[data-canvas-list]');
      var metric = wrap.querySelector('[data-canvas-metric]');
      var metricLabel = wrap.querySelector('[data-canvas-metric-label]');
      var detail = wrap.querySelector('[data-canvas-detail]');

      function apply(cell) {
        cells.forEach(function (c) {
          var on = c === cell;
          c.classList.toggle('is-active', on);
          c.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        var num = cells.indexOf(cell) + 1;
        if (kicker) kicker.textContent = 'Блок ' + ('0' + num).slice(-2) + ' / 09 · ' + (cell.getAttribute('data-kicker') || '');
        if (title) title.textContent = cell.getAttribute('data-title') || '';
        if (note) note.textContent = cell.getAttribute('data-note') || '';
        if (metric) metric.textContent = cell.getAttribute('data-metric') || '';
        if (metricLabel) metricLabel.textContent = cell.getAttribute('data-metric-label') || '';
        if (list) {
          list.innerHTML = '';
          (cell.getAttribute('data-bullets') || '').split('|').forEach(function (text) {
            if (!text.trim()) return;
            var li = document.createElement('li');
            li.textContent = text.trim();
            list.appendChild(li);
          });
        }
        if (detail) detail.style.setProperty('--tone', cell.getAttribute('data-tone') || '#10b981');
      }

      cells.forEach(function (cell) {
        cell.addEventListener('click', function () { apply(cell); });
      });
      apply(cells.filter(function (c) { return c.classList.contains('is-active'); })[0] || cells[0]);
    });
  }

  function initPest() {
    qsa(document, '[data-pest]').forEach(function (wrap) {
      var cards = qsa(wrap, '[data-pest-card]');
      if (!cards.length) return;
      var letter = wrap.querySelector('[data-pest-letter]');
      var title = wrap.querySelector('[data-pest-title]');
      var trend = wrap.querySelector('[data-pest-trend]');
      var note = wrap.querySelector('[data-pest-note]');
      var action = wrap.querySelector('[data-pest-action]');
      var score = wrap.querySelector('[data-pest-score]');
      var bar = wrap.querySelector('[data-pest-bar]');
      var detail = wrap.querySelector('[data-pest-detail]');

      function apply(card) {
        cards.forEach(function (c) {
          var on = c === card;
          c.classList.toggle('is-active', on);
          c.setAttribute('aria-pressed', on ? 'true' : 'false');
          var level = +(c.getAttribute('data-impact') || 0);
          qsa(c, '.wd-pest__meter i').forEach(function (seg, i) {
            seg.classList.toggle('is-on', i < level);
          });
        });
        var impact = +(card.getAttribute('data-impact') || 0);
        var tone = card.getAttribute('data-tone') || '#3b82f6';
        if (letter) letter.textContent = card.getAttribute('data-letter') || '';
        if (title) title.textContent = card.getAttribute('data-title') || '';
        if (trend) trend.textContent = card.getAttribute('data-trend') || '';
        if (note) note.textContent = card.getAttribute('data-note') || '';
        if (action) action.textContent = card.getAttribute('data-action') || '';
        if (score) score.textContent = impact + ' / 5';
        if (bar) bar.style.width = (impact / 5 * 100) + '%';
        if (detail) detail.style.setProperty('--tone', tone);
      }

      cards.forEach(function (card) {
        card.addEventListener('click', function () { apply(card); });
      });
      apply(cards.filter(function (c) { return c.classList.contains('is-active'); })[0] || cards[0]);
    });
  }

  function initForces() {
    qsa(document, '[data-forces]').forEach(function (wrap) {
      var forces = qsa(wrap, '[data-force]');
      if (!forces.length) return;
      var title = wrap.querySelector('[data-force-title]');
      var note = wrap.querySelector('[data-force-note]');
      var action = wrap.querySelector('[data-force-action]');
      var level = wrap.querySelector('[data-force-level]');
      var label = wrap.querySelector('[data-force-label]');
      var bar = wrap.querySelector('[data-force-bar]');
      var detail = wrap.querySelector('[data-forces-detail]');

      function apply(force) {
        forces.forEach(function (f) {
          var on = f === force;
          f.classList.toggle('is-active', on);
          f.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        var value = +(force.getAttribute('data-level') || 0);
        if (title) title.textContent = force.getAttribute('data-title') || '';
        if (note) note.textContent = force.getAttribute('data-note') || '';
        if (action) action.textContent = force.getAttribute('data-action') || '';
        if (level) level.textContent = value + ' / 5';
        if (label) label.textContent = force.getAttribute('data-label') || '';
        if (bar) bar.style.width = (value / 5 * 100) + '%';
        if (detail) detail.style.setProperty('--tone', force.getAttribute('data-tone') || '#3b82f6');
      }

      forces.forEach(function (force) {
        force.addEventListener('click', function () { apply(force); });
      });
      apply(forces.filter(function (f) { return f.classList.contains('is-active'); })[0] || forces[0]);
    });
  }

  /* ─────────────────────────  KPI: flip + счётчики  ───────────────────────── */

  var KPI_DETAIL = {
    '7': 'Семь лабораторных второй волны: рынок, воронка, финмодель, Qlik, BI, безопасность и платежи. Первая волна — ещё 8 разделов и 17 таблиц.',
    '200,1': 'TAM — весь рынок SaaS для управления сменным персоналом в РФ и Беларуси. Оценка снизу вверх: 115 000 организаций × 145 BYN в месяц × 12.',
    '3,58': 'SOM — реалистичная доля WorkDo на горизонте трёх лет. Среднее трёх независимых способов расчёта: доли, базы клиентов и поискового спроса.',
    '4,17': 'Выручка 2028 года по финмодели — 4 167 000 BYN. Драйверы: 1 650 клиентов, подписка и внедрение.',
    '34,5%': 'Чистая прибыль 2028 года делится на выручку: 1 437 796 / 4 167 000. Рентабельность растёт за счёт масштаба и низкого CAC.',
    '3,51': 'NPV при ставке дисконтирования 30% — 3,51 млн BYN. Проект создаёт стоимость сверх требуемой доходности инвестора.',
    '158,6%': 'IRR — внутренняя норма доходности денежных потоков. 158,6% значительно выше стоимости капитала, поэтому проект инвестиционно привлекателен.',
    '1 650': 'Клиентская база к концу 2028 года: рост с 360 клиентов в 2026-м. 28 городов России и Беларуси, средний чек и удержание — в финмодели.'
  };

  function initKpiCards() {
    var cards = qsa(document, '#overviewStats .stat-card');
    if (!cards.length) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    cards.forEach(function (card) {
      if (card.getAttribute('data-kpi-ready')) return;
      var value = card.querySelector('.stat-card__value');
      var label = card.querySelector('.stat-card__label');
      if (!value || !label) return;

      var raw = value.textContent.trim();
      var note = KPI_DETAIL[raw] || label.textContent.trim();
      var inner = document.createElement('div');
      inner.className = 'stat-card__inner';
      var front = document.createElement('div');
      front.className = 'stat-card__front';
      while (card.firstChild) front.appendChild(card.firstChild);

      var back = document.createElement('div');
      back.className = 'stat-card__back';
      var kick = document.createElement('span');
      kick.className = 'stat-card__backkick';
      kick.textContent = 'Что это значит';
      var p = document.createElement('p');
      p.textContent = note;
      var hint = document.createElement('span');
      hint.className = 'stat-card__backhint';
      hint.textContent = 'нажмите, чтобы вернуть';
      back.appendChild(kick);
      back.appendChild(p);
      back.appendChild(hint);

      inner.appendChild(front);
      inner.appendChild(back);
      card.appendChild(inner);
      card.classList.add('stat-card--flip');
      card.setAttribute('data-kpi-ready', '1');
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.setAttribute('aria-label', raw + ' — ' + label.textContent.trim() + '. Нажмите, чтобы увидеть пояснение.');
      card.setAttribute('aria-expanded', 'false');

      function toggle() {
        var open = card.classList.toggle('is-open');
        card.setAttribute('aria-expanded', open ? 'true' : 'false');
      }
      card.addEventListener('click', toggle);
      card.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
        if (e.key === 'Escape' && card.classList.contains('is-open')) { card.classList.remove('is-open'); card.setAttribute('aria-expanded', 'false'); }
      });

      value.setAttribute('data-count-final', raw);
      value.textContent = reduce ? raw : '0';
      if (!reduce) runCounter(value);
    });

    function runCounter(el) {
      var raw = el.getAttribute('data-count-final') || el.textContent;
      var m = raw.match(/^([\d\s\u00a0]+(?:,\d+)?)(.*)$/);
      if (!m) { el.textContent = raw; return; }
      var target = parseFloat(m[1].replace(/[\s\u00a0]/g, '').replace(',', '.'));
      if (!isFinite(target)) { el.textContent = raw; return; }
      var decimals = (m[1].split(',')[1] || '').length;
      var suffix = m[2] || '';
      var start = 0;
      var duration = 900;
      var done = false;

      function frame(now) {
        if (done) return;
        if (!start) start = now;
        var p = Math.min(1, (now - start) / duration);
        var eased = 1 - Math.pow(1 - p, 3);
        var val = (target * eased).toFixed(decimals).replace('.', ',');
        if (decimals === 0) val = val.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
        el.textContent = val + suffix;
        if (p < 1) requestAnimationFrame(frame);
        else { el.textContent = raw; done = true; }
      }

      function startCounter() {
        if (done) return;
        requestAnimationFrame(frame);
      }

      if (!('IntersectionObserver' in window)) { startCounter(); return; }
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          io.unobserve(entry.target);
          startCounter();
        });
      }, { threshold: .2 });
      io.observe(el.closest('.stat-card') || el);
    }
  }

  /* ─────────────────────────  Бюджет S&M → оплаты и ROMI  ───────────────────────── */

  function initFunnelCalc() {
    qsa(document, '[data-funnelcalc]').forEach(function (wrap) {
      var range = wrap.querySelector('[data-fb-range]');
      if (!range) return;
      var budgetOut = wrap.querySelector('[data-fb-budget]');
      var clientsOut = wrap.querySelector('[data-fb-clients]');
      var cacOut = wrap.querySelector('[data-fb-cac]');
      var romiOut = wrap.querySelector('[data-fb-romi]');
      var revenueOut = wrap.querySelector('[data-fb-revenue]');
      var note = wrap.querySelector('[data-fb-note]');
      var CAC = 278;
      var LTV = 10552;

      function fmt(n) {
        return Math.round(n).toLocaleString('ru-RU').replace(/\u00a0/g, ' ');
      }

      function calc() {
        var budget = +range.value;
        var clients = Math.round(budget / CAC);
        var revenue = clients * LTV;
        var romi = (LTV - CAC) / CAC * 100;
        if (budgetOut) budgetOut.textContent = fmt(budget) + ' BYN';
        if (clientsOut) clientsOut.textContent = fmt(clients);
        if (cacOut) cacOut.textContent = fmt(CAC);
        if (romiOut) romiOut.textContent = fmt(Math.floor(romi)) + '%';
        if (revenueOut) revenueOut.textContent = fmt(revenue);
        if (note) {
          note.textContent = 'Бюджет ' + fmt(budget) + ' BYN при CAC ≈ ' + fmt(CAC) +
            ' BYN даёт около ' + fmt(clients) + ' оплат. LTV 10 552 BYN и маржа 93,8% превращают этот поток в ' +
            fmt(revenue) + ' BYN выручки на горизонте жизни клиента.';
        }
      }

      range.addEventListener('input', calc);
      calc();
    });
  }

  /* ─────────────────────────  Радар конкурентов  ───────────────────────── */

  var RADAR_AXES = ['Смены', 'Зарплата', 'Финансы', 'Мобайл', 'Цена', 'Внедрение', 'Интеграции', 'HR', 'ПДн', 'Локализация'];

  var RADAR_PLAYERS = [
    { id: 'workdo', name: 'WorkDo', color: '#10b981', scores: [5, 5, 5, 5, 5, 5, 3, 2, 4, 5] },
    { id: '1c', name: '1С:ЗУП', color: '#f59e0b', scores: [4, 5, 4, 3, 2, 1, 5, 5, 4, 5] },
    { id: 'bitrix', name: 'Битрикс24', color: '#3b82f6', scores: [4, 3, 2, 4, 4, 3, 5, 3, 4, 5] },
    { id: 'bamboo', name: 'BambooHR', color: '#14b8a6', scores: [4, 3, 1, 4, 3, 3, 4, 5, 5, 1] },
    { id: 'yaware', name: 'Yaware', color: '#8b5cf6', scores: [3, 2, 1, 4, 3, 4, 3, 2, 4, 2] },
    { id: 'tanda', name: 'Tanda', color: '#ec4899', scores: [5, 2, 1, 5, 2, 4, 3, 3, 4, 1] },
    { id: 'yougile', name: 'YouGile / Jira', color: '#64748b', scores: [3, 1, 1, 3, 4, 3, 5, 1, 4, 3] }
  ];

  function initRadar() {
    qsa(document, '[data-radar]').forEach(function (wrap) {
      var svg = wrap.querySelector('[data-radar-svg]');
      var legend = wrap.querySelector('[data-radar-legend]');
      var readout = wrap.querySelector('[data-radar-readout]');
      if (!svg || !legend) return;

      var NS = 'http://www.w3.org/2000/svg';
      var cx = 180, cy = 168, radius = 118;
      var active = { workdo: true, '1c': true, bitrix: true, bamboo: true };
      var selected = 'workdo';

      function point(i, value) {
        var angle = -Math.PI / 2 + i * 2 * Math.PI / RADAR_AXES.length;
        var r = radius * value / 5;
        return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];
      }

      function el(name, attrs) {
        var node = document.createElementNS(NS, name);
        Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
        return node;
      }

      /* Сетка радара: кольца и лучи. */
      for (var level = 1; level <= 5; level++) {
        var pts = [];
        for (var i = 0; i < RADAR_AXES.length; i++) {
          var p = point(i, level);
          pts.push(p[0].toFixed(1) + ',' + p[1].toFixed(1));
        }
        svg.appendChild(el('polygon', { points: pts.join(' '), class: 'wd-radar__ring' }));
      }
      RADAR_AXES.forEach(function (axis, i) {
        var end = point(i, 5);
        svg.appendChild(el('line', {
          x1: cx, y1: cy, x2: end[0].toFixed(1), y2: end[1].toFixed(1), class: 'wd-radar__spoke'
        }));
        var label = point(i, 5.35);
        var text = el('text', {
          x: label[0].toFixed(1), y: label[1].toFixed(1), class: 'wd-radar__axis',
          'text-anchor': Math.abs(label[0] - cx) < 18 ? 'middle' : (label[0] > cx ? 'start' : 'end'),
          'dominant-baseline': 'middle'
        });
        text.textContent = axis;
        svg.appendChild(text);
      });

      var polyGroup = el('g', {});
      svg.appendChild(polyGroup);
      var polygons = {};

      RADAR_PLAYERS.forEach(function (player) {
        var pts = player.scores.map(function (v, i) {
          var p = point(i, v);
          return p[0].toFixed(1) + ',' + p[1].toFixed(1);
        }).join(' ');
        var poly = el('polygon', {
          points: pts, class: 'wd-radar__poly', fill: player.color,
          'fill-opacity': '.08', stroke: player.color, 'stroke-width': '2',
          'stroke-linejoin': 'round', 'data-player': player.id
        });
        poly.style.opacity = active[player.id] ? '1' : '0';
        polyGroup.appendChild(poly);
        polygons[player.id] = poly;
      });

      function total(player) {
        return player.scores.reduce(function (a, b) { return a + b; }, 0);
      }

      function topCriteria(player) {
        var pairs = player.scores.map(function (v, i) { return { i: i, v: v }; });
        pairs.sort(function (a, b) { return b.v - a.v; });
        return {
          strong: pairs.slice(0, 3).map(function (x) { return RADAR_AXES[x.i] + ' ' + x.v; }).join(' · '),
          weak: pairs.slice(-2).reverse().map(function (x) { return RADAR_AXES[x.i] + ' ' + x.v; }).join(' · ')
        };
      }

      function renderReadout() {
        var player = RADAR_PLAYERS.filter(function (p) { return p.id === selected; })[0] || RADAR_PLAYERS[0];
        var t = topCriteria(player);
        if (!readout) return;
        readout.innerHTML = '';
        var name = document.createElement('span');
        name.textContent = 'Выбранный игрок';
        var title = document.createElement('b');
        title.textContent = player.name;
        var score = document.createElement('div');
        score.className = 'wd-radar__score';
        var num = document.createElement('em');
        num.textContent = total(player);
        num.style.color = player.color;
        var denom = document.createElement('i');
        denom.textContent = 'из 50 баллов';
        score.appendChild(num);
        score.appendChild(denom);
        var p = document.createElement('p');
        p.textContent = 'Сильнее всего: ' + t.strong + '. Слабее: ' + t.weak + '.';
        var bars = document.createElement('div');
        bars.className = 'wd-radar__bars';
        RADAR_PLAYERS.filter(function (x) { return active[x.id]; }).forEach(function (x) {
          var row = document.createElement('div');
          row.className = 'wd-radar__bar';
          row.style.setProperty('--c', x.color);
          var label = document.createElement('span');
          label.textContent = x.name;
          var track = document.createElement('i');
          var fill = document.createElement('em');
          fill.style.width = (total(x) / 50 * 100).toFixed(1) + '%';
          track.appendChild(fill);
          var val = document.createElement('b');
          val.textContent = total(x);
          row.appendChild(label);
          row.appendChild(track);
          row.appendChild(val);
          bars.appendChild(row);
        });
        readout.appendChild(name);
        readout.appendChild(title);
        readout.appendChild(score);
        readout.appendChild(p);
        readout.appendChild(bars);
      }

      function sync() {
        RADAR_PLAYERS.forEach(function (p) {
          if (polygons[p.id]) polygons[p.id].style.opacity = active[p.id] ? '1' : '0';
        });
        qsa(legend, '[data-radar-player]').forEach(function (btn) {
          var on = !!active[btn.getAttribute('data-radar-player')];
          btn.classList.toggle('is-active', on);
          btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        renderReadout();
      }

      RADAR_PLAYERS.forEach(function (player) {
        var btn = document.createElement('button');
        btn.className = 'wd-radar__player' + (active[player.id] ? ' is-active' : '');
        btn.type = 'button';
        btn.setAttribute('data-radar-player', player.id);
        btn.style.setProperty('--c', player.color);
        var dot = document.createElement('i');
        var label = document.createElement('span');
        label.textContent = player.name;
        btn.appendChild(dot);
        btn.appendChild(label);
        btn.addEventListener('click', function () {
          if (active[player.id]) {
            var count = Object.keys(active).filter(function (k) { return active[k]; }).length;
            if (count <= 1) return;
            active[player.id] = false;
            if (!Object.keys(active).filter(function (k) { return active[k]; }).length) active[player.id] = true;
            if (selected === player.id) {
              selected = Object.keys(active).filter(function (k) { return active[k]; })[0] || player.id;
            }
          } else {
            active[player.id] = true;
            selected = player.id;
          }
          sync();
        });
        legend.appendChild(btn);
      });

      sync();
    });
  }

  /* ─────────────────────────  Goals, print и копирование ссылки  ───────────────────────── */

  function toast(message) {
    var el = document.querySelector('.wd-toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'wd-toast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add('is-visible');
    clearTimeout(el._timer);
    el._timer = setTimeout(function () { el.classList.remove('is-visible'); }, 2200);
  }

  var goalScrollTimer = null;

  function scrollToGoal(target) {
    var header = document.querySelector('.site-header');
    var offset = header ? Math.max(72, header.getBoundingClientRect().height + 16) : 96;
    var top = Math.max(0, target.getBoundingClientRect().top + window.pageYOffset - offset);
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (goalScrollTimer) { clearInterval(goalScrollTimer); goalScrollTimer = null; }
    if (reduce) { window.scrollTo(0, top); return; }
    try {
      window.scrollTo({ top: top, behavior: 'smooth' });
    } catch (err) {
      window.scrollTo(0, top);
      return;
    }
    /* Safari иногда «перелетает» длинную плавную прокрутку и уходит к концу
       страницы. Дожидаемся остановки и при необходимости доводим до цели.
       Ручной скролл или клавиша отменяют доводку. */
    var started = Date.now();
    var lastY = window.pageYOffset;
    var stable = 0;
    var cancelled = false;
    function cleanup() {
      window.removeEventListener('wheel', cancel);
      window.removeEventListener('touchstart', cancel);
      window.removeEventListener('keydown', cancel);
      if (goalScrollTimer) { clearInterval(goalScrollTimer); goalScrollTimer = null; }
    }
    function cancel() { cancelled = true; cleanup(); }
    window.addEventListener('wheel', cancel, { passive: true });
    window.addEventListener('touchstart', cancel, { passive: true });
    window.addEventListener('keydown', cancel);
    goalScrollTimer = setInterval(function () {
      if (cancelled) return;
      var y = window.pageYOffset;
      if (Math.abs(y - lastY) < 1) stable++;
      else stable = 0;
      lastY = y;
      if (stable >= 4 || Date.now() - started > 5000) {
        cleanup();
        var rect = target.getBoundingClientRect();
        if (rect.top < -8 || rect.top > 160) window.scrollTo(0, top);
      }
    }, 100);
  }

  function initGoals() {
    var cards = qsa(document, '[data-goal]');
    if (!cards.length) return;
    cards.forEach(function (card) {
      card.setAttribute('role', 'link');
      card.setAttribute('tabindex', '0');
      card.setAttribute('aria-label', 'Перейти к расчёту: ' + card.textContent.replace(/\s+/g, ' ').trim());
      function go() {
        cards.forEach(function (c) { c.classList.toggle('is-active', c === card); });
        var target = document.getElementById(card.getAttribute('data-target'));
        if (!target) return;
        scrollToGoal(target);
      }
      card.addEventListener('click', go);
      card.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); }
      });
    });
  }

  function initShare() {
    qsa(document, '[data-print]').forEach(function (btn) {
      btn.addEventListener('click', function () { window.print(); });
    });

    qsa(document, '[data-copy-link]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var url = window.location.href;
        function done() { toast('Ссылка скопирована'); }
        function fallback() {
          var input = document.createElement('textarea');
          input.value = url;
          input.style.position = 'fixed';
          input.style.opacity = '0';
          document.body.appendChild(input);
          input.select();
          try { document.execCommand('copy'); done(); }
          catch (err) { toast('Не удалось скопировать'); }
          document.body.removeChild(input);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(done).catch(fallback);
        } else fallback();
      });
    });

    window.addEventListener('beforeprint', function () {
      qsa(document, '#overviewStats .stat-card__value').forEach(function (el) {
        var final = el.getAttribute('data-count-final');
        if (final) el.textContent = final;
      });
    });
  }

  /* ─────────────────────────  Boot  ───────────────────────── */

  initChrome();
  initKpiCards();
  initFunnelCalc();
  initRadar();
  initGoals();
  initShare();
  initFlipCards();
  initCanvas();
  initPest();
  initForces();
  initDecks();
  initMiniDecks();
  initSwot();
  initTows();
  initTabs();
  initMatrix();
  initDonuts();
  initPyramid();
  initStages();
  initYears();
  initRisk();
  initTax();
  initPay();
  initChips();
  initReveal();
  initMap();
})();
