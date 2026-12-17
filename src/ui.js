import gsap from 'gsap';
import { content, chapters, PROJECT_RANGE } from './content.js';
import { smooth, clamp } from './util.js';

export const projectP = (i) => {
  const [a, b] = PROJECT_RANGE, n = content.projects.length;
  return a + ((b - a) * (i + 0.5)) / n;
};

const TIMES = [[0, 'Dawn'], [0.14, 'Morning'], [0.28, 'Dusk'], [0.37, 'Midnight'], [0.5, 'Tempest'], [0.67, 'Clearing'], [0.77, 'Golden hour'], [0.93, 'Sunrise']];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function createUI({ onSeek }) {
  const story = document.getElementById('story');
  const panels = [];

  function add(id, cls, inner, a, b, { fade = 0.02, sticky = false, update, tag = 'section' } = {}) {
    const el = document.createElement(tag);
    el.id = id; el.className = `panel ${cls}`; el.innerHTML = inner;
    story.appendChild(el);
    panels.push({ el, a, b, fade, sticky, update });
    return el;
  }

  // ── Hero
  add('p-hero', 'left', `
    <div class="card">
      <h1 class="hero"><small>A film by</small>${esc(content.short)}<br><em>${esc(content.name.split(' ').slice(1).join(' '))}</em></h1>
      <div class="typed" id="typed"></div>
      <p class="tagline">${esc(content.tagline)}</p>
    </div>`, -0.2, 0.128, { fade: 0.035 });

  // ── About
  add('p-about', 'left', `
    <div class="card glass">
      <span class="kicker">The Crew</span>
      <h3>${esc(content.about.heading)}</h3>
      ${content.about.paragraphs.map((p) => `<p>${esc(p)}</p>`).join('')}
      <dl class="facts">${content.about.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    </div>`, 0.152, 0.285);

  // ── Skills constellation
  const W = 1000, H = 560, cols = ['#8ec5ff', '#ffd27a', '#ff9ec7', '#9affc8'];
  const sk = content.skills;
  const svg = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Skills constellation">
    ${content.skillLinks.map(([i, j]) => `<line class="link" x1="${sk[i].x * W}" y1="${sk[i].y * H}" x2="${sk[j].x * W}" y2="${sk[j].y * H}"/>`).join('')}
    ${sk.map((s) => `<g class="star" style="--c:${cols[s.group % 4]}" transform="translate(${s.x * W} ${s.y * H})"><circle class="halo" r="22"/><circle class="core" r="5.5"/><text y="34">${esc(s.name)}</text></g>`).join('')}
  </svg>`;
  add('p-skills', 'center', `
    <div class="head"><span class="kicker">Navigating by the stars</span><h3>What guides the ship.</h3></div>
    <div id="constellation">${svg}</div>
    <div class="legend">${content.skillGroups.map((g, i) => `<span style="--c:${cols[i]}"><i></i>${esc(g)}</span>`).join('')}</div>`,
    0.318, 0.472, {
      fade: 0.025,
      update(alpha, p) {
        const r = smooth(0.322, 0.4, p);
        this.el.querySelectorAll('.link').forEach((l, i) => l.style.setProperty('--off', String(600 * (1 - clamp(r * 1.6 - i * 0.05)))));
        this.el.querySelectorAll('.star').forEach((s, i) => {
          const k = clamp(r * 1.5 - i * 0.07);
          s.style.opacity = k; s.style.transformOrigin = 'center';
        });
      },
    });

  // ── Experience (three title cards in the storm)
  const xs = 0.497, xw = 0.058;
  content.experience.forEach((x, i) => add(`p-xp${i}`, `xp ${i % 2 ? 'right' : 'left'}`, `
    <div class="card glass">
      <span class="period">${esc(x.period)}</span>
      <h3>${esc(x.role)}</h3>
      <div class="org">${esc(x.org)}</div>
      <p>${esc(x.text)}</p>
    </div>`, xs + i * xw, xs + (i + 1) * xw + 0.004, { fade: 0.012 }));

  // ── Projects (islands)
  content.projects.forEach((pr, i) => {
    const pc = projectP(i), half = ((PROJECT_RANGE[1] - PROJECT_RANGE[0]) / content.projects.length) * 0.5;
    const side = i % 2 === 0 ? 'left' : 'right'; // island on the opposite side
    add(`p-proj${i}`, `proj ${side}`, `
      <div class="card glass">
        <span class="idx">ISLAND ${String(i + 1).padStart(2, '0')} / ${String(content.projects.length).padStart(2, '0')}</span>
        <h3>${esc(pr.name)}</h3><span class="kind">${esc(pr.kind)}</span>
        <p>${esc(pr.text)}</p>
        <ul class="tags">${pr.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
        <div class="links">
          ${pr.links.code ? `<a class="btn" href="${esc(pr.links.code)}" target="_blank" rel="noopener">Code ↗</a>` : ''}
          ${pr.links.live ? `<a class="btn primary" href="${esc(pr.links.live)}" target="_blank" rel="noopener">Live ↗</a>` : ''}
        </div>
      </div>`, pc - half * 1.02, pc + half * 1.02, { fade: half * 0.38 });
  });

  // ── Contact
  const c = content.contact;
  add('p-contact', 'center', `
    <div class="card">
      <span class="kicker">Homecoming</span>
      <h3>${esc(c.heading)}</h3>
      <p>${esc(c.text)}</p>
      <a class="mail" href="mailto:${esc(c.email)}">${esc(c.email)}</a>
      <div class="social">${c.links.map(([n, u]) => `<a class="btn" href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join('')}</div>
      <div class="credits">Directed, written &amp; sailed by ${esc(content.name)} · ${new Date().getFullYear()}</div>
    </div>`, 0.905, 1.2, { fade: 0.03, sticky: true });

  // ── Chapter nav
  const nav = document.getElementById('chapterNav');
  chapters.forEach((ch, i) => {
    const b = document.createElement('button');
    b.textContent = ch.name; b.addEventListener('click', () => onSeek(ch.from + (i === 0 ? 0 : 0.006)));
    nav.appendChild(b);
  });
  const navBtns = [...nav.children];
  document.getElementById('brand').addEventListener('click', (e) => { e.preventDefault(); onSeek(0); });

  // ── Typed roles
  const typed = document.getElementById('typed');
  let ri = 0, ci = 0, del = false;
  (function tick() {
    const word = content.roles[ri];
    ci += del ? -1 : 1;
    typed.textContent = 'I am a ' + word.slice(0, ci);
    let t = del ? 35 : 75;
    if (!del && ci === word.length) { del = true; t = 1500; }
    else if (del && ci === 0) { del = false; ri = (ri + 1) % content.roles.length; t = 350; }
    setTimeout(tick, t);
  })();

  // ── Chapter title cards
  const card = document.getElementById('chapterCard');
  let chapter = 0;
  const showCard = (i) => {
    card.querySelector('.num').textContent = `Chapter ${chapters[i].n}`;
    card.querySelector('h2').textContent = chapters[i].name;
    gsap.killTweensOf(card);
    gsap.timeline()
      .set(card, { opacity: 0 })
      .fromTo(card.querySelector('h2'), { letterSpacing: '0.6em', y: 14 }, { letterSpacing: '0.24em', y: 0, duration: 3.2, ease: 'power2.out' }, 0)
      .to(card, { opacity: 1, duration: 0.9, ease: 'power2.out' }, 0)
      .to(card, { opacity: 0, duration: 1.0, ease: 'power1.in' }, 1.9);
  };

  const logFill = document.querySelector('#log .line i'), logDay = document.getElementById('logDay'), logTime = document.getElementById('logTime');
  const flashEl = document.getElementById('flash');

  function update(p, flash = 0) {
    for (const pn of panels) {
      const { el, a, b, fade, sticky, update: up } = pn;
      const inn = smooth(a, a + fade, p), out = sticky ? 0 : smooth(b - fade, b, p), alpha = inn * (1 - out);
      if (alpha < 0.005) { if (el.style.visibility !== 'hidden') { el.style.visibility = 'hidden'; el.style.opacity = 0; } continue; }
      el.style.visibility = 'visible';
      el.style.opacity = alpha.toFixed(3);
      el.style.transform = `translate3d(0, ${((1 - inn) * 36 - out * 28).toFixed(1)}px, 0)`;
      el.style.pointerEvents = alpha > 0.6 ? 'auto' : 'none';
      if (up) up.call(pn, alpha, p);
    }
    let ci = 0;
    chapters.forEach((ch, i) => { if (p >= ch.from - 0.0001) ci = i; });
    if (ci !== chapter) { if (ci > 0 && ci > chapter - 0) showCard(ci); chapter = ci; }
    navBtns.forEach((b, i) => b.classList.toggle('on', i === ci));
    logFill.style.height = `${(p * 100).toFixed(1)}%`;
    logDay.textContent = `Chapter ${chapters[ci].n}`;
    let t = TIMES[0][1]; for (const [k, name] of TIMES) if (p >= k) t = name; logTime.textContent = t;
    flashEl.style.opacity = Math.min(0.55, flash * 0.6).toFixed(3);
  }

  return { update, panels };
}
