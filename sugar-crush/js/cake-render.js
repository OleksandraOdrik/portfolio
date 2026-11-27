// cake-render.js — draws a cake as an SVG picture.
// Used by the builder, the signature cakes on the home page and the bag.
//
// A "design" looks like this (all numbers are option_id values from the database):
//   { colour: 30, tiers: [[2, 12, 22], [1, 10, 20]], decorations: { "40": 5 } }
// tiers[0] is the bottom tier: [size_id, flavour_id, filling_id].
//
// "options" is the list of options from get_options.php, keyed by option_id.

const CakeRender = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  let uid = 0;

  // Picture width of each size, in SVG units (the picture is 400 wide)
  const SIZE_WIDTH = { s6: 150, s8: 200, s10: 248, s12: 296 };
  const TIER_HEIGHT = 74;
  const PLATE_Y = 360; // where the bottom tier sits

  // Small helper to create an SVG element with attributes
  function el(name, attrs = {}, parent) {
    const node = document.createElementNS(NS, name);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (parent) parent.appendChild(node);
    return node;
  }

  // A repeatable "random" number, so drips look the same every time for the same tier
  function seeded(seed) {
    let s = seed * 9301 + 49297;
    return () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
  }

  // Shared colour gradients for one picture
  function addDefs(svg, id) {
    const defs = el('defs', {}, svg);

    const chrome = el('linearGradient', { id: `${id}-chrome`, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    [['0', '#ffffff'], ['.32', '#e4e7ef'], ['.5', '#9da3b4'], ['.56', '#f5f6fa'], ['.78', '#c3c8d4'], ['1', '#7b8192']]
      .forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, chrome));

    const chromeSide = el('linearGradient', { id: `${id}-chromeSide`, x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
    [['0', '#8d93a3'], ['.18', '#f7f8fb'], ['.38', '#c9cdd8'], ['.62', '#eef0f5'], ['.85', '#a3a9b8'], ['1', '#6f7585']]
      .forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, chromeSide));

    // Shading that makes a flat colour look round
    const shade = el('linearGradient', { id: `${id}-shade`, x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
    [['0', '#000', '.28'], ['.22', '#fff', '.18'], ['.36', '#fff', '.05'], ['.7', '#000', '.04'], ['1', '#000', '.32']]
      .forEach(([o, c, a]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }, shade));

    const pearl = el('radialGradient', { id: `${id}-pearl`, cx: '.35', cy: '.3', r: '.75' }, defs);
    [['0', '#ffffff'], ['.6', '#f3eef2'], ['1', '#c9bfc8']].forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, pearl));

    // Makes every line slightly wobbly, like it was drawn by hand
    const wobble = el('filter', { id: `${id}-wobble`, x: '-5%', y: '-5%', width: '110%', height: '110%' }, defs);
    el('feTurbulence', { type: 'fractalNoise', baseFrequency: '.035', numOctaves: 2, seed: 3, result: 'noise' }, wobble);
    el('feDisplacementMap', { in: 'SourceGraphic', in2: 'noise', scale: 6 }, wobble);

    const blur = el('filter', { id: `${id}-blur`, x: '-20%', y: '-50%', width: '140%', height: '200%' }, defs);
    el('feGaussianBlur', { stdDeviation: 6 }, blur);
  }

  // The silver cake stand
  function drawStand(svg, id) {
    const g = el('g', { class: 'stand' }, svg);
    el('ellipse', { cx: 200, cy: 402, rx: 130, ry: 8, fill: '#7b3b58', opacity: '.22', filter: `url(#${id}-blur)` }, g);
    // foot, stem and plate of a pedestal cake stand
    el('ellipse', { cx: 200, cy: 398, rx: 62, ry: 9, fill: `url(#${id}-chromeSide)` }, g);
    el('path', { d: 'M150 397 Q200 380 250 397 Z', fill: `url(#${id}-chrome)` }, g);
    el('path', { d: 'M188 388 L184 378 Q200 372 216 378 L212 388 Z', fill: `url(#${id}-chromeSide)` }, g);
    el('ellipse', { cx: 200, cy: 378, rx: 22, ry: 5, fill: `url(#${id}-chrome)` }, g);
    el('path', { d: 'M192 378 L194 370 L206 370 L208 378 Z', fill: `url(#${id}-chromeSide)` }, g);
    el('ellipse', { cx: 200, cy: PLATE_Y + 7, rx: 176, ry: 19, fill: `url(#${id}-chromeSide)` }, g);
    el('ellipse', { cx: 200, cy: PLATE_Y + 2, rx: 176, ry: 18, fill: `url(#${id}-chrome)` }, g);
    // beaded rim
    for (let i = 0; i <= 36; i++) {
      const u = i / 36;
      el('circle', { cx: (200 - 176 * Math.cos(Math.PI * u)).toFixed(1), cy: (PLATE_Y + 4 + 18 * Math.sin(Math.PI * u)).toFixed(1), r: 2.6, fill: `url(#${id}-pearl)`, opacity: '.9' }, g);
    }
    el('ellipse', { cx: 176, cy: PLATE_Y - 3, rx: 120, ry: 6, fill: '#fff', opacity: '.55' }, g);
  }

  // A swirl of piped cream
  function rosette(parent, x, y, r, colour, isChrome, id) {
    const g = el('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` }, parent);
    el('ellipse', { cx: 0, cy: 0, rx: r, ry: r * 0.82, fill: isChrome ? `url(#${id}-chrome)` : colour }, g);
    el('path', {
      d: `M${-r * 0.7} ${r * 0.1} C${-r * 0.6} ${-r * 0.7} ${r * 0.6} ${-r * 0.7} ${r * 0.55} 0 C${r * 0.5} ${r * 0.5} ${-r * 0.2} ${r * 0.5} ${-r * 0.15} ${-r * 0.05}`,
      fill: 'none', stroke: '#000', 'stroke-opacity': '.13', 'stroke-width': r * 0.18, 'stroke-linecap': 'round',
    }, g);
    el('ellipse', { cx: -r * 0.3, cy: -r * 0.35, rx: r * 0.32, ry: r * 0.2, fill: '#fff', opacity: '.75' }, g);
  }

  // Points along the front edge of an ellipse: u = 0 (left) to 1 (right)
  const frontX = (cx, rx, u) => cx - rx * Math.cos(Math.PI * u);
  const frontY = (cy, ry, u) => cy + ry * Math.sin(Math.PI * u);

  function drawTier(parent, id, opt) {
    const { cx, base, w, h, sponge, filling, icing, isChrome, seed } = opt;
    const rx = w / 2;
    const ry = w * 0.085;
    const top = base - h;
    const x0 = cx - rx;
    const x1 = cx + rx;

    // Sponge (the side of the tier)
    const side = `M${x0} ${top} L${x0} ${base} A${rx} ${ry} 0 0 0 ${x1} ${base} L${x1} ${top} Z`;
    el('path', { d: side, fill: sponge, class: 'sponge' }, parent);

    // Filling stripe in the middle of the tier
    const m = top + h * 0.58;
    el('path', {
      d: `M${x0} ${m - 4} A${rx} ${ry} 0 0 0 ${x1} ${m - 4} L${x1} ${m + 4} A${rx} ${ry} 0 0 1 ${x0} ${m + 4} Z`,
      fill: filling, class: 'filling',
    }, parent);

    el('path', { d: side, fill: `url(#${id}-shade)` }, parent);

    // Icing: flat top plus drips running down the front
    const rand = seeded(seed);
    const drips = [];
    for (let u = 0.04; u < 0.98; u += 0.07 + rand() * 0.05) {
      drips.push({ u, len: 8 + rand() * h * 0.32 });
    }
    const steps = 90;
    let d = `M${x0} ${top}`;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      let drop = 7;
      for (const drip of drips) drop += drip.len * Math.exp(-(((u - drip.u) / 0.022) ** 2));
      d += ` L${frontX(cx, rx, u).toFixed(1)} ${(frontY(top, ry, u) + drop * Math.sin(Math.PI * Math.min(u * 6, 1) / 2) * Math.sin(Math.PI * Math.min((1 - u) * 6, 1) / 2)).toFixed(1)}`;
    }
    d += ` L${x1} ${top} A${rx} ${ry} 0 0 0 ${x0} ${top} Z`;
    el('path', { d, fill: isChrome ? `url(#${id}-chromeSide)` : icing, class: 'icing' }, parent);
    if (!isChrome) el('path', { d, fill: `url(#${id}-shade)`, opacity: '.6' }, parent);

    el('ellipse', { cx, cy: top, rx, ry, fill: isChrome ? `url(#${id}-chrome)` : icing, class: 'icing' }, parent);
    // Glossy shine on top
    el('ellipse', { cx: cx - rx * 0.18, cy: top - ry * 0.15, rx: rx * 0.55, ry: ry * 0.42, fill: '#fff', opacity: isChrome ? '.7' : '.35' }, parent);

    // Piped rosettes around the top edge: back row first, then the front row
    const count = Math.round(w / 15);
    const r = 7.2;
    const rosetteColour = isChrome ? '#e9ebf1' : icing;
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) / count;
      rosette(parent, frontX(cx, rx - 3, u), top - (ry - 2) * Math.sin(Math.PI * u) - 2, r * 0.85, rosetteColour, isChrome, id);
    }
    for (let i = 0; i <= count; i++) {
      const u = i / count;
      rosette(parent, frontX(cx, rx - 2, u), frontY(top, ry - 1, u) - 2, r, rosetteColour, isChrome, id);
    }

    return { rx, ry, top, x0, x1 };
  }

  // ---- Decorations ------------------------------------------------------

  function heart(parent, id, x, y, s) {
    const g = el('g', { transform: `translate(${x} ${y}) scale(${s})`, class: 'deco' }, parent);
    const path = 'M0 6 C-8 -1 -10 -7 -5 -9.5 C-2 -11 0 -9 0 -7 C0 -9 2 -11 5 -9.5 C10 -7 8 -1 0 6 Z';
    el('path', { d: path, fill: `url(#${id}-chrome)`, stroke: '#7b8192', 'stroke-width': '.6' }, g);
    el('ellipse', { cx: -4, cy: -6.5, rx: 2, ry: 1.2, fill: '#fff', opacity: '.9', transform: 'rotate(-30 -4 -6.5)' }, g);
  }

  function strawberry(parent, x, y, s) {
    const g = el('g', { transform: `translate(${x} ${y}) scale(${s})`, class: 'deco' }, parent);
    el('path', { d: 'M0 9 C-8 4 -9 -4 -6 -6 C-3 -8 3 -8 6 -6 C9 -4 8 4 0 9 Z', fill: '#e2364f' }, g);
    el('path', { d: 'M-6 -6 L-2 -9 L0 -6 L2 -9 L6 -6 L0 -4 Z', fill: '#4f9e4a' }, g);
    [[-3, -1], [2, -2], [-1, 3], [3, 2]].forEach(([a, b]) => el('ellipse', { cx: a, cy: b, rx: .7, ry: 1, fill: '#ffd56a' }, g));
    el('ellipse', { cx: -3, cy: -3, rx: 1.6, ry: 2.4, fill: '#fff', opacity: '.35' }, g);
  }

  function cherry(parent, x, y, s) {
    const g = el('g', { transform: `translate(${x} ${y}) scale(${s})`, class: 'deco' }, parent);
    el('path', { d: 'M0 -2 Q2 -12 7 -16', stroke: '#4b6b2e', 'stroke-width': 1.4, fill: 'none', 'stroke-linecap': 'round' }, g);
    el('circle', { cx: 0, cy: 2, r: 6.5, fill: '#b3132e' }, g);
    el('ellipse', { cx: -2.2, cy: -.6, rx: 1.8, ry: 2.4, fill: '#fff', opacity: '.55' }, g);
  }

  function candle(parent, x, y, s, i) {
    const g = el('g', { transform: `translate(${x} ${y}) scale(${s})`, class: 'deco' }, parent);
    const colours = ['#f7b8cc', '#c5e1f6', '#d8c4f4', '#fbeaae'];
    el('rect', { x: -2.5, y: -30, width: 5, height: 30, rx: 1.5, fill: colours[i % colours.length] }, g);
    for (let k = -26; k < 0; k += 7) el('path', { d: `M-2.5 ${k} L2.5 ${k - 3}`, stroke: '#fff', 'stroke-width': 1.4 }, g);
    el('path', { d: 'M0 -30 L0 -33', stroke: '#2a1622', 'stroke-width': .8 }, g);
    el('path', { d: 'M0 -44 C4 -38 3 -34 0 -33 C-3 -34 -4 -38 0 -44 Z', fill: '#ffb347', class: 'flame' }, g);
    el('path', { d: 'M0 -40 C2 -37 1.5 -35 0 -34.5 C-1.5 -35 -2 -37 0 -40 Z', fill: '#fff5c2', class: 'flame' }, g);
  }

  function pearls(parent, id, cx, base, rx, ry) {
    const g = el('g', { class: 'deco pearls' }, parent);
    const count = Math.round(rx / 7);
    for (let i = 0; i <= count; i++) {
      const u = i / count;
      el('circle', { cx: frontX(cx, rx, u).toFixed(1), cy: (frontY(base, ry, u) - 3).toFixed(1), r: 3.6, fill: `url(#${id}-pearl)` }, g);
    }
  }

  function bow(parent, cx, y, colour) {
    const g = el('g', { transform: `translate(${cx} ${y})`, class: 'deco' }, parent);
    el('path', { d: 'M-3 2 L-12 26 L-6 23 L-3 29 L1 4 Z', fill: colour }, g);
    el('path', { d: 'M3 2 L12 26 L6 23 L3 29 L-1 4 Z', fill: colour }, g);
    el('path', { d: 'M0 0 C-10 -14 -26 -10 -24 0 C-22 8 -10 6 0 0 Z', fill: colour }, g);
    el('path', { d: 'M0 0 C10 -14 26 -10 24 0 C22 8 10 6 0 0 Z', fill: colour }, g);
    el('path', { d: 'M-20 -3 C-15 -8 -8 -6 -4 -2', stroke: '#fff', 'stroke-opacity': '.35', 'stroke-width': 1.5, fill: 'none' }, g);
    el('ellipse', { cx: 0, cy: 0, rx: 5, ry: 4.5, fill: colour, stroke: '#000', 'stroke-opacity': '.25' }, g);
  }

  // ---- Main draw function ----------------------------------------------

  /**
   * Draw "design" into the <svg> element "svg".
   * settings.animate = true makes new tiers drop in and changed tiers bounce.
   * settings.activeTier = index of the tier to highlight (builder only).
   */
  function draw(svg, design, options, settings = {}) {
    const id = svg.dataset.renderId || (svg.dataset.renderId = `cake${++uid}`);
    const previous = svg._previous || { tiers: [], decorations: {}, colour: null };

    svg.innerHTML = '';
    svg.setAttribute('viewBox', '0 0 400 410');
    addDefs(svg, id);
    drawStand(svg, id);

    const colour = options[design.colour];
    const icing = colour ? colour.hex_colour : '#f9c3d2';
    const isChrome = colour && colour.slug === 'chrome';
    const decorations = Array.isArray(design.decorations) ? {} : (design.decorations || {});
    const qty = (slug) => {
      const found = Object.entries(decorations).find(([decoId]) => options[decoId] && options[decoId].slug === slug);
      return found ? Number(found[1]) : 0;
    };

    const tierCount = design.tiers.length;
    const height = tierCount === 1 ? TIER_HEIGHT + 14 : TIER_HEIGHT;
    let base = PLATE_Y;
    let topTier = null;
    const tierKeys = [];

    design.tiers.forEach((tier, i) => {
      const [sizeId, flavourId, fillingId] = tier;
      const size = options[sizeId];
      const w = (size && SIZE_WIDTH[size.slug]) || 200;
      const key = `${tier.join('-')}|${design.colour}`;
      tierKeys.push(key);

      const g = el('g', { class: 'tier', 'data-tier': i }, svg);
      if (settings.animate) {
        if (i >= previous.tiers.length) {
          g.classList.add('tier-drop');
        } else if (previous.tiers[i] !== key) {
          g.classList.add('tier-bounce');
        }
      }
      if (settings.activeTier === i && tierCount > 1) g.classList.add('is-active');

      const box = drawTier(g, id, {
        cx: 200, base, w, h: height,
        sponge: (options[flavourId] || {}).hex_colour || '#f5e3bf',
        filling: (options[fillingId] || {}).hex_colour || '#fff6e6',
        icing, isChrome, seed: i + 3,
      });

      if (qty('pearls')) pearls(g, id, 200, base, box.rx, box.ry);
      if (i === 0 && qty('bow')) bow(g, 200, base - height * 0.38 + box.ry, '#2a1622');

      topTier = { ...box, g };
      base -= height;
    });

    // Toppers on the top tier: hearts, strawberries, cherries and candles
    if (topTier) {
      const toppers = [];
      const add = (slug, n) => { for (let k = 0; k < n; k++) toppers.push({ slug, k }); };
      add('candles', qty('candles'));
      add('hearts', qty('hearts'));
      add('strawberries', qty('strawberries'));
      add('cherries', qty('cherries'));

      // Spread them in a ring on top of the cake, drawing the back ones first
      const ringX = topTier.rx * 0.66;
      const ringY = topTier.ry * 0.62;
      const scale = Math.max(0.9, Math.min(1.45, topTier.rx / 70));
      const placed = toppers.map((t, n) => {
        const angle = Math.PI * 0.5 + (n / Math.max(toppers.length, 1)) * Math.PI * 2 + (toppers.length === 2 ? Math.PI * 0.5 : 0);
        const r = toppers.length === 1 ? 0 : 1;
        return { ...t, x: 200 + Math.cos(angle) * ringX * r, y: topTier.top + Math.sin(angle) * ringY * r };
      }).sort((a, b) => a.y - b.y);

      const layer = el('g', { class: 'toppers' }, topTier.g);
      placed.forEach((t) => {
        const before = layer.childNodes.length;
        if (t.slug === 'hearts') heart(layer, id, t.x, t.y - 6 * scale, scale * 1.1);
        if (t.slug === 'strawberries') strawberry(layer, t.x, t.y - 5 * scale, scale);
        if (t.slug === 'cherries') cherry(layer, t.x, t.y - 3 * scale, scale);
        if (t.slug === 'candles') candle(layer, t.x, t.y + 2, scale * 0.9, t.k);
        // Pop in only the toppers that were just added
        const node = layer.childNodes[before];
        const prevCount = previous.decorations[t.slug] || 0;
        if (settings.animate && node && t.k >= prevCount) {
          node.classList.add('deco-pop');
        }
      });
    }

    sketchify(svg, id);

    svg._previous = {
      tiers: tierKeys,
      colour: design.colour,
      decorations: { hearts: qty('hearts'), strawberries: qty('strawberries'), cherries: qty('cherries'), candles: qty('candles') },
    };
  }

  // Turn the picture into a hand-drawn sketch: ink outlines, flat colours,
  // no glossy shading, and slightly wobbly lines.
  const INK = '#24171b';
  function sketchify(svg, id) {
    svg.querySelectorAll('.tier path, .tier ellipse, .tier circle, .tier rect, .stand path, .stand ellipse, .stand circle').forEach((node) => {
      const fill = node.getAttribute('fill') || '';
      // remove the soft shading and shine: a drawing doesn't need them
      if (fill.includes('-shade') || (node.getAttribute('opacity') && fill === '#fff')) {
        node.remove();
        return;
      }
      if (node.closest('.stand')) {
        if (node.getAttribute('filter')) { node.remove(); return; } // the blurred shadow
        node.setAttribute('fill', '#ece6dc');
      }
      if (fill.includes('-chromeSide') || fill.includes('-chrome)')) node.setAttribute('fill', '#dcdde3');
      if (fill.includes('-pearl')) node.setAttribute('fill', '#fbf8f3');
      if (!node.getAttribute('stroke') || node.getAttribute('stroke') === '#7b8192') {
        const small = node.tagName === 'circle' || node.closest('.deco') || Number(node.getAttribute('rx') || 99) < 12;
        node.setAttribute('stroke', INK);
        node.setAttribute('stroke-width', small ? 1.3 : 2.2);
        node.setAttribute('stroke-linejoin', 'round');
        node.setAttribute('vector-effect', 'non-scaling-stroke');
      }
    });
    // rosette swirls: keep them as a light pen line
    svg.querySelectorAll('.tier path[stroke="#000"]').forEach((node) => {
      node.setAttribute('stroke', INK);
      node.setAttribute('stroke-opacity', '.55');
    });
    svg.querySelectorAll(':scope > g').forEach((g) => g.setAttribute('filter', `url(#${id}-wobble)`));
  }

  // Draw every <svg class="cake-svg" data-design="..."> inside "root"
  function drawAll(root, options) {
    root.querySelectorAll('svg.cake-svg[data-design]').forEach((svg) => {
      try {
        draw(svg, JSON.parse(svg.dataset.design), options);
      } catch (error) {
        console.error('Could not draw cake', error);
      }
    });
  }

  // Turn the grouped JSON from get_options.php into one lookup by option_id
  function indexOptions(grouped) {
    const byId = {};
    Object.values(grouped).forEach((list) => list.forEach((o) => { byId[o.option_id] = o; }));
    return byId;
  }

  return { draw, drawAll, indexOptions };
})();
