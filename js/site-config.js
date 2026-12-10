/* ==========================================================================
   MIDNIGHT SUN STUDIOS — SITE CONFIGURATION & LIVE OVERRIDE BRIDGE
   Applies published site settings (and optional local admin preview drafts).
   ========================================================================== */

(function () {
  const DEFAULT_SITE_CONFIG = {
    allWorkLimit: 10,
    sectionInitialLimit: 6,
    showreel: {
      mode: "coming_soon", // "coming_soon" | "youtube" | "video"
      heading: "Coming Soon",
      subtext: "(Edit is in the Process)",
      description: "Our 2026 Studio Showreel is currently in post-production. Meanwhile, explore our full catalog of films, sports, music videos, commercials, and campaigns.",
      videoUrl: ""
    },
    about: {
      headline: "A STADIUM HOLDING ITS BREATH. A PUNCHLINE THAT LANDS. A TRAILER THAT MAKES YOU LOOK UP.",
      closing: "BRING US THE IDEA YOU’VE BEEN SITTING ON. WE’D LIKE TO SEE IT ON A SCREEN.",
      stats: [
        { key: "experience", label: "Experience", target: 10, suffix: "y+" },
        { key: "team", label: "Creative Team", target: 10, suffix: "+" },
        { key: "avs", label: "AVs", target: 50, suffix: "+" },
        { key: "promos", label: "Promos", target: 186, suffix: "+" },
        { key: "shoots", label: "Shoots", target: 40, suffix: "+" },
        { key: "vfx", label: "VFX", target: 13, suffix: "+" }
      ]
    },
    contact: {
      email: "contact@midnightsunstudios.com",
      instagram: "https://instagram.com",
      behance: "https://behance.net",
      vimeo: "https://vimeo.com",
      linkedin: "https://linkedin.com"
    }
  };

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

    // Apply About Us fields if present in DOM
    const aboutHeadline = document.getElementById("aboutHeadline");
    if (aboutHeadline && cfg.about?.headline) {
      aboutHeadline.textContent = cfg.about.headline;
    }
    const aboutClosing = document.getElementById("aboutClosing");
    if (aboutClosing && cfg.about?.closing) {
      aboutClosing.textContent = cfg.about.closing;
    }
    if (Array.isArray(cfg.about?.stats)) {
      cfg.about.stats.forEach((stat) => {
        const card = document.querySelector(`[data-stat-key="${stat.key}"]`);
        if (!card) return;
        const labelEl = card.querySelector("[data-stat-label]");
        const numEl = card.querySelector(".counter-number");
        if (labelEl) labelEl.textContent = stat.label;
        if (numEl) {
          numEl.setAttribute("data-target", String(stat.target));
          numEl.setAttribute("data-suffix", stat.suffix || "");
          numEl.textContent = `${stat.target}${stat.suffix || ""}`;
        }
      });
    }

    // Apply Contact email & social links
    const emailLink = document.getElementById("contactEmailLink");
    if (emailLink && cfg.contact?.email) {
      emailLink.href = `mailto:${cfg.contact.email}`;
    }
    ["instagram", "behance", "vimeo", "linkedin"].forEach((network) => {
      const linkEl = document.querySelector(`[data-social="${network}"]`);
      if (linkEl && cfg.contact?.[network]) {
        linkEl.href = cfg.contact[network];
      }
    });

    // Apply Showreel mode
    const showreelBody = document.getElementById("showreelMediaContainer");
    if (showreelBody && cfg.showreel) {
      if (cfg.showreel.mode === "youtube" && cfg.showreel.videoUrl) {
        const ytMatch = cfg.showreel.videoUrl.match(/(?:youtu\.be\/|v=|embed\/)([A-Za-z0-9_-]{11})/);
        const ytId = ytMatch ? ytMatch[1] : cfg.showreel.videoUrl;
        showreelBody.innerHTML = `
          <div class="relative aspect-video rounded-xl overflow-hidden bg-black border border-white/10">
            <iframe
              id="showreelIframePlayer"
              class="w-full h-full"
              src="https://www.youtube.com/embed/${ytId}?rel=0&modestbranding=1"
              title="Midnight Sun Studios Showreel"
              frameborder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowfullscreen>
            </iframe>
          </div>
        `;
      } else if (cfg.showreel.mode === "video" && cfg.showreel.videoUrl) {
        showreelBody.innerHTML = `
          <div class="relative aspect-video rounded-xl overflow-hidden bg-black border border-white/10">
            <video id="showreelVideoPlayer" class="w-full h-full object-cover" controls playsinline>
              <source src="${cfg.showreel.videoUrl}" type="video/mp4">
              Your browser does not support HTML5 video.
            </video>
          </div>
        `;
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
