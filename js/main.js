/* ==========================================================================
   MIDNIGHT SUN STUDIOS — ALIENADDA SCROLL BLUR & SMOOTH SCROLL ENGINE
   Lenis Momentum Scrolling, GSAP ScrollTrigger Blur-on-Scroll, Custom Cursor
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  if (typeof window.applyAdminDraftIfPresent === "function") {
    window.applyAdminDraftIfPresent();
  }
  initLenisSmoothScroll();
  initCustomCursor();
  initHeroEntranceAnimation();
  initNavbar();
  renderPortfolio("all");
  initFilterButtons();
  initAlienaddaScrollBlurAnimations();
  initSpatialProcessNodes();
  initContactForm();
  initStatsObserver();
  initMobileMenu();
});

/* --------------------------------------------------------------------------
   1. LENIS SMOOTH MOMENTUM SCROLLING (ALIENADDA LERP INERTIA)
   -------------------------------------------------------------------------- */
let lenis = null;
function initLenisSmoothScroll() {
  if (typeof Lenis !== "undefined") {
    try {
      lenis = new Lenis({
        lerp: 0.08,
        duration: 1.4,
        smoothWheel: true,
        smoothTouch: false,
      });

      if (typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined") {
        gsap.registerPlugin(ScrollTrigger);
        lenis.on("scroll", ScrollTrigger.update);
        gsap.ticker.add((time) => {
          lenis.raf(time * 1000);
        });
        gsap.ticker.lagSmoothing(0);
      } else {
        function raf(time) {
          lenis.raf(time);
          requestAnimationFrame(raf);
        }
        requestAnimationFrame(raf);
      }
    } catch (err) {
      console.warn("Lenis init fallback:", err);
    }
  }
}

/* --------------------------------------------------------------------------
   1.5 HERO ENTRANCE FORMATION ANIMATION (ALIENADDA HERO.TSX)
   Midnight Sun Studios forms dynamically with animation out of blur on pure black
   -------------------------------------------------------------------------- */
function initHeroEntranceAnimation() {
  if (typeof gsap === "undefined") return;

  const heroLogo = document.getElementById("heroLogoImg");
  const heroGlow = document.querySelector(".hero-sun-glow") || document.querySelector(".ambient-gold-orb");
  const scrollIndicator = document.querySelector("#home .animate-bounce");

  const tl = gsap.timeline();

  // Midnight Sun forms dynamically with cinematic animation on pure black
  if (heroLogo) {
    tl.fromTo(
      heroLogo,
      { opacity: 0, scale: 0.82, y: 35, filter: "blur(24px)" },
      {
        opacity: 1,
        scale: 1,
        y: 0,
        filter: "blur(0px)",
        duration: 2.2,
        ease: "power4.out",
      }
    );
  }

  if (heroGlow) {
    tl.fromTo(
      heroGlow,
      { opacity: 0, scale: 0.5 },
      { opacity: 1, scale: 1, duration: 2.5, ease: "power2.out" },
      "-=1.8"
    );
  }

  if (scrollIndicator) {
    tl.fromTo(
      scrollIndicator,
      { opacity: 0, y: -20 },
      { opacity: 0.35, y: 0, duration: 1.2, ease: "power2.out" },
      "-=0.8"
    );
  }
}

/* --------------------------------------------------------------------------
   2. ALIENADDA SCROLL BLUR ANIMATIONS (GSAP SCROLLTRIGGER ENGINE)
   Bidirectional Blur Scrubbing: Incoming text de-blurs from bottom into sharp focus,
   and outgoing text blurs upward into the ether as the user scrolls past.
   -------------------------------------------------------------------------- */
