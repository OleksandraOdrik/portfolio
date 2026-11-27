// main.js — things every page needs: mobile menu, scroll animations,
// the bag counter, pop-up messages and the shared fetch helpers.

// Mobile menu
const menuButton = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav');
menuButton?.addEventListener('click', () => {
  const isOpen = nav.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', String(isOpen));
});
nav?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
  nav.classList.remove('open');
  menuButton?.setAttribute('aria-expanded', 'false');
}));

// Animate sections as they scroll into view (skipped if the visitor prefers less motion)
const motionOK = 'IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const revealObserver = motionOK ? new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' }) : null;

if (motionOK) document.body.classList.add('js-motion');

// Call this for elements added later (e.g. product cards loaded with fetch)
function watchReveal(root = document) {
  root.querySelectorAll('.reveal, .product').forEach((element, index) => {
    if (!revealObserver) {
      element.classList.add('is-visible');
      return;
    }
    if (element.classList.contains('product')) element.style.transitionDelay = `${(index % 4) * 110}ms`;
    revealObserver.observe(element);
  });
}
watchReveal();

// Update the number next to the bag and give it a little bounce
function updateBagCount(count) {
  const badge = document.getElementById('bag-count');
  if (!badge) return;
  badge.textContent = count;
  const link = badge.closest('.bag');
  link.classList.remove('bump');
  void link.offsetWidth; // restart the animation
  link.classList.add('bump');
}

// Show a short message at the bottom of the screen.
// "html" comes from our own PHP pages (already escaped there).
let toastTimer;
function showToast(html, isError = false) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.innerHTML = html;
  toast.classList.toggle('is-error', isError);
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 3200);
}

// Get every option from the database (sizes, flavours...) via fetch.
// Returns { grouped, byId } or throws an error.
function loadOptions() {
  return fetch('data/options.json')
    .then((response) => {
      if (!response.ok) throw new Error('Network response was not ok.');
      return response.json();
    })
    .then((data) => {
      if (data.status !== 'success') throw new Error('Options could not be loaded.');
      return { grouped: data.options, byId: CakeRender.indexOptions(data.options) };
    });
}

// Send a cake to add_to_cart.php. "formData" holds either signature_id or design.
function addToBag(formData) {
  // Portfolio demo: the real bag runs on PHP sessions, so here we only show a message.
  showToast('This is a portfolio demo — the bag and checkout work in the full PHP version ♡');
  return Promise.resolve({ status: 'demo' });
}
