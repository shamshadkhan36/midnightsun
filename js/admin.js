/* ==========================================================================
   MIDNIGHT SUN STUDIOS — PRIVATE STUDIO ADMIN CONTROLLER
   Accessible strictly via direct URL (/admin.html or /admin/).
   ========================================================================== */

(function () {
  const PASSCODE_SHA256 = "936aa268ed95422f70ffd7c2a60af7fde8ced32402ed9a45e5a39505ad144af2";
  const SESSION_UNLOCK_KEY = "mss_admin_unlocked_v1";
  const DRAFT_KEY = "mss_admin_draft_v1";

  let works = [];
  let config = null;
  let currentCatFilter = "all";
  let currentSearch = "";

  // Pure-JS SHA-256 so passcode check works identically on both HTTPS and file://
  function sha256Hex(str) {
    const utf8 = unescape(encodeURIComponent(str));
    const bytes = [];
    for (let i = 0; i < utf8.length; i++) bytes.push(utf8.charCodeAt(i));
    const l = bytes.length * 8;
    bytes.push(0x80);
    while ((bytes.length % 64) !== 56) bytes.push(0);
    for (let i = 7; i >= 0; i--) bytes.push((l >>> (i * 8)) & 0xff);

    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    let H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const rotr = (n, x) => (x >>> n) | (x << (32 - n));

    for (let i = 0; i < bytes.length; i += 64) {
      const W = new Array(64);
      for (let t = 0; t < 16; t++) {
        W[t] = (bytes[i + t * 4] << 24) | (bytes[i + t * 4 + 1] << 16) | (bytes[i + t * 4 + 2] << 8) | bytes[i + t * 4 + 3];
      }
      for (let t = 16; t < 64; t++) {
        const s0 = rotr(7, W[t - 15]) ^ rotr(18, W[t - 15]) ^ (W[t - 15] >>> 3);
        const s1 = rotr(17, W[t - 2]) ^ rotr(19, W[t - 2]) ^ (W[t - 2] >>> 10);
        W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let t = 0; t < 64; t++) {
        const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
        const ch = (e & f) ^ (~e & g);
        const temp1 = (h + S1 + ch + K[t] + W[t]) | 0;
        const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + temp1) | 0;
        d = c; c = b; b = a; a = (temp1 + temp2) | 0;
      }
      H = [
        (H[0] + a) | 0, (H[1] + b) | 0, (H[2] + c) | 0, (H[3] + d) | 0,
        (H[4] + e) | 0, (H[5] + f) | 0, (H[6] + g) | 0, (H[7] + h) | 0
      ];
    }
    return H.map(x => (x >>> 0).toString(16).padStart(8, "0")).join("");
  }

  function showToast(msg, isError = false) {
    const el = document.getElementById("adminToast");
    if (!el) return;
    el.textContent = msg;
    el.style.borderColor = isError ? "rgba(239,68,68,0.65)" : "rgba(230,167,60,0.65)";
    el.classList.remove("hidden");
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.add("hidden"), 3800);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function loadInitialState() {
    const baseProjects = Array.isArray(window.portfolioProjects) ? window.portfolioProjects : [];
    const baseConfig = window.DEFAULT_SITE_CONFIG || window.siteConfig || {};
    works = JSON.parse(JSON.stringify(baseProjects));
    config = JSON.parse(JSON.stringify(baseConfig));

    const badge = document.getElementById("draftStatusBadge");
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw);
        if (Array.isArray(draft.portfolioProjects)) works = draft.portfolioProjects;
        if (draft.siteConfig) {
          config = {
            ...config,
            ...draft.siteConfig,
            showreel: { ...config.showreel, ...(draft.siteConfig.showreel || {}) },
            about: { ...config.about, ...(draft.siteConfig.about || {}) },
            contact: { ...config.contact, ...(draft.siteConfig.contact || {}) }
          };
        }
        if (badge) badge.classList.remove("hidden");
      } else if (badge) {
        badge.classList.add("hidden");
      }
    } catch (e) {
      console.warn("Draft load failed:", e);
    }
  }

  function saveDraftToLocal(silent = false) {
    readSettingsFormIntoConfig();
    localStorage.setItem(DRAFT_KEY, JSON.stringify({
      portfolioProjects: works,
      siteConfig: config,
      savedAt: new Date().toISOString()
    }));
    const badge = document.getElementById("draftStatusBadge");
    if (badge) badge.classList.remove("hidden");
    if (!silent) showToast("Preview saved in browser. Open 'Preview Site' to inspect.");
  }

  function initAuthGate() {
    const lockScreen = document.getElementById("adminLockScreen");
    const dashboard = document.getElementById("adminDashboard");
    const form = document.getElementById("adminUnlockForm");
    const input = document.getElementById("adminPasscodeInput");
    const errEl = document.getElementById("adminLockError");
    const lockBtn = document.getElementById("btnLockAdmin");

    const unlock = () => {
      if (lockScreen) lockScreen.classList.add("hidden");
      if (dashboard) dashboard.classList.remove("hidden");
      loadInitialState();
      renderStats();
      renderWorksList();
      populateSettingsForm();
    };

    if (sessionStorage.getItem(SESSION_UNLOCK_KEY) === "1") {
      unlock();
    }

    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const val = (input?.value || "").trim();
        if (sha256Hex(val) === PASSCODE_SHA256) {
          sessionStorage.setItem(SESSION_UNLOCK_KEY, "1");
          if (errEl) errEl.classList.add("hidden");
          unlock();
        } else {
          if (errEl) errEl.classList.remove("hidden");
        }
      });
    }

    if (lockBtn) {
      lockBtn.addEventListener("click", () => {
        sessionStorage.removeItem(SESSION_UNLOCK_KEY);
        window.location.reload();
      });
    }
  }

  function renderStats() {
    const totalEl = document.getElementById("statTotalWorks");
    const featEl = document.getElementById("statFeaturedWorks");
    const ytEl = document.getElementById("statYoutubeWorks");
    const fbEl = document.getElementById("statFacebookWorks");
    const igEl = document.getElementById("statInstagramWorks");

    const featuredCount = works.filter(w => w.featured === true).length;
    const ytCount = works.filter(w => w.youtubeId || w.platform === "YouTube").length;
    const fbCount = works.filter(w => w.facebookUrl || w.platform === "Facebook").length;
    const igCount = works.filter(w => w.instagramCode || w.platform === "Instagram").length;

    if (totalEl) totalEl.textContent = String(works.length);
    if (featEl) featEl.textContent = `${featuredCount} / ${config?.allWorkLimit || 10}`;
    if (ytEl) ytEl.textContent = String(ytCount);
    if (fbEl) fbEl.textContent = String(fbCount);
    if (igEl) igEl.textContent = String(igCount);

    const allBadge = document.querySelector('[data-count="all"]');
    const featBadge = document.querySelector('[data-count="featured"]');
    if (allBadge) allBadge.textContent = String(works.length);
    if (featBadge) featBadge.textContent = String(featuredCount);
  }

  function getCardThumb(w) {
    if (w.youtubeId) return `https://img.youtube.com/vi/${w.youtubeId}/hqdefault.jpg`;
    return w.coverImage || "";
  }

  function renderWorksList() {
    const container = document.getElementById("adminWorksList");
    if (!container) return;

    const q = currentSearch.trim().toLowerCase();
    const items = works
      .map((w, idx) => ({ w, idx }))
      .filter(({ w }) => {
        if (currentCatFilter === "featured" && !w.featured) return false;
        if (currentCatFilter !== "all" && currentCatFilter !== "featured" && !(w.category || []).includes(currentCatFilter)) {
          return false;
        }
        if (q) {
          const hay = `${w.title} ${w.typeLabel} ${w.credit} ${w.client} ${w.platform}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

    if (!items.length) {
      container.innerHTML = `
        <div class="col-span-full rounded-xl border border-white/10 bg-[#101013] p-12 text-center text-xs font-mono text-white/45 uppercase tracking-widest">
          No matching works found.
        </div>
      `;
      return;
    }

    container.innerHTML = items.map(({ w, idx }) => {
      const thumb = getCardThumb(w);
      const cats = (w.category || []).join(", ");
      const thumbMarkup = thumb
        ? `<img src="${escapeHtml(thumb)}" alt="${escapeHtml(w.title)}" class="w-full h-full object-cover" loading="lazy" />`
        : `<div class="w-full h-full flex items-center justify-center text-[10px] font-mono text-amber-300/60 uppercase tracking-widest" style="background:${escapeHtml(w.fallbackCover || '#141311')}">${escapeHtml(w.platform || 'Video')}</div>`;

      return `
        <article class="rounded-lg border ${w.featured ? 'border-amber-400/45' : 'border-white/10'} bg-[#141311] overflow-hidden flex flex-col">
          <div class="relative aspect-video bg-black overflow-hidden">
            ${thumbMarkup}
            <div class="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-black/80 border border-white/10 text-[9px] font-mono uppercase tracking-wider text-white/80">
              ${escapeHtml(w.platform || 'Video')}
            </div>
            <button data-action="toggle-featured" data-idx="${idx}" title="Toggle Featured in All work" class="absolute top-2.5 right-2.5 px-2.5 py-1 rounded text-[10px] font-mono uppercase tracking-wider border ${w.featured ? 'bg-amber-400 text-black border-amber-400 font-bold' : 'bg-black/75 text-white/65 border-white/20 hover:border-amber-400'}">
              ${w.featured ? '★ All Work' : '☆ Feature'}
            </button>
          </div>

          <div class="p-4 flex-1 flex flex-col justify-between gap-3">
            <div class="space-y-1">
              <div class="text-[10px] font-mono uppercase tracking-[0.15em] text-amber-400/90">${escapeHtml(w.typeLabel || '')}</div>
              <h3 class="font-serif text-base text-white leading-snug line-clamp-2">${escapeHtml(w.title)}</h3>
              <div class="text-xs text-white/45">${escapeHtml(w.credit || 'Midnight Sun Studios')} &middot; ${escapeHtml(cats)}</div>
            </div>

            <div class="pt-3 border-t border-white/10 flex items-center justify-between gap-2 text-[11px] font-mono">
              <div class="flex items-center gap-1">
                <button data-action="move-up" data-idx="${idx}" class="admin-btn-ghost px-2 py-1" title="Move Up">&uarr;</button>
                <button data-action="move-down" data-idx="${idx}" class="admin-btn-ghost px-2 py-1" title="Move Down">&darr;</button>
              </div>
              <div class="flex items-center gap-1.5">
                <button data-action="edit" data-idx="${idx}" class="admin-btn-ghost px-2.5 py-1 text-amber-300">Edit</button>
                <button data-action="delete" data-idx="${idx}" class="admin-btn-ghost px-2.5 py-1 text-red-400 hover:border-red-400">Delete</button>
              </div>
            </div>
          </div>
        </article>
      `;
    }).join("");
  }

  function parseVideoUrl(url) {
    const u = (url || "").trim();
    const ytMatch = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{11})/);
    if (ytMatch) {
      return {
        platform: "YouTube",
        youtubeId: ytMatch[1],
        externalUrl: u,
        coverImage: `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`
      };
    }
    const plMatch = u.match(/youtube\.com\/playlist\?list=([A-Za-z0-9_-]+)/);
    if (plMatch) {
      return {
        platform: "YouTube",
        youtubePlaylistId: plMatch[1],
        externalUrl: u,
        coverImage: ""
      };
    }
    const igMatch = u.match(/instagram\.com\/(?:reel|p|tv)\/([A-Za-z0-9_-]+)/);
    if (igMatch) {
      return {
        platform: "Instagram",
        instagramCode: igMatch[1],
        instagramUrl: `https://www.instagram.com/reel/${igMatch[1]}/`,
        externalUrl: u,
        coverImage: ""
      };
    }
    if (u.includes("facebook.com") || u.includes("fb.watch")) {
      return {
        platform: "Facebook",
        facebookUrl: u,
        externalUrl: u,
        coverImage: ""
      };
    }
    return {
      platform: "Video",
      externalUrl: u,
      coverImage: ""
    };
  }

  function openWorkEditor(idx = -1) {
    const overlay = document.getElementById("workEditorOverlay");
    const heading = document.getElementById("workEditorTitle");
    const idxInput = document.getElementById("editWorkIndex");
    const urlInput = document.getElementById("workUrlInput");
    const titleInput = document.getElementById("workTitleInput");
    const typeInput = document.getElementById("workTypeLabelInput");
    const creditInput = document.getElementById("workCreditInput");
    const clientInput = document.getElementById("workClientInput");
    const yearInput = document.getElementById("workYearInput");
    const thumbInput = document.getElementById("workThumbInput");
    const featuredInput = document.getElementById("workFeaturedInput");
    const taglineInput = document.getElementById("workTaglineInput");
    const infoEl = document.getElementById("workUrlDetectedInfo");

    idxInput.value = String(idx);
    document.querySelectorAll('input[name="workCat"]').forEach(cb => { cb.checked = false; });

    if (idx >= 0 && works[idx]) {
      const w = works[idx];
      heading.textContent = "Edit Work";
      urlInput.value = w.externalUrl || (w.youtubeId ? `https://www.youtube.com/watch?v=${w.youtubeId}` : w.youtubePlaylistId ? `https://www.youtube.com/playlist?list=${w.youtubePlaylistId}` : w.facebookUrl || w.instagramUrl || "");
      titleInput.value = w.title || "";
      typeInput.value = w.typeLabel || "";
      creditInput.value = w.credit || "Nikhil Ingle";
      clientInput.value = w.client || "";
      yearInput.value = w.year || "2026";
      thumbInput.value = w.coverImage || "";
      featuredInput.checked = Boolean(w.featured);
      taglineInput.value = w.tagline || "";
      (w.category || []).forEach(c => {
        const cb = document.querySelector(`input[name="workCat"][value="${c}"]`);
        if (cb) cb.checked = true;
      });
      infoEl.textContent = `Platform: ${w.platform || "Video"}${w.youtubeId ? ` (ID: ${w.youtubeId})` : ""}`;
    } else {
      heading.textContent = "Add New Work";
      urlInput.value = "";
      titleInput.value = "";
      typeInput.value = "";
      creditInput.value = "Sahil Tagotra";
      clientInput.value = "";
      yearInput.value = "2026";
      thumbInput.value = "";
      featuredInput.checked = false;
      taglineInput.value = "";
      infoEl.textContent = "";
    }

    overlay.classList.remove("hidden");
  }

  function closeWorkEditor() {
    document.getElementById("workEditorOverlay")?.classList.add("hidden");
  }

  function populateSettingsForm() {
    if (!config) return;
    document.getElementById("cfgShowreelMode").value = config.showreel?.mode || "coming_soon";
    document.getElementById("cfgShowreelHeading").value = config.showreel?.heading || "Coming Soon";
    document.getElementById("cfgShowreelSubtext").value = config.showreel?.subtext || "(Edit is in the Process)";
    document.getElementById("cfgShowreelUrl").value = config.showreel?.videoUrl || "";
    document.getElementById("cfgShowreelDesc").value = config.showreel?.description || "";

    document.getElementById("cfgAboutHeadline").value = config.about?.headline || "";
    document.getElementById("cfgAboutClosing").value = config.about?.closing || "";

    const statsGrid = document.getElementById("cfgAboutStatsGrid");
    if (statsGrid && Array.isArray(config.about?.stats)) {
      statsGrid.innerHTML = config.about.stats.map((s, i) => `
        <div class="rounded-lg border border-white/10 bg-black/40 p-3 space-y-2">
          <div class="text-[10px] font-mono uppercase tracking-wider text-amber-400/80">Stat #${i + 1}</div>
          <div class="grid grid-cols-3 gap-2">
            <input type="text" data-stat-field="label" data-stat-idx="${i}" value="${escapeHtml(s.label)}" placeholder="Label" class="admin-input col-span-3 text-xs" />
            <input type="number" data-stat-field="target" data-stat-idx="${i}" value="${escapeHtml(s.target)}" placeholder="Num" class="admin-input col-span-2 text-xs" />
            <input type="text" data-stat-field="suffix" data-stat-idx="${i}" value="${escapeHtml(s.suffix)}" placeholder="+" class="admin-input text-xs" />
          </div>
        </div>
      `).join("");
    }

    document.getElementById("cfgAllWorkLimit").value = String(config.allWorkLimit || 10);
    document.getElementById("cfgSectionLimit").value = String(config.sectionInitialLimit || 6);

    document.getElementById("cfgContactEmail").value = config.contact?.email || "";
    document.getElementById("cfgSocialInstagram").value = config.contact?.instagram || "";
    document.getElementById("cfgSocialBehance").value = config.contact?.behance || "";
    document.getElementById("cfgSocialVimeo").value = config.contact?.vimeo || "";
    document.getElementById("cfgSocialLinkedin").value = config.contact?.linkedin || "";
  }

  function readSettingsFormIntoConfig() {
    if (!config) return;
    config.showreel = {
      mode: document.getElementById("cfgShowreelMode").value,
      heading: document.getElementById("cfgShowreelHeading").value.trim(),
      subtext: document.getElementById("cfgShowreelSubtext").value.trim(),
      videoUrl: document.getElementById("cfgShowreelUrl").value.trim(),
      description: document.getElementById("cfgShowreelDesc").value.trim()
    };
    config.about.headline = document.getElementById("cfgAboutHeadline").value.trim();
    config.about.closing = document.getElementById("cfgAboutClosing").value.trim();

    document.querySelectorAll("[data-stat-field]").forEach(inp => {
      const idx = parseInt(inp.dataset.statIdx, 10);
      const field = inp.dataset.statField;
      if (config.about?.stats?.[idx]) {
        config.about.stats[idx][field] = field === "target" ? Number(inp.value || 0) : inp.value.trim();
      }
    });

    config.allWorkLimit = Math.max(1, parseInt(document.getElementById("cfgAllWorkLimit").value || "10", 10));
    config.sectionInitialLimit = Math.max(1, parseInt(document.getElementById("cfgSectionLimit").value || "6", 10));

    config.contact = {
      email: document.getElementById("cfgContactEmail").value.trim(),
      instagram: document.getElementById("cfgSocialInstagram").value.trim(),
      behance: document.getElementById("cfgSocialBehance").value.trim(),
      vimeo: document.getElementById("cfgSocialVimeo").value.trim(),
      linkedin: document.getElementById("cfgSocialLinkedin").value.trim()
    };
  }

  function generatePortfolioDataJs() {
    return `/* ==========================================================================
   MIDNIGHT SUN STUDIOS — OFFICIAL WORKS PORTFOLIO REPOSITORY
   Updated via Studio Admin (${new Date().toISOString()})
   ========================================================================== */

const portfolioProjects = ${JSON.stringify(works, null, 2)};

// Export to window
window.portfolioProjects = portfolioProjects;
`;
  }

  function generateSiteConfigJs() {
    readSettingsFormIntoConfig();
    return `/* ==========================================================================
   MIDNIGHT SUN STUDIOS — SITE CONFIGURATION & LIVE OVERRIDE BRIDGE
   Updated via Studio Admin (${new Date().toISOString()})
   ========================================================================== */

(function () {
  const DEFAULT_SITE_CONFIG = ${JSON.stringify(config, null, 2)};

  window.DEFAULT_SITE_CONFIG = DEFAULT_SITE_CONFIG;
  window.siteConfig = JSON.parse(JSON.stringify(DEFAULT_SITE_CONFIG));

  window.applyAdminDraftIfPresent = function () {
    try {
      const raw = localStorage.getItem("mss_admin_draft_v1");
      if (raw) {
        const draft = JSON.parse(raw);
        if (Array.isArray(draft.portfolioProjects)) {
          window.portfolioProjects = draft.portfolioProjects;
        }
        if (draft.siteConfig && typeof draft.siteConfig === "object") {
          window.siteConfig = {
            ...DEFAULT_SITE_CONFIG,
            ...draft.siteConfig,
            showreel: { ...DEFAULT_SITE_CONFIG.showreel, ...(draft.siteConfig.showreel || {}) },
            about: { ...DEFAULT_SITE_CONFIG.about, ...(draft.siteConfig.about || {}) },
            contact: { ...DEFAULT_SITE_CONFIG.contact, ...(draft.siteConfig.contact || {}) }
          };
        }
      }
    } catch (err) {
      console.warn("Could not parse local admin draft:", err);
    }

    const cfg = window.siteConfig || DEFAULT_SITE_CONFIG;

    const aboutHeadline = document.getElementById("aboutHeadline");
    if (aboutHeadline && cfg.about?.headline) aboutHeadline.textContent = cfg.about.headline;
    const aboutClosing = document.getElementById("aboutClosing");
    if (aboutClosing && cfg.about?.closing) aboutClosing.textContent = cfg.about.closing;
    if (Array.isArray(cfg.about?.stats)) {
      cfg.about.stats.forEach((stat) => {
        const card = document.querySelector(\`[data-stat-key="\${stat.key}"]\`);
        if (!card) return;
        const labelEl = card.querySelector("[data-stat-label]");
        const numEl = card.querySelector(".counter-number");
        if (labelEl) labelEl.textContent = stat.label;
        if (numEl) {
          numEl.setAttribute("data-target", String(stat.target));
          numEl.setAttribute("data-suffix", stat.suffix || "");
          numEl.textContent = \`\${stat.target}\${stat.suffix || ""}\`;
        }
      });
    }

    const emailLink = document.getElementById("contactEmailLink");
    if (emailLink && cfg.contact?.email) emailLink.href = \`mailto:\${cfg.contact.email}\`;
    ["instagram", "behance", "vimeo", "linkedin"].forEach((network) => {
      const linkEl = document.querySelector(\`[data-social="\${network}"]\`);
      if (linkEl && cfg.contact?.[network]) linkEl.href = cfg.contact[network];
    });

    const showreelBody = document.getElementById("showreelMediaContainer");
    if (showreelBody && cfg.showreel) {
      if (cfg.showreel.mode === "youtube" && cfg.showreel.videoUrl) {
        const ytMatch = cfg.showreel.videoUrl.match(/(?:youtu\\.be\\/|v=|embed\\/)([A-Za-z0-9_-]{11})/);
        const ytId = ytMatch ? ytMatch[1] : cfg.showreel.videoUrl;
        showreelBody.innerHTML = \`
          <div class="relative aspect-video rounded-xl overflow-hidden bg-black border border-white/10">
            <iframe id="showreelIframePlayer" class="w-full h-full" src="https://www.youtube.com/embed/\${ytId}?rel=0&modestbranding=1" title="Midnight Sun Studios Showreel" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>
          </div>
        \`;
      } else if (cfg.showreel.mode === "video" && cfg.showreel.videoUrl) {
        showreelBody.innerHTML = \`
          <div class="relative aspect-video rounded-xl overflow-hidden bg-black border border-white/10">
            <video id="showreelVideoPlayer" class="w-full h-full object-cover" controls playsinline>
              <source src="\${cfg.showreel.videoUrl}" type="video/mp4">
              Your browser does not support HTML5 video.
            </video>
          </div>
        \`;
      } else {
        const headingEl = showreelBody.querySelector("[data-showreel-heading]");
        const subtextEl = showreelBody.querySelector("[data-showreel-subtext]");
        const descEl = showreelBody.querySelector("[data-showreel-desc]");
        if (headingEl && cfg.showreel.heading) headingEl.textContent = cfg.showreel.heading;
        if (subtextEl && cfg.showreel.subtext) subtextEl.textContent = cfg.showreel.subtext;
        if (descEl && cfg.showreel.description) descEl.textContent = cfg.showreel.description;
      }
    }
  };
})();
`;
  }

  function downloadFile(filename, content) {
    const blob = new Blob([content], { type: "application/javascript;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function publishFileToGitHub(repo, branch, token, path, content, message) {
    const apiBase = `https://api.github.com/repos/${repo}/contents/${path}`;
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json"
    };

    let sha = undefined;
    const getRes = await fetch(`${apiBase}?ref=${encodeURIComponent(branch)}`, { headers });
    if (getRes.ok) {
      const meta = await getRes.json();
      sha = meta.sha;
    }

    const b64 = btoa(unescape(encodeURIComponent(content)));
    const putRes = await fetch(apiBase, {
      method: "PUT",
      headers,
      body: JSON.stringify({ message, content: b64, branch, sha })
    });
    if (!putRes.ok) {
      const errData = await putRes.json().catch(() => ({}));
      throw new Error(errData.message || `HTTP ${putRes.status}`);
    }
    return putRes.json();
  }

  function bindEvents() {
    // Primary admin tabs
    document.querySelectorAll("[data-admin-panel]").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-admin-panel]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        const target = btn.dataset.adminPanel;
        document.getElementById("panelWorks")?.classList.toggle("hidden", target !== "works");
        document.getElementById("panelSettings")?.classList.toggle("hidden", target !== "settings");
      });
    });

    // Category filters & search
    document.querySelectorAll(".admin-work-filter").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".admin-work-filter").forEach(b => b.classList.remove("active", "admin-tab"));
        btn.classList.add("active", "admin-tab");
        currentCatFilter = btn.dataset.cat || "all";
        renderWorksList();
      });
    });

    document.getElementById("adminSearchInput")?.addEventListener("input", (e) => {
      currentSearch = e.target.value || "";
      renderWorksList();
    });

    // Works card actions
    document.getElementById("adminWorksList")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      const idx = parseInt(btn.dataset.idx, 10);
      const action = btn.dataset.action;
      if (Number.isNaN(idx) || !works[idx]) return;

      if (action === "toggle-featured") {
        works[idx].featured = !works[idx].featured;
        saveDraftToLocal(true);
        renderStats();
        renderWorksList();
        showToast(works[idx].featured ? "Added to All work mix." : "Removed from All work mix.");
      } else if (action === "move-up" && idx > 0) {
        [works[idx - 1], works[idx]] = [works[idx], works[idx - 1]];
        saveDraftToLocal(true);
        renderWorksList();
      } else if (action === "move-down" && idx < works.length - 1) {
        [works[idx + 1], works[idx]] = [works[idx], works[idx + 1]];
        saveDraftToLocal(true);
        renderWorksList();
      } else if (action === "edit") {
        openWorkEditor(idx);
      } else if (action === "delete") {
        if (confirm(`Delete "${works[idx].title}"?`)) {
          works.splice(idx, 1);
          saveDraftToLocal(true);
          renderStats();
          renderWorksList();
          showToast("Work removed from draft.");
        }
      }
    });

    // Add Work & Modal Controls
    document.getElementById("btnAddNewWork")?.addEventListener("click", () => openWorkEditor(-1));
    document.getElementById("btnCloseWorkEditor")?.addEventListener("click", closeWorkEditor);
    document.getElementById("btnCancelWorkEditor")?.addEventListener("click", closeWorkEditor);

    document.getElementById("btnParseWorkUrl")?.addEventListener("click", async () => {
      const urlVal = document.getElementById("workUrlInput").value.trim();
      const infoEl = document.getElementById("workUrlDetectedInfo");
      const parsed = parseVideoUrl(urlVal);
      infoEl.textContent = `Detected: ${parsed.platform}${parsed.youtubeId ? ` (ID: ${parsed.youtubeId})` : parsed.instagramCode ? ` (Reel: ${parsed.instagramCode})` : ""}`;

      if (parsed.youtubeId && !document.getElementById("workTitleInput").value.trim()) {
        try {
          const res = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(urlVal)}&format=json`);
          if (res.ok) {
            const data = await res.json();
            if (data.title) document.getElementById("workTitleInput").value = data.title;
          }
        } catch (_) {}
      }
    });

    document.getElementById("workEditorForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const idx = parseInt(document.getElementById("editWorkIndex").value, 10);
      const urlVal = document.getElementById("workUrlInput").value.trim();
      const parsed = parseVideoUrl(urlVal);
      const title = document.getElementById("workTitleInput").value.trim();
      const typeLabel = document.getElementById("workTypeLabelInput").value.trim().toUpperCase();
      const credit = document.getElementById("workCreditInput").value.trim();
      const client = document.getElementById("workClientInput").value.trim() || "Midnight Sun Studios";
      const year = document.getElementById("workYearInput").value.trim() || "2026";
      const customThumb = document.getElementById("workThumbInput").value.trim();
      const featured = document.getElementById("workFeaturedInput").checked;
      const tagline = document.getElementById("workTaglineInput").value.trim() || title;
      const categories = Array.from(document.querySelectorAll('input[name="workCat"]:checked')).map(c => c.value);

      if (!categories.length) {
        showToast("Select at least one category.", true);
        return;
      }

      const existing = idx >= 0 ? works[idx] : {};
      const slug = (title || "work").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);

      const entry = {
        ...existing,
        id: existing.id || `${slug}-${Date.now().toString(36)}`,
        title,
        typeLabel,
        credit,
        featured,
        tagline,
        category: categories,
        roles: existing.roles || ["Video Editor", "Post-Production"],
        client,
        year,
        duration: parsed.platform,
        platform: parsed.platform,
        externalUrl: parsed.externalUrl,
        coverImage: customThumb || parsed.coverImage || "",
        fallbackCover: existing.fallbackCover || "radial-gradient(circle at 50% 45%, rgba(180,120,45,0.28), #120d08 75%)",
        synopsis: existing.synopsis || tagline,
        technicalSpecs: existing.technicalSpecs || {
          camera: "Digital Production",
          aspectRatio: "16:9 Broadcast",
          grade: "Studio Master",
          sound: "Stereo Mix"
        }
      };

      delete entry.youtubeId;
      delete entry.youtubePlaylistId;
      delete entry.facebookUrl;
      delete entry.instagramCode;
      delete entry.instagramUrl;
      if (parsed.youtubeId) entry.youtubeId = parsed.youtubeId;
      if (parsed.youtubePlaylistId) entry.youtubePlaylistId = parsed.youtubePlaylistId;
      if (parsed.facebookUrl) entry.facebookUrl = parsed.facebookUrl;
      if (parsed.instagramCode) {
        entry.instagramCode = parsed.instagramCode;
        entry.instagramUrl = parsed.instagramUrl;
      }

      if (idx >= 0) {
        works[idx] = entry;
      } else {
        works.unshift(entry);
      }

      closeWorkEditor();
      saveDraftToLocal(true);
      renderStats();
      renderWorksList();
      showToast(idx >= 0 ? "Work updated in preview." : "New work added to preview.");
    });

    // Settings & Top Actions
    document.getElementById("btnSaveLocalPreview")?.addEventListener("click", () => saveDraftToLocal(false));
    document.getElementById("btnApplySettingsPreview")?.addEventListener("click", () => saveDraftToLocal(false));

    // Publish Modal
    const pubOverlay = document.getElementById("publishModalOverlay");
    document.getElementById("btnOpenPublishModal")?.addEventListener("click", () => {
      const savedToken = sessionStorage.getItem("mss_gh_token") || "";
      if (savedToken) document.getElementById("ghTokenInput").value = savedToken;
      pubOverlay?.classList.remove("hidden");
    });
    document.getElementById("btnClosePublishModal")?.addEventListener("click", () => pubOverlay?.classList.add("hidden"));

    document.getElementById("btnDownloadPortfolioJs")?.addEventListener("click", () => {
      downloadFile("portfolio-data.js", generatePortfolioDataJs());
      showToast("Downloaded portfolio-data.js");
    });
    document.getElementById("btnDownloadSiteConfigJs")?.addEventListener("click", () => {
      downloadFile("site-config.js", generateSiteConfigJs());
      showToast("Downloaded site-config.js");
    });

    document.getElementById("btnResetDraft")?.addEventListener("click", () => {
      if (confirm("Discard local browser preview changes and reload from repo files?")) {
        localStorage.removeItem(DRAFT_KEY);
        window.location.reload();
      }
    });

    document.getElementById("btnPublishGithub")?.addEventListener("click", async () => {
      const repo = document.getElementById("ghRepoInput").value.trim();
      const branch = document.getElementById("ghBranchInput").value.trim() || "main";
      const token = document.getElementById("ghTokenInput").value.trim();
      const message = document.getElementById("ghCommitInput").value.trim() || "Update via Midnight Sun Admin";
      const statusEl = document.getElementById("ghPublishStatus");

      if (!repo || !token) {
        statusEl.textContent = "Please enter repository and GitHub Personal Access Token.";
        statusEl.className = "text-xs font-mono pt-1 text-red-400";
        statusEl.classList.remove("hidden");
        return;
      }

      sessionStorage.setItem("mss_gh_token", token);
      statusEl.textContent = "Publishing js/portfolio-data.js & js/site-config.js...";
      statusEl.className = "text-xs font-mono pt-1 text-amber-300";
      statusEl.classList.remove("hidden");

      try {
        await publishFileToGitHub(repo, branch, token, "js/portfolio-data.js", generatePortfolioDataJs(), message);
        await publishFileToGitHub(repo, branch, token, "js/site-config.js", generateSiteConfigJs(), message);
        statusEl.textContent = "Published live to GitHub successfully!";
        statusEl.className = "text-xs font-mono pt-1 text-emerald-400";
        showToast("Published live to GitHub!");
      } catch (err) {
        statusEl.textContent = `Publish failed: ${err.message}`;
        statusEl.className = "text-xs font-mono pt-1 text-red-400";
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    bindEvents();
    initAuthGate();
  });
})();
