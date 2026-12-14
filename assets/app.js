// PITLANE — interacciones mínimas, sin dependencias.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Marca el enlace activo del menú según la ruta abierta.
  const normPath = (u) => {
    let t = u.replace('index.html', '').replace('.html', '');
    while (t.length > 1 && t.endsWith('/')) t = t.slice(0, -1);
    return t || '/';
  };
  const path = normPath(location.pathname);
  $$('.nav-links a').forEach((a) => {
    const href = normPath(new URL(a.getAttribute('href') || '/', location.href).pathname);
    if (href === path) a.setAttribute('aria-current', 'page');
    else if (path.startsWith(href) && href !== '/') a.setAttribute('aria-current', 'page');
  });

  // Cuenta atrás del próximo GP.
  const cd = $('#countdown');
  if (cd) {
    const target = new Date(cd.dataset.date + 'T14:00:00Z').getTime();
    const cells = {
      d: $('[data-cd="d"]', cd), h: $('[data-cd="h"]', cd),
      m: $('[data-cd="m"]', cd), s: $('[data-cd="s"]', cd),
    };
    const pad = (n) => String(Math.max(0, n)).padStart(2, '0');
    const tick = () => {
      const diff = target - Date.now();
      if (diff <= 0) {
        cd.innerHTML = '<div style="grid-column:1/-1;padding:14px"><b>EN PISTA</b><span>FIN DE SEMANA EN CURSO</span></div>';
        clearInterval(timer);
        return;
      }
      const sec = Math.floor(diff / 1000);
      cells.d.textContent = pad(Math.floor(sec / 86400));
      cells.h.textContent = pad(Math.floor((sec % 86400) / 3600));
      cells.m.textContent = pad(Math.floor((sec % 3600) / 60));
      cells.s.textContent = pad(sec % 60);
    };
    tick();
    const timer = setInterval(tick, 1000);
  }

  // Filtro de escuderías por estilo (hub).
  $$('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const f = btn.dataset.filter;
      $$('[data-filter]').forEach((b) => b.classList.toggle('on', b === btn));
      $$('.hub-link').forEach((a) => {
        a.style.display = f === 'all' || a.dataset.layout === f ? '' : 'none';
      });
    });
  });

  // Compartir: copia el enlace.
  $$('[data-share]').forEach((b) => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(location.href); b.textContent = 'Enlace copiado'; }
    catch { b.textContent = location.href; }
  }));

  // Semana de GP: si el build es antiguo y la semana ya terminó, se retira el tema
  // y el sitio vuelve a sus colores neutros sin esperar a la siguiente compilación.
  const body = document.body;
  if (body.classList.contains('race-week') && body.dataset.gpEnd) {
    const end = new Date(body.dataset.gpEnd + 'T23:59:59');
    if (Date.now() > end.getTime()) {
      body.classList.remove('race-week');
      const ribbon = document.querySelector('.gp-ribbon');
      if (ribbon) ribbon.remove();
      document.documentElement.style.setProperty('--gp', '#ff5a1f');
      document.documentElement.style.setProperty('--gp-2', '#e8e8e8');
    }
  }



  // El menú pasa de transparente a sólido al bajar.
  const nav = document.querySelector('.nav');
  if (nav) {
    const onScroll = () => nav.classList.toggle('is-solid', window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  // marcar que hay JS (permite animaciones sin romper el HTML sin JS)
  document.documentElement.classList.add('js');

  // carrusel del hero
  const hero = document.querySelector('[data-hero-slideshow]');
  if (hero) {
    const slides = [...hero.querySelectorAll('.hero-slide')];
    const idxEl = document.querySelector('[data-hero-index]');
    const labEl = document.querySelector('[data-hero-label]');
    // el resto de imágenes se cargan después, cuando la página ya está lista
    const hydrate = () => slides.forEach((s) => {
      s.loading = 'eager'; // ocultas por opacidad: con lazy no se descargan y el fundido salía en negro
      if (s.dataset.srcset) { s.srcset = s.dataset.srcset; delete s.dataset.srcset; }
      if (s.dataset.src && !s.src) { s.src = s.dataset.src; delete s.dataset.src; }
    });
    if ('requestIdleCallback' in window) requestIdleCallback(hydrate, { timeout: 2500 });
    else setTimeout(hydrate, 1800);

    if (slides.length > 1) {
      let i = 0;
      const ready = (s) => s.complete && s.naturalWidth > 0;
      setInterval(() => {
        const next = (i + 1) % slides.length;
        if (!ready(slides[next])) return; // si aún no ha cargado, no se cambia: evita el fundido en negro
        slides[i].classList.remove('is-on');
        i = next;
        slides[i].classList.add('is-on');
        if (idxEl) idxEl.textContent = String(i + 1).padStart(2, '0');
        if (labEl) labEl.textContent = slides[i].dataset.label || '';
      }, 6000);
    }
  }

  // aparición al hacer scroll
  const reveals = [...document.querySelectorAll('[data-reveal]')];
  if (reveals.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-in'));
  }
  // red de seguridad: nunca dejar contenido oculto
  setTimeout(() => reveals.forEach((el) => el.classList.add('is-in')), 1200);

  // parallax suave del hero (desactivado en móvil o con movimiento reducido)
  const media = document.querySelector('.hero-media');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (media && !reduce && window.innerWidth > 860) {
    let raf = null;
    const move = () => {
      raf = null;
      const y = Math.min(window.scrollY, 700);
      media.style.transform = `translate3d(0, ${y * -0.05}px, 0)`;
    };
    window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(move); }, { passive: true });
  }

  // contadores
  const counters = [...document.querySelectorAll('[data-count]')];
  counters.forEach((el) => {
    const target = Number(el.dataset.count);
    if (!Number.isFinite(target)) return;
    const dur = 1100, t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    // si el navegador se interrumpe, el valor final queda igualmente
    setTimeout(() => { el.textContent = target; }, dur + 400);
  });

  // barra de progreso de lectura
  const bar = document.createElement('div');
  bar.className = 'read-bar';
  document.body.appendChild(bar);
  const paint = () => {
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    bar.style.transform = `scaleX(${max > 0 ? h.scrollTop / max : 0})`;
  };
  paint();
  window.addEventListener('scroll', paint, { passive: true });
  window.addEventListener('resize', paint);

  // entrada escalonada de las rejillas
  const grids = [...document.querySelectorAll('.drivers-grid, .tiles, .moments, .circ-grid, .news-grid, .roster')];
  grids.forEach((g) => {
    [...g.children].forEach((child, i) => {
      child.style.transitionDelay = `${Math.min(i, 9) * 55}ms`;
      g.classList.add('stagger-init');
    });
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (e.isIntersecting) { g.classList.remove('stagger-init'); g.classList.add('stagger-in'); io.unobserve(g); }
      });
    }, { rootMargin: '0px 0px -6% 0px' });
    io.observe(g);
    setTimeout(() => { g.classList.remove('stagger-init'); g.classList.add('stagger-in'); }, 2600);
  });

  // inclinación suave de las tarjetas de piloto (solo ratón)
  if (window.matchMedia('(hover: hover) and (min-width: 900px)').matches && !reduce) {
    document.querySelectorAll('.dcard, .circ-card, .tile').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `translateY(-6px) rotateX(${(-y * 3).toFixed(2)}deg) rotateY(${(x * 3).toFixed(2)}deg)`;
      });
      card.addEventListener('mouseleave', () => { card.style.transform = ''; });
    });
  }

  // parallax de la cabecera de escudería
  const th = document.querySelector('.team-hero-photo');
  if (th && !reduce && window.innerWidth > 860) {
    let rafT = null;
    window.addEventListener('scroll', () => {
      if (rafT) return;
      rafT = requestAnimationFrame(() => {
        rafT = null;
        const y = Math.min(window.scrollY, 600);
        th.style.transform = `translate3d(0, ${y * -0.06}px, 0) scale(1.04)`;
      });
    }, { passive: true });
  }

  // si una imagen de noticia falla, la tarjeta muestra el patrón de marca
  document.querySelectorAll('img[data-fallback]').forEach((img) => {
    img.addEventListener('error', () => {
      const box = img.parentElement;
      if (box) { box.classList.add('ncard-img--empty'); img.remove(); }
    });
  });

  // tema claro / oscuro
  const toggle = document.querySelector('.theme-toggle');
  if (toggle) {
    // aria-pressed refleja si está en claro; se usa `toggle`, no `this`
    // (dentro de una función flecha `this` no es el botón y lanzaba TypeError
    // justo antes de guardar la preferencia en localStorage)
    const syncPressed = () => toggle.setAttribute('aria-pressed',
      document.documentElement.getAttribute('data-theme') === 'light' ? 'true' : 'false');
    toggle.addEventListener('click', () => {
      const root = document.documentElement;
      const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('pitlane-theme', next); } catch (e) {}
      syncPressed();
    });
    syncPressed();
  }
  // ------- comparador de pilotos -------
  const cmpData = document.getElementById('cmp-data');
  if (cmpData) {
    const rows = JSON.parse(cmpData.textContent);
    const A = document.getElementById('cmp-a');
    const B = document.getElementById('cmp-b');
    const out = document.getElementById('cmp-out');
    const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    rows.sort((a, b) => a.pos - b.pos);
    const opts = rows.map((r, i) => `<option value="${i}">${r.name} · ${r.team}</option>`).join('');
    A.innerHTML = opts; B.innerHTML = opts;
    A.value = '0'; B.value = rows.length > 1 ? '1' : '0';

    const metrics = [
      ['Posición', 'pos', true], ['Puntos', 'points'], ['Victorias', 'wins'], ['Podios', 'podiums'],
      ['Poles', 'poles'], ['Vueltas rápidas', 'fl'], ['Carreras', 'races'], ['Abandonos', 'dnf', true],
    ];

    const render = () => {
      const a = rows[+A.value], b = rows[+B.value];
      if (!a || !b) return;
      const head = `
        <div class="cmp-head">
          <div class="cmp-side" style="--c:${a.brand}"><b>${a.name}</b><span>${a.team}</span></div>
          <span class="cmp-vs-sm">vs</span>
          <div class="cmp-side cmp-side--r" style="--c:${b.brand}"><b>${b.name}</b><span>${b.team}</span></div>
        </div>`;
      const body = metrics.map(([label, key, lowerWins]) => {
        const va = a[key] ?? 0, vb = b[key] ?? 0;
        const total = Math.max(va, vb, 1);
        const aWins = lowerWins ? va < vb : va > vb;
        const bWins = lowerWins ? vb < va : vb > va;
        return `<div class="cmp-row">
          <span class="cmp-val ${aWins ? 'is-win' : ''}">${va}</span>
          <span class="cmp-track cmp-track--l"><i style="--w:${(va / total * 100).toFixed(1)}%;background:${a.brand}"></i></span>
          <span class="cmp-label">${label}</span>
          <span class="cmp-track cmp-track--r"><i style="--w:${(vb / total * 100).toFixed(1)}%;background:${b.brand}"></i></span>
          <span class="cmp-val ${bWins ? 'is-win' : ''}">${vb}</span>
        </div>`;
      }).join('');
      out.innerHTML = head + body;
    };
    // el mismo piloto no puede estar en los dos lados: la opción elegida en un
    // selector se deshabilita en el otro y, si coinciden, el otro salta al
    // primer piloto libre.
    const sync = (changed) => {
      const other = changed === A ? B : A;
      const v = changed.value;
      [...other.options].forEach((o) => { o.disabled = o.value === v; });
      if (other.value === v) {
        const alt = [...other.options].find((o) => o.value !== v);
        if (alt) other.value = alt.value;
      }
      render();
    };
    A.addEventListener('change', () => sync(A));
    B.addEventListener('change', () => sync(B));
    A.value = '0';
    B.value = rows.length > 1 ? '1' : '0';
    sync(A);
    render();
  }

  // ------- buscador -------
  const searchData = document.getElementById('search-data');
  if (searchData) {
    const items = JSON.parse(searchData.textContent);
    const input = document.getElementById('site-search');
    const out = document.getElementById('search-out');
    const count = document.getElementById('search-count');
    const strip = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    items.forEach((i) => { i._k = strip(i.t + ' ' + i.s + ' ' + i.k); });
    // lo que el lector busca primero (pilotos, equipos) por delante de secciones
    const kindRank = { 'piloto': 0, 'escudería': 1, 'circuito': 2, 'gran premio': 3, 'temporada': 4, 'sección': 5 };

    const draw = () => {
      const q = strip(input.value.trim());
      const found = q ? items.filter((i) => i._k.includes(q))
        .sort((a, b) => {
          const sa = strip(a.t).startsWith(q) ? 0 : 1, sb = strip(b.t).startsWith(q) ? 0 : 1;
          if (sa !== sb) return sa - sb;
          return (kindRank[a.k] ?? 9) - (kindRank[b.k] ?? 9);
        })
        .slice(0, 24) : items.slice(0, 12);
      count.textContent = q ? `${found.length} ${found.length === 1 ? 'resultado' : 'resultados'}` : '';
      out.innerHTML = found.length
        ? found.map((i) => `<a class="search-item" href="${i.u}">
             <span class="s-kind">${i.k}</span>
             <b>${i.t}</b>
             <span class="s-sub">${i.s}</span>
           </a>`).join('')
        : `<p class="dim">Nada con «${input.value}». Prueba con un apellido, una escudería o un circuito.</p>`;
    };
    let t; input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(draw, 90); });
    draw();
  }
  // ------- mosaico: las fotos rotan solas cada pocos segundos -------
  const mosaics = [...document.querySelectorAll('[data-rotate]')];
  if (mosaics.length) {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    mosaics.forEach((fig, k) => {
      const imgs = [...fig.querySelectorAll('.mosaic-img')];
      const capB = fig.querySelector('figcaption b');
      const capS = fig.querySelector('figcaption span');
      if (imgs.length < 2 || reduceMotion) return;
      let i = 0, visible = true;
      const paint = () => {
        imgs.forEach((im, j) => im.classList.toggle('is-on', j === i));
        if (capB) capB.textContent = imgs[i].dataset.label || capB.textContent;
        if (capS) capS.textContent = imgs[i].dataset.sub || '';
      };
      if ('IntersectionObserver' in window) {
        new IntersectionObserver((es) => es.forEach((e) => { visible = e.isIntersecting; }),
          { threshold: 0.1 }).observe(fig);
      }
      setInterval(() => {
        if (!visible || document.hidden) return;
        i = (i + 1) % imgs.length;
        paint();
      }, 6500 + k * 900);
    });
  }

  // ------- lista de pilotos: ordenar y filtrar sin recargar -------
  const grid = document.querySelector('[data-driver-grid]');
  if (grid) {
    const cards = [...grid.children];
    const order = new Map(cards.map((c, i) => [c, i]));
    const box = document.querySelector('[data-driver-filter]');
    const strip = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const plain = new Map(cards.map((c) => [c, strip(c.textContent + ' ' + c.dataset.team)]));

    const apply = (key) => {
      let list = [...cards];
      if (key === 'name') list.sort((a, b) => a.dataset.name.localeCompare(b.dataset.name));
      else if (key === 'pos') list.sort((a, b) => order.get(a) - order.get(b));
      else if (key === 'age') list.sort((a, b) => Number(a.dataset.age) - Number(b.dataset.age));
      else list.sort((a, b) => Number(b.dataset[key]) - Number(a.dataset[key]));
      list.forEach((c) => grid.appendChild(c));
    };
    $$('[data-sort]').forEach((btn) => btn.addEventListener('click', () => {
      $$('[data-sort]').forEach((b) => b.classList.toggle('is-on', b === btn));
      apply(btn.dataset.sort);
    }));
    if (box) box.addEventListener('input', () => {
      const q = strip(box.value.trim());
      cards.forEach((c) => { c.hidden = q && !plain.get(c).includes(q); });
    });
  }

  const navLinks = document.querySelector('.nav-links');
  if (navLinks) {
    const sync = () => {
      const over = navLinks.scrollWidth - navLinks.clientWidth > 4;
      navLinks.classList.toggle('is-scrollable', over);
      navLinks.classList.toggle('at-end', over && navLinks.scrollLeft + navLinks.clientWidth >= navLinks.scrollWidth - 4);
    };
    navLinks.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    sync();
  }


})();