function initAlienaddaScrollBlurAnimations() {
  if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {
    initScrollBlurFallback();
    return;
  }

  // 1. Hero Section Scroll Blur Out (Moves UP and blurs away as user scrolls down)
  const heroContent = document.querySelector(".hero-content-wrapper");
  if (heroContent) {
    gsap.to(heroContent, {
      scrollTrigger: {
        trigger: "#home",
        start: "top top",
        end: "bottom top",
        scrub: true,
      },
      opacity: 0,
      y: -75, // Drifts up into top blur
      scale: 0.92,
      filter: "blur(18px)",
      ease: "none",
    });
  }

  // 2. Intro Shoot Data Strip & Statement Scrubbed Bidirectional Blur
  const shootGallery = document.getElementById("introShootGallery");
  const shootScrub = document.getElementById("introScrollScrub");
  const shootTrack = document.getElementById("introShootTrack");
  if (shootTrack && !shootTrack.dataset.cloned) {
    const originals = Array.from(shootTrack.children);
    originals.forEach((node) => {
      const clone = node.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      const img = clone.querySelector("img");
      if (img) img.loading = "lazy";
      shootTrack.appendChild(clone);
    });
    shootTrack.dataset.cloned = "true";
    shootTrack.classList.add("is-looping");
  }
  if (shootGallery && shootScrub) {
    gsap.fromTo(shootGallery,
      { opacity: 0.15, y: 36, filter: "blur(10px)" },
      {
        opacity: 1,
        y: 0,
        filter: "blur(0px)",
        ease: "power1.out",
        scrollTrigger: {
          trigger: "#intro",
          start: "top 92%",
          end: "top 45%",
          scrub: 1,
        }
      }
    );
    gsap.fromTo(shootScrub,
      { x: 60 },
      {
        x: -220,
        ease: "none",
        scrollTrigger: {
          trigger: "#intro",
          start: "top bottom",
          end: "bottom top",
          scrub: 1.1,
        }
      }
    );
  }

  // Enters from bottom blur -> holds crystal clear -> exits to top blur
  const introText = document.getElementById("introStatementText");
  if (introText) {
    const introTl = gsap.timeline({
      scrollTrigger: {
        trigger: "#intro",
        start: "top bottom",
        end: "bottom top",
        scrub: 1,
      }
    });

    introTl.fromTo(introText,
      { opacity: 0, y: 70, filter: "blur(18px)" },
      { opacity: 1, y: 0, filter: "blur(0px)", ease: "power1.out", duration: 1 }
    )
    .to(introText, {
      opacity: 1, y: 0, filter: "blur(0px)", duration: 1.2
    })
    .to(introText, {
      opacity: 0, y: -70, filter: "blur(18px)", ease: "power1.in", duration: 1
    });
  }

  // 3. Section Main Points & Headers (.scroll-blur-target)
  // Bidirectional Scrub: De-blurs on entrance, remains tack-sharp in reading zone,
  // and blurs upward when scrolling past it.
  const blurTargets = document.querySelectorAll(".scroll-blur-target");
  blurTargets.forEach((target) => {
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: target,
        start: "top 95%",
        end: "bottom 5%",
        scrub: 1,
      }
    });

    tl.fromTo(target,
      { opacity: 0, y: 50, filter: "blur(16px)" },
      { opacity: 1, y: 0, filter: "blur(0px)", ease: "power1.out", duration: 1 }
    )
    .to(target, {
      opacity: 1, y: 0, filter: "blur(0px)", duration: 1.4
    })
    .to(target, {
      opacity: 0, y: -50, filter: "blur(16px)", ease: "power1.in", duration: 1
    });
  });

  // 4. About Section Portrait (Grayscale with Golden Rim)
  const portrait = document.getElementById("aboutPortrait");
  if (portrait) {
    gsap.fromTo(portrait,
      { opacity: 0.2, scale: 1.12, filter: "blur(20px)" },
      {
        opacity: 1,
        scale: 1,
        filter: "blur(0px)",
        scrollTrigger: {
          trigger: "#about",
          start: "top 75%",
          end: "center center",
          scrub: 1,
        }
      }
    );
  }

  // 5. Services Section Discipline Cards (Bidirectional Blur Scrub)
  const serviceCards = document.querySelectorAll("#services .glass-card");
  serviceCards.forEach((card) => {
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: card,
        start: "top 95%",
        end: "bottom 5%",
        scrub: 1,
      }
    });

    tl.fromTo(card,
      { opacity: 0.15, y: 45, filter: "blur(14px)" },
      { opacity: 1, y: 0, filter: "blur(0px)", ease: "power1.out", duration: 1 }
    )
    .to(card, {
      opacity: 1, y: 0, filter: "blur(0px)", duration: 1.5
    })
    .to(card, {
      opacity: 0.15, y: -45, filter: "blur(14px)", ease: "power1.in", duration: 1
    });
  });

  // 6. The Sculpting Process Spatial Nodes Blur (Alienadda Process.tsx)
  const processItems = gsap.utils.toArray(".process-item");
  processItems.forEach((item) => {
    gsap.fromTo(item,
      { opacity: 0.1, scale: 0.88, filter: "blur(14px)" },
      {
        opacity: 1,
        scale: 1,
        filter: "blur(0px)",
        scrollTrigger: {
          trigger: item,
          start: "top 90%",
          end: "top 60%",
          scrub: 1,
        }
      }
    );
  });

  // 7. Portfolio Cards Blur Scrub (Alienadda Projects.tsx)
  initPortfolioCardsBlur();

  // 8. Color Lab Container Blur Scrub
  const colorContainer = document.getElementById("colorComparisonContainer");
  if (colorContainer) {
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: colorContainer,
        start: "top 90%",
        end: "bottom 10%",
        scrub: 1,
      }
    });

    tl.fromTo(colorContainer,
      { opacity: 0.2, scale: 0.94, filter: "blur(18px)" },
      { opacity: 1, scale: 1, filter: "blur(0px)", ease: "power1.out", duration: 1 }
    )
    .to(colorContainer, {
      opacity: 1, scale: 1, filter: "blur(0px)", duration: 1.5
    })
    .to(colorContainer, {
      opacity: 0.2, scale: 0.94, filter: "blur(18px)", ease: "power1.in", duration: 1
    });
  }

  // 9. Contact Section Enter The World Blur Reveal (Alienadda Contact.tsx)
  const contactTargets = document.querySelectorAll("#contact .glass-card");
  contactTargets.forEach((target) => {
    gsap.fromTo(target,
      { opacity: 0.15, y: 40, filter: "blur(16px)" },
      {
        opacity: 1,
        y: 0,
        filter: "blur(0px)",
        scrollTrigger: {
          trigger: target,
          start: "top 85%",
          end: "top 50%",
          scrub: 1,
        }
      }
    );
  });
}

