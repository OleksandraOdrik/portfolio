// builder.js — the cake builder page, in six steps.
// 1. Loads all options from the database (fetch → get_options.php, JSON)
// 2. Shows the controls for the current step
// 3. Redraws the cake picture after every change
// 4. Sends the finished design to add_to_cart.php (fetch, POST)

const main = document.querySelector('.builder-page');
const body = document.getElementById('step-body');
const cakeSvg = document.getElementById('builder-cake');
const priceEl = document.getElementById('total-price');
const servesEl = document.getElementById('total-serves');
const prevButton = document.getElementById('prev-step');
const nextButton = document.getElementById('next-step');
const addButton = document.getElementById('add-to-bag');

const STEPS = [
  { title: 'How many tiers?', sub: 'Then choose a size for each tier.' },
  { title: 'Choose the sponge', sub: 'Every tier can have its own flavour.' },
  { title: 'Choose the filling', sub: 'This goes between the layers of sponge.' },
  { title: 'Pick an icing colour', sub: 'Used for the drip and the piped cream.' },
  { title: 'Add decorations', sub: 'Toppers sit on the top tier.' },
  { title: 'Your cake', sub: 'Check everything, then add it to your bag.' },
];

let grouped = null;   // options grouped by type
let byId = null;      // options by option_id
let step = 0;         // current step (0 to 5)
let activeTier = 0;   // which tier is being edited (0 = bottom)

// The cake being built. Same shape as the designs stored in the database.
const design = { colour: null, tiers: [], decorations: {} };

const TIER_NAMES = { 1: ['Cake'], 2: ['Bottom', 'Top'], 3: ['Bottom', 'Middle', 'Top'] };
const money = (n) => `€${n.toFixed(2)}`;
const extra = (price) => (price > 0 ? `+${money(price)}` : 'Included');
const sizeRank = (sizeId) => grouped.size.findIndex((s) => s.option_id === sizeId);

loadOptions()
  .then((result) => {
    grouped = result.grouped;
    byId = result.byId;
    return startDesign();
  })
  .then(() => {
    showStep(0);
  })
  .catch((error) => {
    console.error('Error:', error);
    body.innerHTML = '<p class="loading">The builder could not load. Check that MySQL is running in XAMPP.</p>';
  });

// Start with a simple cake, or with a signature cake if ?from= was given
function startDesign() {
  design.colour = grouped.colour[0].option_id;
  design.tiers = [[grouped.size[1].option_id, grouped.flavour[0].option_id, grouped.filling[0].option_id]];
  setTierCount(Number(main.dataset.startTiers) || 1);
  activeTier = 0;

  const startFrom = Number(main.dataset.startFrom) || Number(new URLSearchParams(location.search).get('from'));
  if (!startFrom) return Promise.resolve();

  return fetch(`data/cake-${startFrom}.json`)
    .then((response) => response.json())
    .then((data) => {
      if (data.status !== 'success') return;
      design.colour = data.cake.design.colour;
      design.tiers = data.cake.design.tiers;
      design.decorations = { ...data.cake.design.decorations };
      document.getElementById('stage-note').textContent = `${data.cake.name.toLowerCase()} ♡`;
    });
}

// ---- Steps -------------------------------------------------------------------

function showStep(n) {
  step = n;
  document.getElementById('step-num').textContent = String(n + 1).padStart(2, '0');
  document.getElementById('step-title').textContent = STEPS[n].title;
  document.getElementById('step-sub').textContent = STEPS[n].sub;

  document.querySelectorAll('#steps button').forEach((button, i) => {
    button.classList.toggle('is-done', i < n);
    if (i === n) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });

  prevButton.disabled = n === 0;
  nextButton.hidden = n === STEPS.length - 1;
  addButton.hidden = n !== STEPS.length - 1;

  renderStep();
  update(false);
}

document.getElementById('steps').addEventListener('click', (event) => {
  const button = event.target.closest('[data-step]');
  if (button && grouped) showStep(Number(button.dataset.step));
});
prevButton.addEventListener('click', () => { if (step > 0) showStep(step - 1); });
nextButton.addEventListener('click', () => { if (step < STEPS.length - 1) showStep(step + 1); });

