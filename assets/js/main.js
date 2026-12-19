(function () {
  const cfg = window.LOVE_CONFIG;
  if (!cfg) return;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function diffParts(fromIso, toDate = new Date()) {
    const from = new Date(fromIso);
    if (Number.isNaN(from.getTime())) return null;

    let years = toDate.getFullYear() - from.getFullYear();
    let months = toDate.getMonth() - from.getMonth();
    let days = toDate.getDate() - from.getDate();

    if (days < 0) {
      months -= 1;
      const prev = new Date(toDate.getFullYear(), toDate.getMonth(), 0);
      days += prev.getDate();
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }

    const totalMs = Math.max(0, toDate - from);
    const totalDays = Math.floor(totalMs / (1000 * 60 * 60 * 24));
    const hours = Math.floor((totalMs / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((totalMs / (1000 * 60)) % 60);
    const seconds = Math.floor((totalMs / 1000) % 60);

    return { years, months, days, totalDays, hours, minutes, seconds };
  }

  function formatSince(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString("ru-RU", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }

  function bindIntro() {
    const gate = $("#intro-gate");
    const btn = $("#intro-heart");
    if (!gate || !btn) return;

    if (sessionStorage.getItem("love_intro_seen")) {
      gate.classList.add("is-hidden");
      return;
    }

    btn.addEventListener("click", () => {
      sessionStorage.setItem("love_intro_seen", "1");
      gate.classList.add("is-hidden");
      try {
        const audio = $("#bg-music");
        if (audio && cfg.musicFile) audio.play().catch(() => {});
      } catch (_) {}
    });
  }

  function fillMeta() {
    document.title = `${cfg.couple.name1} & ${cfg.couple.name2} · ${cfg.couple.title}`;

    const map = {
      "[data-brand]": `${cfg.couple.name1} ${cfg.couple.emoji} ${cfg.couple.name2}`,
      "[data-title]": cfg.couple.title,
      "[data-subtitle]": cfg.couple.subtitle,
      "[data-quote]": cfg.quote,
      "[data-letter-title]": cfg.letter.title,
      "[data-letter-body]": cfg.letter.text,
    };

    Object.entries(map).forEach(([sel, text]) => {
      const el = $(sel);
      if (el) el.textContent = text;
    });
  }

  function renderCounter(el, iso, label) {
    if (!el || !iso) return;
    const parts = diffParts(iso);
    if (!parts) return;

    el.innerHTML = `
      <h3>${label}</h3>
      <div class="counter-value">${parts.totalDays} <span style="font-size:0.45em">дней</span></div>
      <div class="counter-detail">с ${formatSince(iso)}</div>
      <div class="counter-ticker">
        <span>${parts.years} г.</span>
        <span>${parts.months} мес.</span>
        <span>${parts.days} дн.</span>
        <span>${pad(parts.hours)}:${pad(parts.minutes)}:${pad(parts.seconds)}</span>
      </div>
    `;
  }

  function tickCounters() {
    renderCounter($("#counter-chat"), cfg.dates.chattingSince, "Общаемся");
    renderCounter($("#counter-together"), cfg.dates.togetherSince, "Вместе");

    const meetEl = $("#counter-meet");
    if (meetEl && !cfg.dates.nextMeet) {
      meetEl.hidden = true;
    } else if (meetEl && cfg.dates.nextMeet) {
      const target = new Date(cfg.dates.nextMeet);
      const now = new Date();
      const diff = target - now;
      if (diff > 0) {
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
        meetEl.innerHTML = `
          <h3>До встречи</h3>
          <div class="counter-value">${days} <span style="font-size:0.45em">дней</span></div>
          <div class="counter-detail">ещё ~${hours} ч.</div>
        `;
      } else {
        meetEl.innerHTML = `<h3>До встречи</h3><div class="counter-value">скоро ♥</div>`;
      }
    }
  }

  function renderTimeline() {
    const root = $("#timeline");
    if (!root) return;
    root.innerHTML = (cfg.timeline || [])
      .map(
        (item) => `
      <article class="timeline-item">
        <div class="timeline-date">${item.date} · ${item.tag || ""}</div>
        <h3>${item.title}</h3>
        <p>${item.text}</p>
        ${item.photo ? `<img class="timeline-photo" src="${item.photo}" alt="" loading="lazy" />` : ""}
      </article>`
      )
      .join("");
  }

  function renderPhotos() {
    const root = $("#photo-grid");
    if (!root) return;
    root.innerHTML = (cfg.photos || [])
      .map(
        (p, i) => `
      <button type="button" class="photo-card" data-photo-index="${i}" aria-label="Открыть фото">
        <img src="${p.src}" alt="${p.caption || ""}" loading="lazy" />
        <div class="photo-meta">
          <strong>${p.caption || ""}</strong>
          <span>${p.date || ""}</span>
        </div>
      </button>`
      )
      .join("");

    let lightboxIndex = 0;
    const lightbox = $("#lightbox");
    const lightboxImg = $("#lightbox-img");

    function openAt(index) {
      lightboxIndex = index;
      const photo = cfg.photos[index];
      if (!photo || !lightbox || !lightboxImg) return;
      lightboxImg.src = photo.src;
      lightboxImg.alt = photo.caption || "";
      lightbox.classList.add("is-open");
    }

    root.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-photo-index]");
      if (!btn) return;
      openAt(Number(btn.dataset.photoIndex));
    });

    $("#lightbox-close")?.addEventListener("click", () => lightbox?.classList.remove("is-open"));
    lightbox?.addEventListener("click", (e) => {
      if (e.target === lightbox) lightbox.classList.remove("is-open");
    });

    window.addEventListener("keydown", (e) => {
      if (!lightbox?.classList.contains("is-open")) return;
      if (e.key === "Escape") lightbox.classList.remove("is-open");
      if (e.key === "ArrowRight") openAt((lightboxIndex + 1) % cfg.photos.length);
      if (e.key === "ArrowLeft")
        openAt((lightboxIndex - 1 + cfg.photos.length) % cfg.photos.length);
    });
  }

  function renderVideos() {
    const root = $("#video-grid");
    if (!root) return;
    const videos = cfg.videos || [];
    if (!videos.length) {
      root.innerHTML =
        '<p style="color:var(--muted)">Сюда позже добавим наши видео — mp4 или ссылку YouTube в config.js.</p>';
      return;
    }
    root.innerHTML = videos
      .map(
        (v, i) => `
      <article class="video-card">
        <button type="button" class="video-thumb" data-video-index="${i}">
          <img src="${v.poster || v.src}" alt="" loading="lazy" />
          <span class="play-badge">▶</span>
        </button>
        <div class="video-body">
          <strong>${v.title}</strong>
          <p style="margin:0.35rem 0 0;color:var(--muted);font-size:0.9rem">${v.note || ""}</p>
        </div>
      </article>`
      )
      .join("");

    const modal = $("#video-modal");
    const slot = $("#video-slot");

    root.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-video-index]");
      if (!btn || !modal || !slot) return;
        const v = videos[Number(btn.dataset.videoIndex)];
      slot.innerHTML = "";

      if (v.youtube) {
        const id = extractYoutubeId(v.youtube);
        const iframe = document.createElement("iframe");
        iframe.src = `https://www.youtube.com/embed/${id}?autoplay=1`;
        iframe.allow = "autoplay; encrypted-media";
        iframe.allowFullscreen = true;
        slot.appendChild(iframe);
      } else if (v.src) {
        const video = document.createElement("video");
        video.src = v.src;
        video.controls = true;
        video.autoplay = true;
        slot.appendChild(video);
      } else {
        slot.innerHTML =
          '<p style="color:#fff;padding:1rem">Добавьте mp4 в config.js или ссылку YouTube</p>';
      }
      modal.classList.add("is-open");
    });

    $("#video-close")?.addEventListener("click", () => {
      modal?.classList.remove("is-open");
      if (slot) slot.innerHTML = "";
    });
  }

  function extractYoutubeId(url) {
    const m = String(url).match(
      /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([^?&]+)/
    );
    return m ? m[1] : url;
  }

  function renderLists() {
    const love = $("#list-love");
    const quirks = $("#list-quirks");
    if (love)
      love.innerHTML = (cfg.favorites?.love || [])
        .map((x) => `<li>${x}</li>`)
        .join("");
    if (quirks)
      quirks.innerHTML = (cfg.favorites?.quirks || [])
        .map((x) => `<li>${x}</li>`)
        .join("");
  }

  function bindLoveNote() {
    const box = $("#note-text");
    const btn = $("#note-btn");
    if (!box || !btn) return;
    const notes = cfg.loveNotes || [];
    btn.addEventListener("click", () => {
      const pick = notes[Math.floor(Math.random() * notes.length)];
      box.textContent = pick || "Люблю тебя.";
      box.style.animation = "none";
      void box.offsetWidth;
      box.style.animation = "pulse-heart 0.6s ease";
    });
  }

  function initHearts() {
    const canvas = $("#hearts-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const hearts = [];
    const colors = ["#f8c4d8", "#e88aae", "#ffd6e5", "#ffffff"];

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    for (let i = 0; i < 36; i++) {
      hearts.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        s: 6 + Math.random() * 14,
        vx: (Math.random() - 0.5) * 0.4,
        vy: -0.2 - Math.random() * 0.6,
        c: colors[i % colors.length],
        a: 0.15 + Math.random() * 0.45,
      });
    }

    function heartPath(x, y, size) {
      ctx.beginPath();
      ctx.moveTo(x, y + size / 4);
      ctx.bezierCurveTo(x, y, x - size / 2, y, x - size / 2, y + size / 4);
      ctx.bezierCurveTo(x - size / 2, y + size / 2, x, y + (size * 3) / 4, x, y + size);
      ctx.bezierCurveTo(x, y + (size * 3) / 4, x + size / 2, y + size / 2, x + size / 2, y + size / 4);
      ctx.bezierCurveTo(x + size / 2, y, x, y, x, y + size / 4);
      ctx.closePath();
    }

    function frame() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      hearts.forEach((h) => {
        h.x += h.vx;
        h.y += h.vy;
        if (h.y < -30) {
          h.y = canvas.height + 20;
          h.x = Math.random() * canvas.width;
        }
        ctx.globalAlpha = h.a;
        ctx.fillStyle = h.c;
        heartPath(h.x, h.y, h.s);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      requestAnimationFrame(frame);
    }
    frame();
  }

  function bindNavActive() {
    const links = $$(".nav-links a");
    const sections = links
      .map((a) => {
        const id = a.getAttribute("href")?.slice(1);
        const el = id ? document.getElementById(id) : null;
        return el ? { a, el } : null;
      })
      .filter(Boolean);

    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            links.forEach((l) => l.classList.toggle("is-active", l.getAttribute("href") === `#${id}`));
          }
        });
      },
      { rootMargin: "-40% 0px -50% 0px" }
    );

    sections.forEach(({ el }) => obs.observe(el));
  }

  fillMeta();
  renderTimeline();
  renderPhotos();
  renderVideos();
  renderLists();
  bindLoveNote();
  bindIntro();
  bindNavActive();
  initHearts();
  tickCounters();
  setInterval(tickCounters, 1000);
})();