let portfolioCardTriggers = [];
function initPortfolioCardsBlur() {
  if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") return;
  portfolioCardTriggers.forEach(st => st.kill());
  portfolioCardTriggers = [];

  const cards = document.querySelectorAll("#portfolioGrid .project-card");
  cards.forEach((card) => {
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: card,
        start: "top 98%",
        end: "bottom 2%",
        scrub: 1,
      }
    });

    tl.fromTo(card,
      { opacity: 0.25, y: 35, filter: "blur(10px)", scale: 0.97 },
      { opacity: 1, y: 0, filter: "blur(0px)", scale: 1, ease: "power1.out", duration: 0.8 }
    )
    .to(card, {
      opacity: 1, y: 0, filter: "blur(0px)", scale: 1, duration: 1.8
    })
    .to(card, {
      opacity: 0.25, y: -35, filter: "blur(10px)", scale: 0.97, ease: "power1.in", duration: 0.8
    });

    if (tl.scrollTrigger) {
      portfolioCardTriggers.push(tl.scrollTrigger);
    }
  });
}

/* Fallback if GSAP is offline */
function initScrollBlurFallback() {
  const elements = document.querySelectorAll(".hero-content-wrapper, .intro-word, #aboutPortrait, #services .glass-card, #portfolioGrid .project-card, .process-item");
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.filter = "blur(0px)";
        entry.target.style.opacity = "1";
        entry.target.style.transform = "none";
      }
    });
  }, { threshold: 0.2 });

  elements.forEach(el => observer.observe(el));
}

