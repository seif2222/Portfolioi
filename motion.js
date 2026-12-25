/* ==========================================================================
   Motion & Interaction Layer
   --------------------------------------------------------------------------
   Adds cohesive, GPU-composited motion on top of the built React bundle
   without interfering with Framer Motion inline transforms:
     - Top scroll-progress rail (scaleX)
     - Lerped pointer parallax on hero halo & heading (via `translate`)
     - Subtle 3D perspective tilt + light sheen on .vf-term (pauses while typing)
     - Magnetic micro-pull on primary CTA buttons (via `translate`)
     - Scroll-depth + cursor drift on #about deco objects (independent of float)
     - Cursor-tracking teal spotlight on #services cards & .project-card
     - Subtle desktop ambient cursor aura
   Fully disabled under prefers-reduced-motion: reduce.
   ========================================================================== */
(function () {
  "use strict";

  var REDUCED =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FINE_POINTER =
    window.matchMedia && window.matchMedia("(pointer: fine)").matches;

  /* Always attach top scroll progress bar (subtle functional indicator) */
  function setupProgressBar() {
    if (document.querySelector(".pf-scroll-progress")) return;
    var bar = document.createElement("div");
    bar.className = "pf-scroll-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);

    var ticking = false;
    function update() {
      ticking = false;
      var max =
        document.documentElement.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.transform = "scaleX(" + p.toFixed(4) + ")";
    }
    window.addEventListener(
      "scroll",
      function () {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(update);
        }
      },
      { passive: true }
    );
    window.addEventListener("resize", update, { passive: true });
    update();
  }

  /* Card spotlight tracking (works even cleanly for subtle depth) */
  function setupSpotlights() {
    var selector =
      "#services .col-span-12 > div, .project-card, #hero .vf-term";
    function bind(el) {
      if (el.dataset.pfSpot === "1") return;
      el.dataset.pfSpot = "1";
      el.classList.add("pf-spotlight");
      el.addEventListener(
        "pointermove",
        function (ev) {
          if (ev.pointerType && ev.pointerType !== "mouse") return;
          var r = el.getBoundingClientRect();
          if (!r.width || !r.height) return;
          var x = ev.clientX - r.left;
          var y = ev.clientY - r.top;
          el.style.setProperty("--mx", x.toFixed(1) + "px");
          el.style.setProperty("--my", y.toFixed(1) + "px");
          el.style.setProperty("--spot-o", "1");
        },
        { passive: true }
      );
      el.addEventListener("pointerleave", function () {
        el.style.setProperty("--spot-o", "0");
      });
    }
    function scan() {
      document.querySelectorAll(selector).forEach(bind);
    }
    scan();
    var tries = 0;
    (function retry() {
      scan();
      if (++tries < 30) setTimeout(retry, 200);
    })();
  }

  /* Magnetic micro-pull for buttons */
  function setupMagneticButtons() {
    if (REDUCED || !FINE_POINTER) return;
    var selector =
      'a[style*="182, 0, 168"], a[style*="215,226,234,0.55"], #contact a[href^="mailto:"], .project-card a.group';
    function bind(el) {
      if (el.dataset.pfMag === "1") return;
      el.dataset.pfMag = "1";
      el.classList.add("pf-mag-btn");
      el.addEventListener(
        "pointermove",
        function (ev) {
          if (ev.pointerType !== "mouse") return;
          var r = el.getBoundingClientRect();
          var dx = (ev.clientX - (r.left + r.width / 2)) / (r.width / 2);
          var dy = (ev.clientY - (r.top + r.height / 2)) / (r.height / 2);
          el.style.translate =
            (dx * 5).toFixed(2) + "px " + (dy * 3.5).toFixed(2) + "px";
        },
        { passive: true }
      );
      el.addEventListener("pointerleave", function () {
        el.style.translate = "0px 0px";
      });
    }
    function scan() {
      document.querySelectorAll(selector).forEach(bind);
    }
    scan();
    var tries = 0;
    (function retry() {
      scan();
      if (++tries < 30) setTimeout(retry, 200);
    })();
  }

  /* Subtle 3D tilt on desktop hero terminal when not focused/expanded */
  function setupTerminalTilt() {
    if (REDUCED || !FINE_POINTER) return;
    var bound = false;
    function attach() {
      if (bound) return true;
      var term = document.querySelector("#hero .vf-term");
      if (!term) return false;
      bound = true;

      var targetX = 0,
        targetY = 0,
        curX = 0,
        curY = 0,
        raf = 0,
        hovering = false;

      function tick() {
        raf = 0;
        var active =
          hovering &&
          !term.classList.contains("is-focused") &&
          !term.classList.contains("is-expanded") &&
          window.innerWidth >= 1024;
        var goalX = active ? targetX : 0;
        var goalY = active ? targetY : 0;
        curX += (goalX - curX) * 0.14;
        curY += (goalY - curY) * 0.14;

        if (Math.abs(curX) < 0.01 && Math.abs(curY) < 0.01 && !active) {
          term.style.transform = "";
          return;
        }
        if (term.classList.contains("is-expanded")) {
          term.style.transform = "";
          return;
        }
        term.style.transform =
          "perspective(1100px) rotateX(" +
          curX.toFixed(2) +
          "deg) rotateY(" +
          curY.toFixed(2) +
          "deg)";
        raf = requestAnimationFrame(tick);
      }

      function wake() {
        if (!raf) raf = requestAnimationFrame(tick);
      }

      term.addEventListener(
        "pointermove",
        function (ev) {
          if (ev.pointerType !== "mouse") return;
          hovering = true;
          var r = term.getBoundingClientRect();
          if (!r.width || !r.height) return;
          var px = (ev.clientX - r.left) / r.width - 0.5;
          var py = (ev.clientY - r.top) / r.height - 0.5;
          targetY = px * 4.2;
          targetX = -py * 3.4;
          wake();
        },
        { passive: true }
      );
      term.addEventListener("pointerleave", function () {
        hovering = false;
        targetX = 0;
        targetY = 0;
        wake();
      });
      term.addEventListener("focusin", function () {
        targetX = 0;
        targetY = 0;
        wake();
      });
      return true;
    }

    var tries = 0;
    (function retry() {
      if (!attach() && ++tries < 40) setTimeout(retry, 150);
    })();
  }

  /* Continuous hero parallax (glow + heading) and subtle cursor aura */
  function setupPointerField() {
    if (REDUCED || !FINE_POINTER) return;

    var aura = document.createElement("div");
    aura.className = "pf-cursor-glow";
    aura.setAttribute("aria-hidden", "true");
    document.body.appendChild(aura);

    var mx = window.innerWidth * 0.5,
      my = window.innerHeight * 0.4,
      ax = mx,
      ay = my,
      nx = 0,
      ny = 0,
      pnx = 0,
      pny = 0,
      running = false;

    function frame() {
      ax += (mx - ax) * 0.1;
      ay += (my - ay) * 0.1;
      pnx += (nx - pnx) * 0.08;
      pny += (ny - pny) * 0.08;

      aura.style.transform =
        "translate3d(" + (ax - 210).toFixed(1) + "px, " + (ay - 210).toFixed(1) + "px, 0)";

      var hero = document.getElementById("hero");
      if (hero && window.scrollY < window.innerHeight * 1.1) {
        var halo = hero.querySelector(".z-\\[5\\]");
        if (halo) {
          halo.style.translate =
            (pnx * 26).toFixed(1) + "px " + (pny * 18).toFixed(1) + "px";
        }
        var heading = hero.querySelector(".hero-heading");
        if (heading && window.innerWidth >= 1024) {
          heading.style.translate =
            (-pnx * 10).toFixed(1) + "px " + (-pny * 6).toFixed(1) + "px";
        }
      }

      var dist =
        Math.abs(mx - ax) +
        Math.abs(my - ay) +
        Math.abs(nx - pnx) * 100 +
        Math.abs(ny - pny) * 100;
      if (dist > 0.35) {
        requestAnimationFrame(frame);
      } else {
        running = false;
      }
    }

    function wake() {
      if (!running) {
        running = true;
        requestAnimationFrame(frame);
      }
    }

    window.addEventListener(
      "pointermove",
      function (ev) {
        if (ev.pointerType !== "mouse") return;
        mx = ev.clientX;
        my = ev.clientY;
        nx = mx / window.innerWidth - 0.5;
        ny = my / window.innerHeight - 0.5;
        aura.style.opacity = "1";
        wake();
      },
      { passive: true }
    );
    document.addEventListener("pointerleave", function () {
      aura.style.opacity = "0";
    });
  }

  /* Scroll-linked depth parallax on #about deco objects using `translate`
     (leaves `transform` completely free for pf-float keyframe animation). */
  function setupAboutParallax() {
    if (REDUCED) return;
    var configs = [
      { sel: '#about img[src*="deco/moon"]', speed: -46, drift: 10 },
      { sel: '#about img[src*="deco/lego"]', speed: -68, drift: -14 },
      { sel: '#about img[src*="deco/object"]', speed: 42, drift: 8 },
      { sel: '#about img[src*="deco/group"]', speed: 58, drift: -10 },
    ];
    var ticking = false;
    var pointerX = 0,
      pointerY = 0;

    function paint() {
      ticking = false;
      var about = document.getElementById("about");
      if (!about) return;
      var r = about.getBoundingClientRect();
      var vh = window.innerHeight;
      if (r.bottom < -120 || r.top > vh + 120) return;
      var prog = (vh * 0.5 - (r.top + r.height * 0.5)) / (vh + r.height);
      prog = Math.max(-1, Math.min(1, prog));

      configs.forEach(function (cfg) {
        var el = document.querySelector(cfg.sel);
        if (!el) return;
        var y = prog * cfg.speed + pointerY * (cfg.speed * 0.16);
        var x = pointerX * cfg.drift;
        el.style.translate = x.toFixed(1) + "px " + y.toFixed(1) + "px";
      });
    }

    function queue() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(paint);
      }
    }

    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue, { passive: true });
    if (FINE_POINTER) {
      window.addEventListener(
        "pointermove",
        function (ev) {
          if (ev.pointerType !== "mouse") return;
          pointerX = (ev.clientX / window.innerWidth - 0.5) * 2;
          pointerY = (ev.clientY / window.innerHeight - 0.5) * 2;
          queue();
        },
        { passive: true }
      );
    }
    setTimeout(paint, 400);
  }

  /* Soft scroll-linked parallax inside #projects media columns */
  function setupProjectMediaParallax() {
    if (REDUCED) return;
    var ticking = false;
    function paint() {
      ticking = false;
      var vh = window.innerHeight;
      document.querySelectorAll(".project-card").forEach(function (card) {
        var r = card.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        var prog = (vh * 0.5 - (r.top + r.height * 0.5)) / vh;
        prog = Math.max(-0.8, Math.min(0.8, prog));
        var tall = card.querySelector(".project-media-tall img");
        if (tall) {
          tall.style.transform =
            "scale(1.06) translate3d(0, " + (prog * 14).toFixed(1) + "px, 0)";
        }
      });
    }
    function queue() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(paint);
      }
    }
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue, { passive: true });
    setTimeout(paint, 500);
  }

  function boot() {
    setupProgressBar();
    setupSpotlights();
    setupMagneticButtons();
    setupTerminalTilt();
    setupPointerField();
    setupAboutParallax();
    setupProjectMediaParallax();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
  window.addEventListener("load", function () {
    setupSpotlights();
    setupMagneticButtons();
  });
})();
