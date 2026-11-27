// ───────────── Projects data ─────────────
// To add a project: copy one object, change the fields, and put the image/video in /assets.
const projects = [
  {cat:'3d', title:'The Fashion Model', category:'3D Modelling · Blender', image:'model.jpg', video:'model-turntable.mp4',
   tools:'Blender · Mesh Modelling · Materials · Lighting',
   description:'A stylised, fashion-inspired character created from basic mesh geometry. I developed the face, body, clothing and accessories, then built a pink runway-inspired scene to present the final model. The process involved Mirror and Subdivision Surface modifiers, texture painting and solving modelling challenges independently.',
   more:'The final presentation includes a 360° turntable animation to showcase the character from every angle.'},
  {cat:'3d', title:'Runway in Motion', category:'Character Animation · Blender', image:'runway-new.jpg', video:'runway-walk.mp4',
   tools:'Blender · Rigging · Keyframe Animation',
   description:'Building on my original character, I created a walking animation for a fashion runway. I rebuilt parts of the model to solve rigging issues, experimented with automatic weights and bone parenting, and animated a runway walk, turn and final pose using keyframes.',
   more:'This project taught me to troubleshoot character rigs and bring a static design to life.'},
  {cat:'3d', title:'Fashion Runway Game', category:'Game Development · Unity', image:'unity.jpg', video:'unity-gameplay.mp4',
   tools:'Unity · Game Design · 3D Environment',
   description:'An interactive fashion-themed game developed in Unity, expanding the runway character into a playable experience. The player explores a runway environment and surrounding rooms while collecting handbags.',
   more:'I focused on translating a 3D animation concept into an interactive world with accessible gameplay.'},
  {cat:'3d', title:'Balls & Buckets', category:'Physics Simulation · Blender', image:'balls.jpg', video:'balls.mp4',
   tools:'Blender · Rigid Body Physics · Camera Tracking',
   description:'A playful 3D physics simulation featuring colourful balls falling from one bucket into another. I modelled the objects using simple geometry, set up rigid body physics and used camera tracking to follow the action.'},
  {cat:'motion', title:'A Rocket With a Dream', category:'Workshop 01 · After Effects', image:'rocket-frame.jpg', process:'rocket.png', video:'workshop-1.mp4',
   tools:'Adobe After Effects · Character Animation',
   description:'My first After Effects workshop explored how to give an inanimate object personality. I designed an expressive rocket that dreams of flying, using timing, movement and playful visual details to tell a small story.'},
  {cat:'motion', title:'The Power of a Pause', category:'Workshop 02 · Motion Design', image:'pause-frame.jpg', process:'pause.png', video:'workshop-2.mp4',
   tools:'Adobe After Effects · Editing · Sound & Timing',
   description:'An emotional micro-story about scrolling through photos and encountering a memory from a past relationship. I used a pause, heartbeat sound, changing pacing and a delete-button moment to create tension and release.'},
  {cat:'motion', title:'I Do It Anyways', category:'Final Motion Project · Typography', image:'kinetic-frame.jpg', process:'kinetic.png', video:'kinetic-final.mp4',
   tools:'Adobe After Effects · CapCut · Kinetic Typography',
   description:'A 34-second kinetic typography piece based on a motivational speech. Black, white and red typography responds to the audio, using repetition, scale and contrast to make the message more memorable.',
   more:'The project included visual research, a script, storyboard and experiments with synchronising words to speech.'},
  {cat:'motion', title:'BOX — Short Horror Film', category:'Short Film · Filmmaking', image:'film-frame.jpg', process:'film.png', video:'box-film.mp4',
   tools:'Filmmaking · Storyboarding · Cinematography · Editing',
   description:'A short atmospheric horror film about a mysterious box left outside a house. A note inside reads “DON’T LOOK OUTSIDE :)”. I developed the concept, shot list and storyboard, then explored low-light cinematography, camera angles, sound and editing to build tension.',
   more:'Filmed with a Sony A5000, with an emphasis on practical lighting and visual storytelling.'}
];

// Work-in-progress project (shown as the featured card above the grid)
const wip = {
  wip:true, title:'Sugar Crush — Custom Cake Studio', category:'Web Development · In development',
  tools:'PHP · MySQL · JavaScript fetch · HTML & CSS · XAMPP',
  gallery:['sugar-hero.jpg','sugar-shop.jpg','sugar-builder.jpg'], demo:'sugar-crush/',
  description:'A website for a custom-order cake studio, designed and built from scratch for my Dynamic Web Development module. Signature cakes are loaded from a MySQL database with fetch, and the bag is stored in the PHP session with prices always recalculated on the server.',
  more:'The centrepiece is the cake builder: choose 1–3 tiers, each with its own size, sponge and filling, then an icing colour and decorations, and the cake picture updates live. Next up: accounts, checkout, “my orders” and an admin page. The demo is a static preview — the bag and checkout work in the full PHP version.'
};