// ---- Drawing the controls for the current step -------------------------------

function renderStep() {
  const focusedId = document.activeElement && document.activeElement.id;
  if (activeTier >= design.tiers.length) activeTier = design.tiers.length - 1;

  const views = [stepSize, stepSponge, stepFilling, stepIcing, stepDecorations, stepReview];
  body.innerHTML = views[step]();

  // Put keyboard focus back where it was before the redraw
  if (focusedId) document.getElementById(focusedId)?.focus();
}

function stepSize() {
  const count = design.tiers.length;
  const names = TIER_NAMES[count];
  let html = `
    <div class="tier-tiles" role="radiogroup" aria-label="Number of tiers">
      ${[1, 2, 3].map((n) => `
        <label class="tier-tile">
          <input type="radio" name="tiers" id="tiers-${n}" value="${n}" ${n === count ? 'checked' : ''}>
          ${tierIcon(n)}
          <span><b>${n}</b>${n === 1 ? 'tier' : 'tiers'}</span>
        </label>`).join('')}
    </div>
    <h3 class="sub-title">Size of each tier</h3>`;

  // Show the top tier first, like the cake on the screen
  for (let i = count - 1; i >= 0; i--) {
    const belowRank = i > 0 ? sizeRank(design.tiers[i - 1][0]) : Infinity;
    html += `
      <fieldset class="size-row">
        <legend>${names[i]}${count > 1 ? ' tier' : ''}</legend>
        <div class="pills">
          ${grouped.size.map((s, rank) => `
            <label class="pill">
              <input type="radio" name="size-${i}" id="size-${i}-${s.option_id}" value="${s.option_id}" data-tier="${i}"
                     ${s.option_id === design.tiers[i][0] ? 'checked' : ''} ${rank > belowRank ? 'disabled' : ''}>
              <span>${s.name.replace(' inch', '″')}</span>
            </label>`).join('')}
        </div>
        <p class="size-note">${byId[design.tiers[i][0]].details} · ${money(byId[design.tiers[i][0]].price)}</p>
      </fieldset>`;
  }
  if (count > 1) html += '<p class="hint">A tier can’t be wider than the one below it.</p>';
  return html;
}

function tierSwitch() {
  const count = design.tiers.length;
  if (count < 2) return '';
  return `
    <div class="tier-switch" role="tablist" aria-label="Choose a tier">
      ${TIER_NAMES[count].map((name, i) => `
        <button type="button" role="tab" id="tab-${i}" data-tier-tab="${i}" aria-selected="${i === activeTier}">${name}</button>`).join('')}
    </div>`;
}

// One row of the option list: picture, name, price and a round radio button
function optionRow(type, option, checked, picture) {
  return `
    <label class="opt-row">
      ${picture}
      <span class="opt-text">
        <span class="opt-name">${option.name}</span>
        <span class="opt-sub">${option.details ? `${option.details} · ` : ''}${extra(option.price)}</span>
      </span>
      <input type="radio" name="${type}" id="${type}-${option.option_id}" value="${option.option_id}" ${checked ? 'checked' : ''}>
      <span class="radio" aria-hidden="true"></span>
    </label>`;
}

function stepSponge() {
  const current = design.tiers[activeTier][1];
  return tierSwitch() + `<div class="opt-list">
    ${grouped.flavour.map((f) => optionRow('flavour', f, f.option_id === current, `<img class="opt-pic" src="${f.image}" alt="">`)).join('')}
  </div>`;
}

function stepFilling() {
  const current = design.tiers[activeTier][2];
  return tierSwitch() + `<div class="opt-list">
    ${grouped.filling.map((f) => optionRow('filling', f, f.option_id === current, `<img class="opt-pic" src="${f.image}" alt="">`)).join('')}
  </div>`;
}

function stepIcing() {
  return `<div class="opt-list">
    ${grouped.colour.map((c) => optionRow('colour', c, c.option_id === design.colour,
      `<span class="opt-pic swatch ${c.slug === 'chrome' ? 'is-chrome' : ''}" style="background:${c.hex_colour}"></span>`)).join('')}
  </div>`;
}

