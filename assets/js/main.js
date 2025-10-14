/* Main app script - loads config and binds UI logic */

(function () {
  const cfg = window.__SITE_CONFIG__ || {};

  // Helpers
  const qs = (s, el = document) => el.querySelector(s);
  const qsa = (s, el = document) => Array.from(el.querySelectorAll(s));
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const setCSSVar = (name, value) => document.documentElement.style.setProperty(name, value);
  const prefersDark = () => window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const formatDate = (d) => new Date(d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: '2-digit' });

  // Theme
  function initTheme() {
    const saved = localStorage.getItem('site-theme');
    const initial = saved || (cfg.theme && cfg.theme.initial) || (prefersDark() ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', initial);
    const accent = localStorage.getItem('site-accent') || (cfg.theme && cfg.theme.accent) || '#7C3AED';
    setCSSVar('--accent', hexToRgb(accent).join(' '));
    qs('#themeSwitch').checked = initial === 'dark';
    updateThemeIcon();
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('site-theme', next);
    qs('#themeSwitch').checked = next === 'dark';
    updateThemeIcon();
  }

  function updateThemeIcon() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const icon = qs('#themeIcon');
    icon.className = isDark ? 'ri-sun-line' : 'ri-moon-line';
  }

  function hexToRgb(hex) {
    const c = hex.replace('#', '');
    const bigint = parseInt(c.length === 3 ? c.split('').map(x => x + x).join('') : c, 16);
    return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
  }

  // Navbar
  function initNav() {
    const toggle = qs('#navToggle');
    const menu = qs('#navMenu');
    const header = qs('.navbar');
    const navPrompt = qs('#navPrompt');
    const navPromptTarget = qs('#navPromptTarget');
    const navBackBtn = qs('#navBackBtn');
    const navStayBtn = qs('#navStayBtn');
    let lastScrollY = 0;
    if (toggle) {
      toggle.addEventListener('click', () => {
        const open = menu.classList.toggle('open');
        toggle.setAttribute('aria-expanded', String(open));
      });
    }
    // Smooth, offset scrolling for in-page links
    const scrollToTarget = (hash) => {
      if (!hash || hash === '#') return;
      const target = qs(hash);
      if (!target) return;
      lastScrollY = window.scrollY;
      const headerRect = header ? header.getBoundingClientRect() : { height: 0 };
      const headerHeight = headerRect.height || 0;
      const top = window.scrollY + target.getBoundingClientRect().top - headerHeight - 12;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      if (navPrompt && navPromptTarget) {
        navPromptTarget.textContent = hash.replace('#', '');
        navPrompt.hidden = false;
        navPrompt.setAttribute('aria-hidden', 'false');
      }
    };
    qsa('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const href = a.getAttribute('href');
      if (!href || href === '#') return;
      if (qs(href)) {
        e.preventDefault();
        scrollToTarget(href);
        if (menu) menu.classList.remove('open');
      }
    }));
    // Handle deep-link on load
    if (location.hash) {
      setTimeout(() => scrollToTarget(location.hash), 50);
    }

    // Prompt actions
    if (navBackBtn) navBackBtn.addEventListener('click', () => {
      window.scrollTo({ top: Math.max(0, lastScrollY), behavior: 'smooth' });
      if (navPrompt) { navPrompt.setAttribute('aria-hidden', 'true'); navPrompt.hidden = true; }
    });
    if (navStayBtn) navStayBtn.addEventListener('click', () => {
      if (navPrompt) { navPrompt.setAttribute('aria-hidden', 'true'); navPrompt.hidden = true; }
    });
  }

  // Settings
  function initSettings() {
    const panel = qs('#settingsPanel');
    const settingsToggle = qs('#settingsToggle');
    const settingsClose = qs('#settingsClose');
    if (settingsToggle) settingsToggle.addEventListener('click', () => panel.setAttribute('aria-hidden', 'false'));
    if (settingsClose) settingsClose.addEventListener('click', () => panel.setAttribute('aria-hidden', 'true'));

    const themeSwitch = qs('#themeSwitch');
    if (themeSwitch) themeSwitch.addEventListener('change', (e) => {
      const dark = e.target.checked; // true = dark
      document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
      localStorage.setItem('site-theme', dark ? 'dark' : 'light');
      updateThemeIcon();
    });

    const accentPicker = qs('#accentPicker');
    if (accentPicker) accentPicker.addEventListener('input', (e) => {
      const hex = e.target.value;
      localStorage.setItem('site-accent', hex);
      setCSSVar('--accent', hexToRgb(hex).join(' '));
    });

    const particlesSwitch = qs('#particlesSwitch');
    if (particlesSwitch) particlesSwitch.addEventListener('change', (e) => {
      const enabled = e.target.checked;
      const canvas = qs('#particles');
      if (enabled) startParticles(canvas); else stopParticles(canvas);
      localStorage.setItem('site-particles', String(enabled));
    });

    const motionSwitch = qs('#motionSwitch');
    if (motionSwitch) motionSwitch.addEventListener('change', (e) => {
      document.body.classList.toggle('reduce-motion', e.target.checked);
    });
  }

  // Content binding
  function bindProfile() {
    qs('#brandText').textContent = (cfg.profile && cfg.profile.brand) || 'My Portfolio';
    qs('#heroName').textContent = (cfg.profile && cfg.profile.name) || 'Your Name';
    qs('#heroTagline').textContent = (cfg.profile && cfg.profile.tagline) || '';
    const img = qs('#avatarImg');
    img.src = (cfg.profile && cfg.profile.avatar) || img.src;
    const resumeBtn = qs('#resumeBtn');
    resumeBtn.href = (cfg.profile && cfg.profile.resumeUrl) || '#';
    const social = qs('#socialLinks');
    social.innerHTML = (((cfg.profile && cfg.profile.social) || [])).map(s => `<li><a href="${s.url}" target="_blank" rel="noopener"><i class="${s.icon}"></i> ${s.label}</a></li>`).join('');
    const stats = qs('#heroStats');
    stats.innerHTML = (((cfg.profile && cfg.profile.stats) || [])).map(s => `<li><span class="num">${s.value}</span><span class="label">${s.label}</span></li>`).join('');
  }

  function bindAbout() {
    qs('#aboutText').textContent = (cfg.about && cfg.about.text) || '';
    const tagsEl = qs('#aboutTags');
    tagsEl.innerHTML = (((cfg.about && cfg.about.tags) || [])).map(t => `<span class="tag">${t}</span>`).join('');
  }

  function bindSkills() {
    const grid = qs('#skillsGrid');
    grid.innerHTML = (cfg.skills || []).map(s => `
      <div class="skill" data-aos="fade-up">
        <div class="top"><strong>${s.name}</strong><span>${s.level}%</span></div>
        <div class="level"><i style="width: ${clamp(s.level, 0, 100)}%"></i></div>
      </div>
    `).join('');
  }

  function bindProjects() {
    const cats = Array.from(new Set((cfg.projects || []).map(p => p.category)));
    const filters = qs('#projectFilters');
    filters.innerHTML = ['All', ...cats].map((c, i) => `<button class="filter${i===0?' active':''}" data-cat="${c}">${c}</button>`).join('');
    const grid = qs('#projectsGrid');

    const render = (category = 'All') => {
      const list = (cfg.projects || []).filter(p => category==='All' ? true : p.category === category);
      grid.innerHTML = list.map(p => `
        <article class="project" data-aos="fade-up">
          <div class="thumb">${p.image ? `<img src="${p.image}" alt="${p.title}" onerror="this.onerror=null;this.src='https://placehold.co/800x450?text=Preview';">` : ''}</div>
          <div class="body">
            <h3 class="title">${p.title}</h3>
            <p class="description">${p.description}</p>
            <div class="tags">${(p.tags||[]).map(t=>`<span>${t}</span>`).join('')}</div>
            <div class="actions">
              ${(p.links && p.links.preview) ? `<a class="btn btn-ghost" href="${p.links.preview}" target="_blank" rel="noopener"><i class="ri-external-link-line"></i> Preview</a>`: ''}
              ${(p.links && p.links.source) ? `<a class="btn btn-primary" href="${p.links.source}" target="_blank" rel="noopener"><i class="ri-code-line"></i> Code</a>`: ''}
            </div>
          </div>
        </article>
      `).join('');
    };

    filters.addEventListener('click', (e) => {
      const btn = e.target.closest('button.filter');
      if (!btn) return;
      qsa('.filter', filters).forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      render(btn.dataset.cat);
    });

    render('All');
  }

  function bindTimeline() {
    const root = qs('#timeline');
    root.innerHTML = (cfg.timeline || []).map(t => `
      <div class="time-item" data-aos="fade-up">
        <div class="dot"></div>
        <div class="card">
          <h3 class="role">${t.role} · ${t.org}</h3>
          <div class="meta">${t.range}</div>
          <p>${t.details}</p>
        </div>
      </div>
    `).join('');
  }

  function bindWidgets() {
    // Quotes
    const quoteEl = qs('#quoteText');
    const quoteBtn = qs('#quoteBtn');
    const quotes = [
      'Simplicity is the ultimate sophistication.',
      'Details are not details. They make the design.',
      'Make it work, make it right, make it fast.',
      'Programs must be written for people to read.',
      'Design is intelligence made visible.'
    ];
    const setQuote = () => { quoteEl.textContent = quotes[Math.floor(Math.random()*quotes.length)]; };
    if (quoteBtn) quoteBtn.addEventListener('click', setQuote);
    setQuote();

    // Color
    const colorEl = qs('#colorSwatch');
    const colorBtn = qs('#colorBtn');
    const applyAccentBtn = qs('#applyAccentBtn');
    const randomHex = () => '#'+Math.floor(Math.random()*0xffffff).toString(16).padStart(6,'0');
    const setColor = () => { const hex = randomHex(); colorEl.textContent = hex.toUpperCase(); colorEl.style.background = hex; };
    if (colorBtn) colorBtn.addEventListener('click', setColor);
    if (applyAccentBtn) applyAccentBtn.addEventListener('click', () => {
      const hex = colorEl.textContent.trim();
      localStorage.setItem('site-accent', hex);
      setCSSVar('--accent', hexToRgb(hex).join(' '));
    });
    setColor();

    // Dice
    const diceEl = qs('#dice');
    const rollBtn = qs('#rollBtn');
    if (rollBtn) rollBtn.addEventListener('click', () => {
      diceEl.textContent = String(1 + Math.floor(Math.random()*6));
    });

    // Spotify
    const embed = qs('#spotifyEmbed');
    const vibesWidget = embed ? embed.closest('.widget') : null;
    const isHttp = location.protocol === 'http:' || location.protocol === 'https:';
    if (embed && cfg.widgets && cfg.widgets.spotify && isHttp) {
      embed.src = cfg.widgets.spotify;
    } else if (vibesWidget) {
      // Avoid console permission warnings on file:// by removing the embed entirely
      vibesWidget.parentNode && vibesWidget.parentNode.removeChild(vibesWidget);
    }

    // Jokes
    const jokeEl = qs('#jokeText');
    const jokeBtn = qs('#jokeBtn');
    const jokes = [
      "Why do programmers prefer dark mode? Because light attracts bugs!",
      "I changed my password to 'incorrect' so when I forget, the computer reminds me.",
      "There are 10 types of people: those who understand binary and those who don't.",
      "A SQL query walks into a bar, walks up to two tables and asks: 'Can I join you?'",
      "To understand recursion, you must first understand recursion."
    ];
    const setJoke = () => { if (jokeEl) jokeEl.textContent = jokes[Math.floor(Math.random()*jokes.length)]; };
    if (jokeBtn) jokeBtn.addEventListener('click', setJoke);
    setJoke();
  }

  function bindGallery() {
    const grid = qs('#galleryGrid');
    const list = cfg.gallery || [];
    grid.innerHTML = list.map(item => {
      const src = typeof item === 'string' ? item : item.src;
      const title = typeof item === 'object' ? item.title : 'Gallery Image';
      const description = typeof item === 'object' ? item.description : '';
      return `
        <div class="item" data-title="${title}" data-description="${description}">
          <img src="${src}" alt="${title}" loading="lazy" onerror="this.onerror=null;this.src='https://placehold.co/1200x800?text=Image';" />
          <div class="item-overlay">
            <h4>${title}</h4>
            <p>${description}</p>
          </div>
        </div>
      `;
    }).join('');
    const lightbox = qs('#lightbox');
    const lightboxImg = qs('#lightboxImg');

    const closeLightbox = () => {
      if (!lightbox) return;
      lightbox.hidden = true;
      lightbox.setAttribute('aria-hidden', 'true');
      lightboxImg.removeAttribute('src');
    };
    const openLightbox = (src) => {
      if (!lightbox) return;
      lightboxImg.src = src;
      lightbox.hidden = false;
      lightbox.setAttribute('aria-hidden', 'false');
    };
    // Ensure closed on load
    closeLightbox();

    grid.addEventListener('click', (e) => {
      const img = e.target.closest('img');
      if (!img) return;
      openLightbox(img.src);
    });
    qs('#lightboxClose').addEventListener('click', (e) => { e.stopPropagation(); closeLightbox(); });
    lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !lightbox.hidden) closeLightbox(); });
    lightboxImg.addEventListener('error', () => { closeLightbox(); });
  }

  function bindTestimonials() {
    const track = qs('#testimonialTrack');
    const list = cfg.testimonials || [];
    track.innerHTML = list.map(t => `<div class="testimonial"><p>“${t.quote}”</p><div class="meta">— ${t.author}</div></div>`).join('');
    let idx = 0;
    const go = (n) => {
      idx = (n + list.length) % list.length;
      track.style.transform = `translateX(-${idx * 100}%)`;
    };
    qs('#prevTestimonial').addEventListener('click', () => go(idx - 1));
    qs('#nextTestimonial').addEventListener('click', () => go(idx + 1));
  }

  function bindBlog() {
    const grid = qs('#blogGrid');
    grid.innerHTML = (cfg.blog || []).map(p => `
      <article class="post" data-aos="fade-up">
        <div class="thumb"></div>
        <div class="body">
          <div class="post-meta">
            <span class="category">${p.category || 'General'}</span>
            <span class="date">${formatDate(p.date)}</span>
          </div>
          <h3 class="title">${p.title}</h3>
          <p class="excerpt">${p.excerpt}</p>
          <a class="btn btn-ghost" href="${p.url}" target="_blank" rel="noopener"><i class="ri-external-link-line"></i> Read More</a>
        </div>
      </article>
    `).join('');
  }

  function bindContact() {
    const list = qs('#contactList');
    list.innerHTML = (((cfg.contact && cfg.contact.links) || [])).map(c => `<li><i class="${c.icon}"></i> <a href="${c.href}" target="_blank" rel="noopener">${c.label}: ${c.value}</a></li>`).join('');

    // No backend — simulate send
    const form = qs('#contactForm');
    const status = qs('#formStatus');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const name = fd.get('name');
      status.textContent = 'Sending...';
      setTimeout(() => {
        status.textContent = `Thanks ${name}! I will get back to you soon.`;
        form.reset();
      }, 800);
    });
  }

  // Particles
  let particlesRAF = null;
  function startParticles(canvas) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const state = { width: 0, height: 0, points: [] };
    const COUNT = 60;
    const SPEED = 0.3;

    function resize() {
      state.width = canvas.clientWidth = canvas.parentElement.clientWidth;
      state.height = canvas.clientHeight = canvas.parentElement.clientHeight;
      canvas.width = Math.floor(state.width * dpr);
      canvas.height = Math.floor(state.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!state.points.length) {
        for (let i = 0; i < COUNT; i++) {
          state.points.push({
            x: Math.random() * state.width,
            y: Math.random() * state.height,
            vx: (Math.random() - 0.5) * SPEED,
            vy: (Math.random() - 0.5) * SPEED,
          });
        }
      }
    }

    function step() {
      ctx.clearRect(0, 0, state.width, state.height);
      // Move
      for (const p of state.points) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > state.width) p.vx *= -1;
        if (p.y < 0 || p.y > state.height) p.vy *= -1;
      }
      // Draw
      ctx.fillStyle = 'rgba(124,58,237,0.8)';
      for (const p of state.points) ctx.fillRect(p.x, p.y, 2, 2);
      // Lines
      for (let i = 0; i < state.points.length; i++) {
        for (let j = i + 1; j < state.points.length; j++) {
          const a = state.points[i], b = state.points[j];
          const dx = a.x - b.x, dy = a.y - b.y;
          const dist2 = dx*dx + dy*dy;
          if (dist2 < 120*120) {
            const alpha = 1 - dist2 / (120*120);
            ctx.strokeStyle = `rgba(124,58,237,${alpha * 0.25})`;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }
      particlesRAF = requestAnimationFrame(step);
    }

    window.addEventListener('resize', resize);
    resize();
    cancelAnimationFrame(particlesRAF);
    particlesRAF = requestAnimationFrame(step);
  }

  function stopParticles(canvas) {
    cancelAnimationFrame(particlesRAF);
    const ctx = canvas ? canvas.getContext('2d') : null;
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  // Radar chart
  function bindRadar() {
    const ctx = qs('#skillsRadar');
    if (!ctx || !window.Chart) return;
    const top = (cfg.skills || []).slice(0, 6);
    const data = {
      labels: top.map(s => s.name),
      datasets: [{
        label: 'Skills',
        data: top.map(s => clamp(s.level, 0, 100)),
        backgroundColor: 'rgba(124,58,237,.25)',
        borderColor: 'rgba(124,58,237,.8)',
        pointBackgroundColor: '#fff',
        pointBorderColor: 'rgba(124,58,237,1)'
      }]
    };
    new Chart(ctx, {
      type: 'radar',
      data: data,
      options: {
        scales: {
          r: {
            angleLines: { color: 'rgba(124,58,237,.25)' },
            grid: { color: 'rgba(124,58,237,.2)' },
            suggestedMin: 0,
            suggestedMax: 100
          }
        },
        plugins: { legend: { display: false } }
      }
    });
  }

  // Init
  function init() {
    initTheme();
    initNav();
    initSettings();
    bindProfile();
    bindAbout();
    bindSkills();
    bindProjects();
    bindTimeline();
    bindWidgets();
    bindGallery();
    bindTestimonials();
    bindBlog();
    bindContact();
    bindRadar();

    qs('#year').textContent = new Date().getFullYear();

    // External libs; ensure content is visible if AOS is missing
    if (window.AOS && typeof AOS.init === 'function') {
      AOS.init({ once: true, offset: 120, duration: 600, easing: 'ease-out' });
    } else {
      document.body.classList.add('no-aos');
    }

    // Restore particle pref
    const particlesPref = localStorage.getItem('site-particles');
    if (particlesPref === null || particlesPref === 'true') {
      startParticles(qs('#particles'));
      qs('#particlesSwitch').checked = true;
    } else {
      qs('#particlesSwitch').checked = false;
    }

    // Hero tilt
    if (window.VanillaTilt) {
      qsa('[data-tilt]').forEach((el) => window.VanillaTilt.init(el, { glare: true, 'max-glare': 0.12 }));
    }

    // Theme button
    qs('#themeToggle').addEventListener('click', toggleTheme);

    // Scroll progress
    const bar = qs('#scrollProgress');
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const prog = max > 0 ? (window.scrollY / max) * 100 : 0;
      if (bar) bar.style.width = prog + '%';
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Button ripples
    const addRipple = (e) => {
      const el = e.currentTarget;
      const rect = el.getBoundingClientRect();
      const ripple = document.createElement('span');
      ripple.className = 'ripple';
      const size = Math.max(rect.width, rect.height);
      ripple.style.width = ripple.style.height = size + 'px';
      const x = e.clientX - rect.left - size / 2;
      const y = e.clientY - rect.top - size / 2;
      ripple.style.left = x + 'px';
      ripple.style.top = y + 'px';
      el.appendChild(ripple);
      setTimeout(() => ripple.remove(), 600);
    };
    qsa('.btn, .icon-btn').forEach(b => b.addEventListener('click', addRipple));

    // Subtle parallax on gradient
    const gradient = qs('.bg-gradient');
    const parallax = (e) => {
      if (!gradient) return;
      const x = (e.clientX / window.innerWidth - 0.5) * 10;
      const y = (e.clientY / window.innerHeight - 0.5) * 10;
      gradient.style.transform = `translate(${x}px, ${y}px)`;
    };
    window.addEventListener('mousemove', parallax);
  }

  if (document.readyState !== 'loading') init();
  else document.addEventListener('DOMContentLoaded', init);
})();