/* --------------------------------------------------------------------------
   3. CUSTOM SMOOTH CURSOR (ALIENADDA MIX-BLEND-DIFFERENCE)
   -------------------------------------------------------------------------- */
function initCustomCursor() {
  const cursor = document.getElementById("customCursor");
  const dot = document.getElementById("customCursorDot");
  if (!cursor || !dot) return;

  if (!window.matchMedia("(pointer: fine)").matches) {
    cursor.style.display = "none";
    dot.style.display = "none";
    return;
  }

  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let cursorX = mouseX;
  let cursorY = mouseY;
  let dotX = mouseX;
  let dotY = mouseY;

  window.addEventListener("mousemove", (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  }, { passive: true });

  function renderCursor() {
    cursorX += (mouseX - cursorX) * 0.15;
    cursorY += (mouseY - cursorY) * 0.15;
    cursor.style.transform = `translate3d(${cursorX}px, ${cursorY}px, 0) translate(-50%, -50%)`;

    dotX += (mouseX - dotX) * 0.45;
    dotY += (mouseY - dotY) * 0.45;
    dot.style.transform = `translate3d(${dotX}px, ${dotY}px, 0) translate(-50%, -50%)`;

    requestAnimationFrame(renderCursor);
  }
  requestAnimationFrame(renderCursor);

  const hoverTargets = 'a, button, input, select, textarea, [role="button"], .project-card, .process-item, .filter-btn, .comparison-container';
  
  document.addEventListener("mouseover", (e) => {
    if (e.target.closest(hoverTargets)) {
      cursor.classList.add("cursor-hover");
    }
  });

  document.addEventListener("mouseout", (e) => {
    if (e.target.closest(hoverTargets)) {
      cursor.classList.remove("cursor-hover");
    }
  });
}

/* --------------------------------------------------------------------------
   4. NAVBAR SCROLL — VISIBILITY CONTROLLED BY SCROLL POSITION
   First frame has NO visible navbar/tabs. When scrolling down past the first frame,
   navbar slides in smoothly with backdrop blur.
   -------------------------------------------------------------------------- */
function initNavbar() {
  const navbar = document.getElementById("mainNavbar");
  if (!navbar) return;

  const updateNavbarVisibility = () => {
    const scrollPos = window.scrollY || document.documentElement.scrollTop;
    // Reveal only after scrolling past the first frame (~35% of viewport height)
    if (scrollPos > window.innerHeight * 0.35) {
      navbar.classList.add("navbar-visible");
      if (scrollPos > window.innerHeight * 0.7) {
        navbar.classList.add("navbar-scrolled");
      } else {
        navbar.classList.remove("navbar-scrolled");
      }
    } else {
      navbar.classList.remove("navbar-visible");
      navbar.classList.remove("navbar-scrolled");
    }
  };

  window.addEventListener("scroll", updateNavbarVisibility, { passive: true });
  if (typeof lenis !== "undefined" && lenis) {
    lenis.on("scroll", updateNavbarVisibility);
  }
  updateNavbarVisibility();
}

/* --------------------------------------------------------------------------
   5. SPATIAL FLOATING PROCESS NODES (ALIENADDA PROCESS.TSX)
   -------------------------------------------------------------------------- */
function initSpatialProcessNodes() {
  if (typeof gsap === "undefined") return;
  const items = gsap.utils.toArray(".process-item");
  if (!items.length) return;

  items.forEach((item, index) => {
    // Subtle ambient spatial drift (Alienadda Process.tsx style)
    gsap.to(item, {
      y: (index % 2 === 0 ? 1 : -1) * (6 + (index % 3) * 3),
      x: (index % 3 === 0 ? -1 : 1) * (4 + (index % 2) * 2),
      duration: 3.5 + (index % 3) * 0.8,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut",
      delay: index * 0.2,
    });
  });
}