function stepDecorations() {
  return `<div class="opt-list">
    ${grouped.decoration.map((d) => {
      const qty = Number(design.decorations[d.option_id] || 0);
      const priceText = d.max_qty > 1 ? `${money(d.price)} each` : money(d.price);
      const control = d.max_qty > 1
        ? `<div class="stepper">
             <button type="button" id="less-${d.option_id}" data-deco="${d.option_id}" data-step-by="-1" aria-label="One less ${d.name}" ${qty === 0 ? 'disabled' : ''}>−</button>
             <output aria-live="polite">${qty}</output>
             <button type="button" id="more-${d.option_id}" data-deco="${d.option_id}" data-step-by="1" aria-label="One more ${d.name}" ${qty >= d.max_qty ? 'disabled' : ''}>+</button>
           </div>`
        : `<label class="switch">
             <input type="checkbox" id="deco-${d.option_id}" data-deco-toggle="${d.option_id}" ${qty ? 'checked' : ''}>
             <span class="switch-track" aria-hidden="true"></span>
             <span class="visually-hidden">${d.name}</span>
           </label>`;
      return `
        <div class="opt-row is-static">
          <img class="opt-pic" src="${d.image}" alt="">
          <span class="opt-text">
            <span class="opt-name">${d.name}</span>
            <span class="opt-sub">${d.details ? `${d.details} · ` : ''}${priceText}</span>
          </span>
          ${control}
        </div>`;
    }).join('')}
  </div>`;
}

function stepReview() {
  const names = TIER_NAMES[design.tiers.length];
  let rows = '';
  for (let i = design.tiers.length - 1; i >= 0; i--) {
    const [size, flavour, filling] = design.tiers[i];
    rows += `
      <li>
        <img class="opt-pic" src="${byId[flavour].image}" alt="">
        <span><b>${names[i]}${design.tiers.length > 1 ? ' tier' : ''}</b>
          ${byId[size].name}, ${byId[flavour].name.toLowerCase()} with ${byId[filling].name.toLowerCase()}</span>
        <button type="button" class="link-btn" data-goto="1" data-goto-tier="${i}">Edit</button>
      </li>`;
  }
  const colour = byId[design.colour];
  rows += `
    <li>
      <span class="opt-pic swatch ${colour.slug === 'chrome' ? 'is-chrome' : ''}" style="background:${colour.hex_colour}"></span>
      <span><b>Icing</b>${colour.name}</span>
      <button type="button" class="link-btn" data-goto="3">Edit</button>
    </li>`;
  const decos = Object.entries(design.decorations);
  rows += `
    <li>
      <img class="opt-pic" src="${decos.length ? byId[decos[0][0]].image : 'images/options/hearts.svg'}" alt="">
      <span><b>Decorations</b>${decos.length
        ? decos.map(([id, qty]) => (byId[id].max_qty > 1 ? `${byId[id].name} × ${qty}` : byId[id].name)).join(', ')
        : 'None'}</span>
      <button type="button" class="link-btn" data-goto="4">Edit</button>
    </li>`;
  return `<ul class="review-list">${rows}</ul>`;
}

// Small white cake icons for 1, 2 or 3 tiers
function tierIcon(n) {
  const widths = [34, 26, 18];
  let y = 46;
  let shapes = '';
  for (let i = 0; i < n; i++) {
    const w = widths[i + (3 - n)];
    y -= 12;
    shapes += `<rect x="${30 - w / 2}" y="${y}" width="${w}" height="12" rx="2.5"/>`;
  }
  return `<svg class="tier-icon" viewBox="0 0 60 54" aria-hidden="true"><ellipse cx="30" cy="48" rx="22" ry="3"/>${shapes}</svg>`;
}

// ---- Reacting to changes ----------------------------------------------------