const pad = n => String(n).padStart(2, '0');
const grid = document.getElementById('projects');
const dialog = document.getElementById('detail');
const body = document.getElementById('detailBody');
const canHover = matchMedia('(hover:hover)').matches;
let visible = projects, current = 0;

// counts on filter buttons
document.querySelectorAll('[data-count]').forEach(el => {
  const f = el.dataset.count;
  el.textContent = pad(f === 'all' ? projects.length : projects.filter(p => p.cat === f).length);
});

function render(filter = 'all') {
  visible = projects.filter(p => filter === 'all' || p.cat === filter);
  grid.innerHTML = '';
  visible.forEach((p, i) => {
    const n = projects.indexOf(p) + 1;
    const card = document.createElement('article');
    card.className = 'project reveal';
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', 'View ' + p.title);
    card.innerHTML = `
      <div class="image-wrap">
        <img src="assets/${p.image}" alt="${p.title}" loading="lazy">
        ${p.video ? `<span class="play-hint">▶ Watch</span>` : ''}
        <span class="arrow">↗</span>
      </div>
      <div class="project-info">
        <div><h3>${p.title}</h3><p>${p.category}</p></div>
        <span class="number">${pad(n)}</span>
      </div>`;
    // hover preview: play the video muted inside the card
    if (canHover && p.video) {
      let v;
      card.addEventListener('mouseenter', () => {
        if (!v) {
          v = document.createElement('video');
          Object.assign(v, {src: 'assets/' + p.video, muted: true, loop: true, playsInline: true, preload: 'auto'});
          v.className = 'card-video';
          card.querySelector('.image-wrap').prepend(v);
        }
        v.play().then(() => card.classList.add('playing')).catch(() => {});
      });
      card.addEventListener('mouseleave', () => { if (v) { v.pause(); card.classList.remove('playing'); } });
    }
    card.onclick = () => openProject(i);
    card.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openProject(i); } };
    grid.append(card);
    observe(card);
  });
}

function detailHTML(p) {
  const media = p.gallery
    ? `<div class="gallery">${p.gallery.map(g => `<img src="assets/${g}" alt="${p.title} screenshot" loading="lazy">`).join('')}</div>`
    : p.video
      ? `<video controls playsinline preload="metadata" poster="assets/${p.image}"><source src="assets/${p.video}" type="video/mp4"></video>`
      : `<img src="assets/${p.image}" alt="${p.title}">`;
  return `<div class="detail-content">${media}
    <div class="eyebrow" style="margin-top:32px">${p.category}</div>
    <h2>${p.title}</h2>
    <div class="tools">${p.tools}</div>
    <p>${p.description}</p>${p.more ? `<p>${p.more}</p>` : ''}
    ${p.demo ? `<a class="btn-demo" href="${p.demo}" target="_blank" rel="noopener">View live demo ↗</a>` : ''}
    ${p.process ? `<details class="process"><summary>See the R&amp;D page</summary><img src="assets/${p.process}" alt="${p.title} — research and development page" loading="lazy"></details>` : ''}
  </div>`;
}

function openProject(i) {
  current = i;
  body.innerHTML = detailHTML(visible[i]);
  dialog.classList.remove('single');
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function openWip() {
  body.innerHTML = detailHTML(wip);
  dialog.classList.add('single');
  dialog.showModal();
}
function step(d) { openProject((current + d + visible.length) % visible.length); }

document.querySelector('.close').onclick = () => dialog.close();
document.querySelector('.prev').onclick = () => step(-1);
document.querySelector('.next').onclick = () => step(1);
dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => { body.innerHTML = ''; });
document.addEventListener('keydown', e => {
  if (!dialog.open || dialog.classList.contains('single')) return;
  if (e.key === 'ArrowRight') step(1);
  if (e.key === 'ArrowLeft') step(-1);
});

const wipCard = document.getElementById('wip');
wipCard.onclick = openWip;
wipCard.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openWip(); } };

document.querySelectorAll('[data-filter]').forEach(btn => btn.addEventListener('click', () => {
  document.querySelectorAll('[data-filter]').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  render(btn.dataset.filter);
}));

// copy email
document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', () => {
  navigator.clipboard?.writeText(b.dataset.copy).then(() => {
    b.textContent = 'Copied ✓';
    setTimeout(() => b.textContent = 'Copy', 1800);
  });
}));

// nav shadow on scroll
const nav = document.querySelector('.nav');
addEventListener('scroll', () => nav.classList.toggle('scrolled', scrollY > 10), {passive: true});

// reveal on scroll
const io = 'IntersectionObserver' in window
  ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {threshold: .12})
  : null;
function observe(el) { io ? io.observe(el) : el.classList.add('in'); }
document.querySelectorAll('.reveal').forEach(observe);

render();