/* --------------------------------------------------------------------------
   6. PORTFOLIO GRID & RENDERING
   -------------------------------------------------------------------------- */
let activeWorkCategory = "all";

function renderPortfolio(filterCategory = "all", expandAll = false) {
  const container = document.getElementById("portfolioGrid");
  const showMoreWrap = document.getElementById("portfolioShowMoreWrap");
  const showMoreBtn = document.getElementById("btnShowMoreWork");
  if (!container) return;

  const allWorkLimit = (window.siteConfig && Number(window.siteConfig.allWorkLimit)) || 10;
  const sectionInitialLimit = (window.siteConfig && Number(window.siteConfig.sectionInitialLimit)) || 6;

  activeWorkCategory = filterCategory;
  const projects = window.portfolioProjects || [];
  let filtered;
  let visibleProjects;

  if (filterCategory === "all") {
    const featured = projects.filter(p => p.featured === true);
    filtered = (featured.length ? featured : projects).slice(0, allWorkLimit);
    visibleProjects = filtered;
  } else {
    filtered = projects.filter(p => p.category.includes(filterCategory));
    visibleProjects = expandAll ? filtered : filtered.slice(0, sectionInitialLimit);
  }

  if (showMoreWrap && showMoreBtn) {
    const remaining = filtered.length - visibleProjects.length;
    if (filterCategory !== "all" && remaining > 0) {
      showMoreWrap.classList.remove("hidden");
      showMoreBtn.innerHTML = `<span>Show More Work (${remaining} more)</span>`;
    } else {
      showMoreWrap.classList.add("hidden");
    }
  }

  if (visibleProjects.length === 0) {
    container.innerHTML = `
      <div class="col-span-full py-16 text-center text-white/40 tracking-widest text-xs uppercase font-mono">
        <p>No projects match this category at present.</p>
        <button onclick="renderPortfolio('all')" class="mt-4 btn-secondary text-[10px]">View All</button>
      </div>
    `;
    return;
  }

  const cardsHtml = visibleProjects.map(project => {
    const platformLabel = project.platform || (project.youtubeId ? "YouTube" : project.facebookUrl ? "Facebook" : project.instagramUrl ? "Instagram" : "Video");
    const typeLabel = project.typeLabel || (project.category?.[0] || "Production");
    const creditLabel = project.credit || "Midnight Sun Studios";
    const isStillsProject = !project.youtubeId && !project.youtubePlaylistId && !project.facebookUrl && !project.instagramCode && !project.videoSample && Array.isArray(project.gallery) && project.gallery.length > 0;

    const primaryImg = project.youtubeId
      ? `https://img.youtube.com/vi/${project.youtubeId}/maxresdefault.jpg`
      : (project.coverImage ? encodeURI(project.coverImage) : "");
    const fallbackImg = project.youtubeId
      ? `https://img.youtube.com/vi/${project.youtubeId}/hqdefault.jpg`
      : "";

    const mediaVisual = primaryImg
      ? `<img 
          src="${primaryImg}" 
          alt="${project.title} - Midnight Sun Studios" 
          loading="lazy"
          onload="if(this.naturalWidth && this.naturalWidth <= 120 && '${fallbackImg}' && this.dataset.triedFallback !== '1'){ this.dataset.triedFallback='1'; this.src='${fallbackImg}'; }"
          onerror="if('${fallbackImg}' && this.dataset.triedFallback !== '1'){ this.dataset.triedFallback='1'; this.src='${fallbackImg}'; } else { this.onerror=null; this.parentElement.style.background='${project.fallbackCover}'; this.style.display='none'; }" 
        />`
      : `<div class="w-full h-full flex items-center justify-center relative" style="background: ${project.fallbackCover};">
          <div class="w-28 h-28 rounded-full border border-white/10 bg-white/[0.02] pointer-events-none"></div>
        </div>`;

    const centerBadge = isStillsProject
      ? `<div class="w-12 h-12 rounded-full bg-black/55 backdrop-blur-[2px] border border-white/55 text-white flex items-center justify-center group-hover:bg-[#e6a73c] group-hover:text-black group-hover:border-[#e6a73c] group-hover:scale-110 transition-all duration-300 shadow-lg">
           <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="12" cy="12" r="3"/></svg>
         </div>`
      : `<div class="w-12 h-12 rounded-full bg-black/50 backdrop-blur-[2px] border border-white/55 text-white flex items-center justify-center group-hover:bg-[#e6a73c] group-hover:text-black group-hover:border-[#e6a73c] group-hover:scale-110 transition-all duration-300 shadow-lg">
           <svg class="w-4 h-4 fill-current ml-0.5" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
         </div>`;

    return `
      <article class="project-card group" onclick="openProjectModal('${project.id}')" tabindex="0" role="button" aria-label="View ${project.title} details">
        <div class="img-container">
          ${mediaVisual}
          <div class="absolute inset-0 flex items-center justify-center pointer-events-none">
            ${centerBadge}
          </div>
        </div>

        <!-- Clean Editorial Card Footer -->
        <div class="px-5 py-4 bg-[#141311] flex-1 flex flex-col justify-between gap-2 border-t border-white/5">
          <div class="space-y-1.5">
            <div class="text-[10px] font-medium uppercase tracking-[0.16em] text-[#d4a253]">
              ${typeLabel}
            </div>
            <h3 class="project-card-title group-hover:text-[#e6a73c] transition-colors line-clamp-2">
              ${project.title}
            </h3>
          </div>
          <div class="text-xs text-white/45 font-normal pt-0.5">
            ${creditLabel} &middot; ${platformLabel}
          </div>
        </div>
      </article>
    `;
  }).join("");

  let shootContactSheetHtml = "";
  if (filterCategory === "shoots") {
    const stillCards = [];
    filtered.forEach(proj => {
      (proj.gallery || []).forEach((imgPath, idx) => {
        const frameTitle = idx === 0
          ? "MindFuck — Official Poster"
          : `MindFuck — On-Set Still ${String(idx).padStart(2, "0")}`;
        stillCards.push(`
          <article class="project-card group" onclick="openProjectModal('${proj.id}', ${idx})" tabindex="0" role="button" aria-label="View ${frameTitle}">
            <div class="img-container">
              <img src="${encodeURI(imgPath)}" alt="${frameTitle}" loading="lazy" />
            </div>
            <div class="px-5 py-3.5 bg-[#141311] flex-1 flex flex-col justify-between gap-1 border-t border-white/5">
              <div class="text-[10px] font-medium uppercase tracking-[0.16em] text-[#d4a253]">
                SHOOT DATA &middot; FRAME ${String(idx + 1).padStart(2, "0")}
              </div>
              <h3 class="project-card-title text-sm group-hover:text-[#e6a73c] transition-colors">
                ${frameTitle}
              </h3>
            </div>
          </article>
        `);
      });
    });
    shootContactSheetHtml = stillCards.join("");
  }

  container.innerHTML = filterCategory === "shoots" && shootContactSheetHtml ? shootContactSheetHtml : cardsHtml;

  // Re-initialize blur scrub for newly injected cards
  setTimeout(() => {
    initPortfolioCardsBlur();
    if (typeof ScrollTrigger !== "undefined") {
      ScrollTrigger.refresh();
    }
  }, 100);
}