body.addEventListener('change', (event) => {
  const input = event.target;
  const value = Number(input.value);

  if (input.name === 'tiers') {
    setTierCount(value);
  } else if (input.name.startsWith('size-')) {
    const i = Number(input.dataset.tier);
    design.tiers[i][0] = value;
    // Make the tiers above smaller if they are now too big
    for (let k = i + 1; k < design.tiers.length; k++) {
      if (sizeRank(design.tiers[k][0]) > sizeRank(design.tiers[k - 1][0])) design.tiers[k][0] = design.tiers[k - 1][0];
    }
    activeTier = i;
  } else if (input.name === 'flavour') {
    design.tiers[activeTier][1] = value;
  } else if (input.name === 'filling') {
    design.tiers[activeTier][2] = value;
  } else if (input.name === 'colour') {
    design.colour = value;
  } else if (input.dataset.decoToggle) {
    setDecoration(input.dataset.decoToggle, input.checked ? 1 : 0);
  } else {
    return;
  }
  renderStep();
  update();
});

body.addEventListener('click', (event) => {
  const tab = event.target.closest('[data-tier-tab]');
  if (tab) {
    activeTier = Number(tab.dataset.tierTab);
    renderStep();
    update(false);
    return;
  }
  const stepper = event.target.closest('[data-step-by]');
  if (stepper) {
    const id = stepper.dataset.deco;
    const next = Math.max(0, Math.min(byId[id].max_qty, Number(design.decorations[id] || 0) + Number(stepper.dataset.stepBy)));
    setDecoration(id, next);
    renderStep();
    update();
    return;
  }
  const goto = event.target.closest('[data-goto]');
  if (goto) {
    if (goto.dataset.gotoTier) activeTier = Number(goto.dataset.gotoTier);
    showStep(Number(goto.dataset.goto));
  }
});

// Click a tier on the picture to change its sponge
cakeSvg.addEventListener('click', (event) => {
  const tierGroup = event.target.closest('.tier');
  if (!tierGroup || design.tiers.length < 2) return;
  activeTier = Number(tierGroup.dataset.tier);
  showStep(step === 1 || step === 2 ? step : 1);
});

function setTierCount(count) {
  const adding = count > design.tiers.length;
  while (design.tiers.length > count) design.tiers.pop();
  while (design.tiers.length < count) {
    // A new tier goes on top, with a different sponge so the layers are easy to see
    const below = design.tiers[design.tiers.length - 1];
    const nextFlavour = grouped.flavour[(design.tiers.length * 2) % grouped.flavour.length].option_id;
    design.tiers.push([below[0], nextFlavour, below[2]]);
  }
  if (adding) {
    // Sizes go down like steps: the bottom tier grows if needed,
    // and each tier above is one size smaller than the tier under it.
    let rank = Math.min(grouped.size.length - 1, Math.max(sizeRank(design.tiers[0][0]), count - 1));
    design.tiers.forEach((tier) => {
      tier[0] = grouped.size[rank].option_id;
      rank = Math.max(0, rank - 1);
    });
    activeTier = count - 1;
  }
}

function setDecoration(id, qty) {
  if (qty > 0) design.decorations[id] = qty;
  else delete design.decorations[id];
}

// Redraw the cake and the price
function update(animate = true) {
  const highlight = step === 1 || step === 2 ? activeTier : -1;
  CakeRender.draw(cakeSvg, design, byId, { animate, activeTier: highlight });

  let price = byId[design.colour].price;
  let serves = 0;
  design.tiers.forEach(([size, flavour, filling]) => {
    price += byId[size].price + byId[flavour].price + byId[filling].price;
    serves += parseInt(byId[size].details.replace(/\D/g, ''), 10) || 0;
  });
  Object.entries(design.decorations).forEach(([id, qty]) => { price += byId[id].price * qty; });

  priceEl.textContent = money(price);
  servesEl.textContent = `Serves ${serves}`;
  document.getElementById('stage-hint').hidden = design.tiers.length < 2;
}

// ---- Add to bag ------------------------------------------------------------

addButton.addEventListener('click', () => {
  const formData = new FormData();
  formData.append('design', JSON.stringify(design));
  addButton.disabled = true;
  addToBag(formData).finally(() => { addButton.disabled = false; });
});