/* --------------------------------------------------------------------------
   7. CATEGORY FILTER BUTTONS
   -------------------------------------------------------------------------- */
function initFilterButtons() {
  const buttons = document.querySelectorAll("#works [data-filter]");
  buttons.forEach(btn => {
    btn.addEventListener("click", () => {
      buttons.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      const category = btn.dataset.filter || "all";
      renderPortfolio(category, false);
    });
  });

  const showMoreBtn = document.getElementById("btnShowMoreWork");
  if (showMoreBtn) {
    showMoreBtn.addEventListener("click", () => {
      renderPortfolio(activeWorkCategory, true);
    });
  }
}

/* --------------------------------------------------------------------------
   8. CONTACT FORM
   -------------------------------------------------------------------------- */
function initContactForm() {
  const form = document.getElementById("inquiryForm");
  const toast = document.getElementById("feedbackToast");
  const toastMessage = document.getElementById("toastMessage");

  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const name = document.getElementById("senderName")?.value || "";
    const email = document.getElementById("senderEmail")?.value || "";

    if (!name.trim() || !email.trim()) {
      showToast("Please provide your name and email.", true);
      return;
    }

    const submitBtn = form.querySelector("button[type='submit']");
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerText = "TRANSMITTING TO STUDIO...";
    }

    setTimeout(() => {
      form.reset();
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = `
          <span>Send Production Inquiry</span>
          <svg class="w-3.5 h-3.5 ml-2 inline-block" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <line x1="5" y1="12" x2="19" y2="12"></line>
            <polyline points="12 5 19 12 12 19"></polyline>
          </svg>
        `;
      }
      showToast(`Vision brief received from ${name}. We will connect shortly.`, false);
    }, 1000);
  });

  function showToast(text, isError = false) {
    if (!toast || !toastMessage) return;
    toastMessage.textContent = text;
    toast.style.borderColor = isError ? "rgba(239, 68, 68, 0.6)" : "var(--accent-gold)";
    toast.classList.add("show");

    setTimeout(() => {
      toast.classList.remove("show");
    }, 4500);
  }
}

/* --------------------------------------------------------------------------
   9. STATS OBSERVER
   -------------------------------------------------------------------------- */
function initStatsObserver() {
  const statNumbers = document.querySelectorAll(".counter-number");
  if (!statNumbers.length) return;

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const targetVal = parseInt(el.getAttribute("data-target") || "0", 10);
        animateCounter(el, targetVal);
        obs.unobserve(el);
      }
    });
  }, { threshold: 0.5 });

  statNumbers.forEach(stat => observer.observe(stat));

  function animateCounter(element, target) {
    let current = 0;
    const duration = 1800;
    const stepTime = 25;
    const totalSteps = duration / stepTime;
    const increment = target / totalSteps;

    const timer = setInterval(() => {
      current += increment;
      if (current >= target) {
        element.textContent = target + (element.dataset.suffix || "");
        clearInterval(timer);
      } else {
        element.textContent = Math.floor(current) + (element.dataset.suffix || "");
      }
    }, stepTime);
  }
}

/* --------------------------------------------------------------------------
   10. MOBILE MENU
   -------------------------------------------------------------------------- */
function initMobileMenu() {
  const menuBtn = document.getElementById("mobileMenuBtn");
  const closeBtn = document.getElementById("mobileMenuClose");
  const drawer = document.getElementById("mobileDrawer");
  const backdrop = document.getElementById("drawerBackdrop");
  const links = document.querySelectorAll(".mobile-nav-link");

  if (!menuBtn || !drawer || !backdrop) return;

  const openDrawer = () => {
    drawer.classList.add("open");
    backdrop.classList.add("active");
    document.body.style.overflow = "hidden";
  };

  const closeDrawer = () => {
    drawer.classList.remove("open");
    backdrop.classList.remove("active");
    document.body.style.overflow = "";
  };

  menuBtn.addEventListener("click", openDrawer);
  if (closeBtn) closeBtn.addEventListener("click", closeDrawer);
  backdrop.addEventListener("click", closeDrawer);

  links.forEach(link => {
    link.addEventListener("click", closeDrawer);
  });
}
