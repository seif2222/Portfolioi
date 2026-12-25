/* ==========================================================================
   Interactive Hero Terminal — VulnForge Shell
   --------------------------------------------------------------------------
   Enhances the static .vf-panel-block rendered by the React bundle without
   modifying the bundle itself. Preserves the original look, height, and
   palette while turning the terminal into a real, responsive command shell.
   ========================================================================== */
(function () {
  "use strict";

  var REDUCED =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      }[c];
    });
  }

  function pad(str, len) {
    str = String(str);
    while (str.length < len) str += " ";
    return str;
  }

  /* ---- Data grounded in the portfolio bundle ---------------------------- */
  var PROFILE = {
    name: "Saif Abozaid",
    role: "AI Engineer & Cybersecurity Student",
    school: "Delta University",
    email: "Professor777766@gmail.com",
    github: "https://github.com/seif2222",
    linkedin: "https://www.linkedin.com/in/saif-mohammed-205197425",
    cv: "./Saif-Abozaid-CV.pdf",
  };

  var SERVICES = [
    ["01", "LLM Fine-tuning", "QLoRA on Qwen2.5-Coder & StarCoder2 for security datasets"],
    ["02", "Vulnerability Detection", "OSV.dev known CVEs + fine-tuned code model analysis"],
    ["03", "AI Agents & Tooling", "Multi-agent pipelines with human-in-the-loop control"],
    ["04", "Full-stack Builds", "React, TypeScript & Python CLIs, dashboards and apps"],
    ["05", "Technical Content", "Egyptian-Arabic AI explainers published daily on YouTube"],
  ];

  var PROJECTS = [
    {
      key: "vulnforge",
      num: "01",
      name: "VulnForge",
      cat: "Research",
      desc: "OSV.dev dependency scanning + QLoRA fine-tune of Qwen2.5-Coder-1.5B for C/C++ vulnerability detection (0.7995 ROC-AUC, 970 tests).",
      url: "https://github.com/seif2222/VulnForge",
    },
    {
      key: "depscan",
      num: "02",
      name: "DepScan",
      cat: "Open source",
      desc: "Deterministic dependency scanner for npm and Python manifests with OSV.dev matching and CVSS scoring (~327 tests).",
      url: "https://github.com/seif2222/DepScan",
    },
  ];

  var FILES = {
    "README.md": [
      "# Saif Abozaid — Portfolio",
      "",
      "Applied LLM systems & cybersecurity tooling.",
      "Fine-tuning code models, wiring them into real products,",
      "and evaluating them honestly on project-disjoint splits.",
      "",
      "Quick links: projects | services | contact | open cv",
    ],
    "services/api/package-lock.json": [
      "{",
      '  "name": "services-api",',
      '  "lockfileVersion": 3,',
      '  "packages": 412,',
      '  "dependencies": {',
      '    "log4j-core": "2.14.1",   // CVE-2021-44228 (critical)',
      '    "lodash":     "4.17.11",  // CVE-2020-8203  (high)',
      '    "axios":      "0.21.1"    // CVE-2021-3749  (medium)',
      "  }",
      "}",
    ],
    "reports/scan-2026-12-25.json": [
      "{",
      '  "scanner": "vulnforge",',
      '  "target": "./services/api",',
      '  "packages": 412,',
      '  "summary": { "critical": 1, "high": 1, "medium": 1 },',
      '  "policy": "fail-on critical",',
      '  "result": "FAILED"',
      "}",
    ],
  };

  var COMMANDS = [
    "help",
    "scan",
    "vulnforge",
    "fix",
    "whoami",
    "about",
    "projects",
    "services",
    "contact",
    "ls",
    "cat",
    "open",
    "goto",
    "history",
    "date",
    "uname",
    "echo",
    "reset",
    "clear",
    "expand",
  ];

  var OPEN_TARGETS = {
    about: { type: "scroll", sel: "#about", label: "About section" },
    services: { type: "scroll", sel: "#services", label: "Services section" },
    projects: { type: "scroll", sel: "#projects", label: "Projects section" },
    contact: { type: "scroll", sel: "#contact", label: "Contact section" },
    top: { type: "scroll", sel: "#hero", label: "Hero section" },
    home: { type: "scroll", sel: "#hero", label: "Hero section" },
    github: { type: "url", url: PROFILE.github, label: "GitHub" },
    linkedin: { type: "url", url: PROFILE.linkedin, label: "LinkedIn" },
    cv: { type: "url", url: PROFILE.cv, label: "Saif-Abozaid-CV.pdf" },
    resume: { type: "url", url: PROFILE.cv, label: "Saif-Abozaid-CV.pdf" },
    vulnforge: {
      type: "url",
      url: PROJECTS[0].url,
      label: "VulnForge repository",
    },
    depscan: {
      type: "url",
      url: PROJECTS[1].url,
      label: "DepScan repository",
    },
  };

  var QUICK_CMDS = [
    { label: "help", cmd: "help" },
    { label: "scan", cmd: "vulnforge scan ./services/api --deps" },
    { label: "fix", cmd: "vulnforge fix" },
    { label: "projects", cmd: "projects" },
    { label: "whoami", cmd: "whoami" },
    { label: "clear", cmd: "clear" },
  ];

  function init() {
    var block = document.querySelector("#hero .vf-panel-block");
    if (!block) return false;
    var term = block.querySelector(".vf-term");
    if (!term || term.dataset.vfReady === "1") return !!term;
    term.dataset.vfReady = "1";

    var caption = block.querySelector(".vf-caption");
    var bar = term.querySelector(".vf-term-bar");
    var titleEl = term.querySelector(".vf-term-title");
    var flagEl = term.querySelector(".vf-term-flag");
    var body = term.querySelector(".vf-term-body");
    var dots = [].slice.call(term.querySelectorAll(".vf-dot"));

    /* State */
    var state = {
      patched: false,
      busy: false,
      cancelFn: null,
      history: ["vulnforge scan ./services/api --deps --fail-on critical"],
      histIdx: -1,
      draft: "",
      expanded: false,
      bootTimers: [],
    };

    /* Update semantics for interactive terminal */
    term.setAttribute("role", "region");
    term.setAttribute(
      "aria-label",
      "Interactive VulnForge terminal. Click inside and type help for commands."
    );
    block.classList.add("vf-interactive");

    /* Replace static .vf-desk/.vf-mob with unified interactive DOM */
    body.innerHTML = "";
    var output = document.createElement("div");
    output.className = "vf-output";
    output.setAttribute("aria-live", "polite");

    var promptRow = document.createElement("form");
    promptRow.className = "vf-row vf-prompt vf-input-row";
    promptRow.setAttribute("autocomplete", "off");
    promptRow.innerHTML =
      '<span class="vf-prompt-sigil">$&nbsp;</span>' +
      '<input class="vf-input" type="text" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="Terminal command input" placeholder="type help" />';
    var input = promptRow.querySelector(".vf-input");

    body.appendChild(output);
    body.appendChild(promptRow);

    /* Quick-command hint bar inside terminal footer */
    var hints = document.createElement("div");
    hints.className = "vf-term-hints";
    hints.setAttribute("aria-label", "Quick commands");
    QUICK_CMDS.forEach(function (q) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "vf-chip";
      btn.textContent = q.label;
      btn.title = "Run: " + q.cmd;
      btn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        runCommand(q.cmd);
      });
      hints.appendChild(btn);
    });
    var expandBtn = document.createElement("button");
    expandBtn.type = "button";
    expandBtn.className = "vf-chip vf-chip-expand";
    expandBtn.textContent = "expand";
    expandBtn.title = "Expand / collapse terminal (Esc to close)";
    expandBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      toggleExpand();
    });
    hints.appendChild(expandBtn);
    term.appendChild(hints);

    /* Backdrop for expanded modal view */
    var backdrop = document.createElement("div");
    backdrop.className = "vf-backdrop";
    backdrop.addEventListener("click", function () {
      if (state.expanded) toggleExpand(false);
    });
    document.body.appendChild(backdrop);

    /* Placeholder element so layout never shifts when terminal expands */
    var placeholder = document.createElement("div");
    placeholder.className = "vf-term-placeholder";
    placeholder.style.display = "none";
    term.parentNode.insertBefore(placeholder, term.nextSibling);

    /* Wire up window control dots */
    var dotMeta = [
      { cls: "vf-dot-clear", title: "Clear terminal", fn: function () { runCommand("clear"); } },
      { cls: "vf-dot-scan", title: "Re-run scan", fn: function () { runCommand("vulnforge scan ./services/api --deps"); } },
      { cls: "vf-dot-expand", title: "Toggle fullscreen terminal", fn: function () { toggleExpand(); } },
    ];
    dots.forEach(function (dot, i) {
      if (!dotMeta[i]) return;
      dot.classList.add(dotMeta[i].cls);
      dot.setAttribute("title", dotMeta[i].title);
      dot.setAttribute("role", "button");
      dot.setAttribute("tabindex", "0");
      dot.addEventListener("click", function (ev) {
        ev.stopPropagation();
        dotMeta[i].fn();
      });
      dot.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          dotMeta[i].fn();
        }
      });
    });

    /* Subtle clickable expand button on bar for mobile */
    if (bar && flagEl) {
      flagEl.style.cursor = "pointer";
      flagEl.title = "Run quick scan";
      flagEl.addEventListener("click", function (ev) {
        ev.stopPropagation();
        runCommand(state.patched ? "vulnforge scan ./services/api --deps" : "vulnforge fix");
      });
    }

    /* ---- Helpers -------------------------------------------------------- */
    function updateStatus(mode) {
      if (!flagEl || !caption) return;
      flagEl.classList.remove("is-ok", "is-scan", "is-crit");
      if (mode === "scanning") {
        flagEl.textContent = "\u25CF scanning...";
        flagEl.classList.add("is-scan");
        caption.textContent = "scanning ./services/api \u00B7 OSV.dev + QLoRA";
      } else if (mode === "fixing") {
        flagEl.textContent = "\u25CF patching...";
        flagEl.classList.add("is-scan");
        caption.textContent = "applying remediation plan \u00B7 3 packages";
      } else if (mode === "clean") {
        flagEl.textContent = "\u25CF 0 advisories";
        flagEl.classList.add("is-ok");
        caption.textContent = "412 packages \u00B7 0 advisories \u00B7 patched";
      } else {
        flagEl.textContent = "\u25CF 3 advisories";
        flagEl.classList.add("is-crit");
        caption.textContent = "412 packages \u00B7 3 advisories \u00B7 1 critical";
      }
    }

    function scrollBottom() {
      body.scrollTop = body.scrollHeight;
    }

    function focusInput() {
      if (window.getSelection && String(window.getSelection()).length > 0) return;
      try {
        input.focus({ preventScroll: true });
      } catch (e) {
        input.focus();
      }
    }

    function cancelPending() {
      state.bootTimers.forEach(clearTimeout);
      state.bootTimers = [];
      if (state.cancelFn) {
        state.cancelFn();
        state.cancelFn = null;
      }
      state.busy = false;
    }

    function makeLine(html, cls, groupGap) {
      var div = document.createElement("div");
      div.className = "vf-row" + (cls ? " " + cls : "") + (groupGap ? " vf-gap" : "");
      div.innerHTML = html;
      return div;
    }

    function appendLine(html, cls, groupGap, animate) {
      var el = makeLine(html, cls, groupGap);
      if (animate && !REDUCED) {
        el.classList.add("vf-line-enter");
      }
      output.appendChild(el);
      scrollBottom();
      return el;
    }

    function appendGroup(lines, staggerMs, done) {
      if (REDUCED || !staggerMs) {
        lines.forEach(function (l) {
          appendLine(l.html, l.cls, l.gap, false);
        });
        if (done) done();
        return;
      }
      var i = 0;
      var cancelled = false;
      state.busy = true;
      state.cancelFn = function () {
        cancelled = true;
      };
      function step() {
        if (cancelled) return;
        if (i >= lines.length) {
          state.busy = false;
          state.cancelFn = null;
          if (done) done();
          return;
        }
        var l = lines[i++];
        appendLine(l.html, l.cls, l.gap, true);
        var delay = typeof l.delay === "number" ? l.delay : staggerMs;
        var tid = setTimeout(step, delay);
        state.bootTimers.push(tid);
      }
      step();
    }

    function renderInitialBoot(animate) {
      output.innerHTML = "";
      updateStatus(state.patched ? "clean" : "alert");
      if (titleEl) titleEl.textContent = "vulnforge \u2014 dependency scan";
      var isCompact = window.innerWidth < 1024 && !state.expanded;

      var lines = isCompact
        ? [
            { html: "$ vulnforge scan ./api --deps", cls: "vf-cmd" },
            { html: "412 packages &middot; 3 advisories matched" },
            { html: "CRITICAL  log4j-core 2.14.1", cls: "vf-crit" },
            { html: "HIGH      lodash 4.17.11", cls: "vf-high" },
            { html: "MEDIUM    axios 0.21.1", cls: "vf-med" },
            { html: "type &lsquo;help&rsquo; or tap expand", cls: "vf-dim" },
          ]
        : [
            { html: "$ vulnforge scan ./services/api --deps --fail-on critical", cls: "vf-cmd" },
            { html: "scope      production + dev          lockfile  package-lock.json" },
            { html: "packages   412                       matched    3 advisories" },
            { html: "CRITICAL  log4j-core 2.14.1    CVE-2021-44228   remote code execution", cls: "vf-crit", gap: true },
            { html: "HIGH      lodash 4.17.11       CVE-2020-8203    prototype pollution", cls: "vf-high" },
            { html: "MEDIUM    axios 0.21.1         CVE-2021-3749    ReDoS", cls: "vf-med" },
            { html: "fix plan", cls: "vf-strong", gap: true },
            { html: "  log4j-core   2.14.1  &rarr;  2.17.1      1 critical" },
            { html: "  lodash       4.17.11 &rarr;  4.17.21     1 high" },
            { html: "  axios        0.21.1  &rarr;  1.6.0       1 medium" },
            { html: "policy     fail-on critical           result   FAILED", cls: "vf-strong", gap: true },
            { html: "report     ./reports/scan-2026-12-25.json" },
            { html: "3 findings in 3 packages &middot; 1 critical &middot; exit 1", cls: "vf-dim" },
          ];

      output.classList.toggle("vf-is-boot", !isCompact);
      if (animate && !REDUCED) {
        appendGroup(lines, isCompact ? 35 : 42, function () {
          body.classList.add("vf-boot-done");
        });
      } else {
        appendGroup(lines, 0, function () {
          body.classList.add("vf-boot-done");
        });
      }
    }

    function toggleExpand(force) {
      var next = typeof force === "boolean" ? force : !state.expanded;
      if (next === state.expanded) return;
      state.expanded = next;

      if (next) {
        placeholder.style.height = term.getBoundingClientRect().height + "px";
        placeholder.style.display = "block";
        document.body.appendChild(term);
        term.classList.add("is-expanded");
        backdrop.classList.add("is-open");
        document.body.classList.add("vf-term-open");
        expandBtn.textContent = "close";
        /* Re-render full content if previously compact */
        if (!output.classList.contains("vf-is-boot") && output.children.length <= 7) {
          renderInitialBoot(false);
        }
        setTimeout(function () {
          focusInput();
          scrollBottom();
        }, 120);
      } else {
        term.classList.remove("is-expanded");
        backdrop.classList.remove("is-open");
        document.body.classList.remove("vf-term-open");
        expandBtn.textContent = "expand";
        placeholder.parentNode.insertBefore(term, placeholder);
        placeholder.style.display = "none";
        term.style.transform = "";
        scrollBottom();
        requestAnimationFrame(scrollBottom);
      }
    }

    /* ---- Simulated scan & fix routines ---------------------------------- */
    function runScan(target, rawMode) {
      var t = target || "./services/api";
      if (rawMode) state.patched = false;
      updateStatus("scanning");
      if (titleEl) titleEl.textContent = "vulnforge \u2014 scanning " + t;

      var barEl = appendLine(
        '<span class="vf-accent-txt">[\u2591\u2591\u2591\u2591\u2591\u2591\u2591\u2591\u2591\u2591\u2591\u2591]</span>   0%  resolving lockfile...',
        "vf-dim",
        false,
        true
      );
      var stages = [
        { p: 28, f: 3, msg: "parsing 412 dependencies..." },
        { p: 61, f: 7, msg: "querying OSV.dev advisory index..." },
        { p: 89, f: 11, msg: "running Qwen2.5-Coder-1.5B pass..." },
        { p: 100, f: 12, msg: "scan complete" },
      ];

      if (REDUCED) {
        barEl.innerHTML =
          '<span class="vf-ok">[\u2588\u2588\u2588\u2588\u2588\u2588\u2588\u2588\u2588\u2588\u2588\u2588]</span> 100%  scan complete';
        finishScan(t);
        return;
      }

      var idx = 0;
      var cancelled = false;
      state.busy = true;
      state.cancelFn = function () {
        cancelled = true;
      };
      function tick() {
        if (cancelled) return;
        if (idx >= stages.length) {
          state.busy = false;
          state.cancelFn = null;
          finishScan(t);
          return;
        }
        var st = stages[idx++];
        var filled = "\u2588".repeat(st.f);
        var empty = "\u2591".repeat(12 - st.f);
        barEl.innerHTML =
          '<span class="' +
          (st.p === 100 ? "vf-ok" : "vf-accent-txt") +
          '">[' +
          filled +
          empty +
          "]</span> " +
          pad(st.p + "%", 4) +
          "  " +
          esc(st.msg);
        scrollBottom();
        var tid = setTimeout(tick, 180);
        state.bootTimers.push(tid);
      }
      var tid0 = setTimeout(tick, 130);
      state.bootTimers.push(tid0);
    }

    function finishScan(target) {
      if (titleEl) titleEl.textContent = "vulnforge \u2014 dependency scan";
      if (state.patched) {
        updateStatus("clean");
        appendGroup(
          [
            { html: "target     " + esc(target) + "  (412 packages)", cls: "vf-dim" },
            { html: "PASS       0 critical &middot; 0 high &middot; 0 medium &middot; exit 0", cls: "vf-ok" },
            { html: "all known advisories patched. run &lsquo;reset&rsquo; to restore demo scan.", cls: "vf-dim" },
          ],
          45
        );
      } else {
        updateStatus("alert");
        appendGroup(
          [
            { html: "CRITICAL  log4j-core 2.14.1    CVE-2021-44228   RCE", cls: "vf-crit" },
            { html: "HIGH      lodash 4.17.11       CVE-2020-8203    prototype pollution", cls: "vf-high" },
            { html: "MEDIUM    axios 0.21.1         CVE-2021-3749    ReDoS", cls: "vf-med" },
            { html: "3 findings &middot; run &lsquo;fix&rsquo; to apply remediation plan", cls: "vf-dim" },
          ],
          55
        );
      }
    }

    function runFix() {
      if (state.patched) {
        appendLine("nothing to patch \u2014 workspace is already clean (exit 0)", "vf-ok", false, true);
        return;
      }
      updateStatus("fixing");
      if (titleEl) titleEl.textContent = "vulnforge \u2014 applying fixes";
      appendGroup(
        [
          { html: "upgrading log4j-core  2.14.1  &rarr;  2.17.1  <span class=\"vf-ok\">[done]</span>", cls: "vf-cmd", delay: 200 },
          { html: "upgrading lodash      4.17.11 &rarr;  4.17.21 <span class=\"vf-ok\">[done]</span>", cls: "vf-cmd", delay: 200 },
          { html: "upgrading axios       0.21.1  &rarr;  1.6.0   <span class=\"vf-ok\">[done]</span>", cls: "vf-cmd", delay: 200 },
          { html: "re-verifying lockfile against OSV.dev...", cls: "vf-dim", delay: 220 },
        ],
        180,
        function () {
          state.patched = true;
          updateStatus("clean");
          if (titleEl) titleEl.textContent = "vulnforge \u2014 clean build";
          appendLine(
            "PASSED  0 advisories remaining \u00B7 exit 0 (patched in 0.8s)",
            "vf-ok",
            false,
            true
          );
        }
      );
    }

    /* ---- Command Dispatcher --------------------------------------------- */
    function runCommand(raw) {
      var trimmed = String(raw || "").trim();
      cancelPending();
      output.classList.remove("vf-is-boot");
      body.classList.add("vf-boot-done");

      if (!trimmed) return;

      /* Track history */
      if (state.history[state.history.length - 1] !== trimmed) {
        state.history.push(trimmed);
        if (state.history.length > 50) state.history.shift();
      }
      state.histIdx = -1;
      state.draft = "";
      input.value = "";

      if (trimmed.toLowerCase() === "clear" || trimmed.toLowerCase() === "cls") {
        output.innerHTML = "";
        appendLine("screen cleared \u2014 type &lsquo;help&rsquo; for commands", "vf-dim", false, true);
        focusInput();
        return;
      }

      /* Echo prompt */
      appendLine('<span class="vf-prompt-sigil">$ </span>' + esc(trimmed), "vf-cmd vf-gap-sm", false, false);

      var parts = trimmed.split(/\s+/);
      var cmd = parts[0].toLowerCase();
      var args = parts.slice(1);
      var rest = args.join(" ");

      switch (cmd) {
        case "help":
        case "?":
          appendGroup(
            [
              { html: "available commands:", cls: "vf-strong" },
              { html: "  <span class=\"vf-accent-txt\">scan</span> [path]     run animated vulnforge scan" },
              { html: "  <span class=\"vf-accent-txt\">fix</span>             apply remediation plan &amp; re-verify" },
              { html: "  <span class=\"vf-accent-txt\">whoami</span>          profile &amp; role summary" },
              { html: "  <span class=\"vf-accent-txt\">about</span>           engineering focus &amp; university" },
              { html: "  <span class=\"vf-accent-txt\">projects</span>        featured builds (VulnForge, DepScan)" },
              { html: "  <span class=\"vf-accent-txt\">services</span>        list 5 core engineering services" },
              { html: "  <span class=\"vf-accent-txt\">contact</span>         email, GitHub &amp; LinkedIn" },
              { html: "  <span class=\"vf-accent-txt\">ls</span> / <span class=\"vf-accent-txt\">cat</span> &lt;f&gt;  inspect virtual workspace files" },
              { html: "  <span class=\"vf-accent-txt\">open</span> &lt;target&gt;   scroll to section or open link" },
              { html: "  <span class=\"vf-accent-txt\">expand</span>          toggle large terminal view" },
              { html: "  <span class=\"vf-accent-txt\">reset</span> / <span class=\"vf-accent-txt\">clear</span>   restore demo scan / clear screen" },
              { html: "tips: Tab autocomplete &middot; &uarr;&darr; history &middot; Ctrl+C stop &middot; Ctrl+L clear", cls: "vf-dim" },
            ],
            22
          );
          break;

        case "whoami":
          appendGroup(
            [
              { html: esc(PROFILE.name) + " \u2014 " + esc(PROFILE.role), cls: "vf-strong" },
              { html: "focus      applied LLM systems, QLoRA fine-tuning, AppSec" },
              { html: "education  cybersecurity @ " + esc(PROFILE.school) },
              { html: "github     github.com/seif2222", cls: "vf-accent-txt" },
            ],
            28
          );
          break;

        case "about":
          appendGroup(
            [
              { html: "Applied LLM systems: fine-tuning code models, wiring", cls: "vf-strong" },
              { html: "them into real products, and evaluating them honestly." },
              { html: "Security is where that work goes \u2014 catching bugs that" },
              { html: "signature scanners miss. Cybersecurity @ Delta University." },
            ],
            28
          );
          break;

        case "services":
          appendGroup(
            SERVICES.map(function (sv) {
              return {
                html:
                  '<span class="vf-accent-txt">' +
                  sv[0] +
                  "</span>  " +
                  '<span class="vf-strong">' +
                  esc(pad(sv[1], 24)) +
                  "</span>" +
                  esc(sv[2]),
              };
            }),
            28
          );
          break;

        case "projects":
          appendGroup(
            [
              {
                html: '<span class="vf-accent-txt">01</span>  <span class="vf-strong">VulnForge</span>   <span class="vf-dim">[Research]</span>',
              },
              { html: "    OSV.dev + QLoRA Qwen2.5-Coder-1.5B (0.7995 ROC-AUC, 970 tests)" },
              { html: "    run: open vulnforge" , cls: "vf-dim"},
              {
                html: '<span class="vf-accent-txt">02</span>  <span class="vf-strong">DepScan</span>     <span class="vf-dim">[Open source]</span>',
                gap: true,
              },
              { html: "    deterministic npm/Python scanner + CVSS scoring (~327 tests)" },
              { html: "    run: open depscan", cls: "vf-dim" },
            ],
            30
          );
          break;

        case "contact":
          appendGroup(
            [
              { html: "email      " + esc(PROFILE.email), cls: "vf-accent-txt" },
              { html: "github     " + esc(PROFILE.github) },
              { html: "linkedin   " + esc(PROFILE.linkedin) },
              { html: "cv         ./Saif-Abozaid-CV.pdf  (run: open cv)", cls: "vf-dim" },
            ],
            28
          );
          break;

        case "ls":
          appendGroup(
            [
              { html: '<span class="vf-accent-txt">services/</span>   <span class="vf-accent-txt">reports/</span>   README.md   Saif-Abozaid-CV.pdf' },
              { html: "tip: cat README.md  |  cat reports/scan-2026-12-25.json", cls: "vf-dim" },
            ],
            25
          );
          break;

        case "cat":
          if (!rest) {
            appendLine("usage: cat <file>  (try: README.md, services/api/package-lock.json, reports/scan-2026-12-25.json)", "vf-high", false, true);
          } else {
            var norm = rest.replace(/^\.\//, "");
            var match = FILES[norm];
            if (!match) {
              var keys = Object.keys(FILES);
              for (var k = 0; k < keys.length; k++) {
                if (keys[k].toLowerCase().endsWith(norm.toLowerCase())) {
                  match = FILES[keys[k]];
                  break;
                }
              }
            }
            if (match) {
              appendGroup(
                match.map(function (ln) {
                  return { html: esc(ln) };
                }),
                18
              );
            } else {
              appendLine("cat: " + esc(rest) + ": no such file", "vf-crit", false, true);
            }
          }
          break;

        case "vulnforge": {
          var sub = (args[0] || "").toLowerCase();
          if (sub === "fix" || sub === "patch") {
            runFix();
          } else if (sub === "scan" || !sub) {
            var rawFlag = args.indexOf("--raw") >= 0;
            var tgt = args.slice(1).find(function (a) {
              return a.indexOf("--") !== 0;
            });
            runScan(tgt || "./services/api", rawFlag);
          } else if (sub === "--version" || sub === "-v" || sub === "version") {
            appendLine("vulnforge v1.4.2 (osv-index + qwen2.5-coder-1.5b-qlora)", "vf-dim", false, true);
          } else {
            appendLine("usage: vulnforge <scan [path] [--raw] | fix | version>", "vf-high", false, true);
          }
          break;
        }

        case "scan": {
          var rFlag = args.indexOf("--raw") >= 0;
          var targetPath = args.find(function (a) {
            return a.indexOf("--") !== 0;
          });
          runScan(targetPath || "./services/api", rFlag);
          break;
        }

        case "fix":
        case "patch":
          runFix();
          break;

        case "reset":
          state.patched = false;
          renderInitialBoot(true);
          break;

        case "open":
        case "goto":
        case "cd": {
          var key = (args[0] || "").toLowerCase().replace(/^#/, "");
          var dest = OPEN_TARGETS[key];
          if (!dest) {
            appendLine(
              "targets: " + Object.keys(OPEN_TARGETS).join(", "),
              "vf-high",
              false,
              true
            );
          } else if (dest.type === "scroll") {
            if (state.expanded) toggleExpand(false);
            var targetEl = document.querySelector(dest.sel);
            if (targetEl) targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
            appendLine("navigating to " + esc(dest.label) + "...", "vf-ok", false, true);
          } else {
            window.open(dest.url, "_blank", "noopener,noreferrer");
            appendLine("opened " + esc(dest.label) + " in new tab", "vf-ok", false, true);
          }
          break;
        }

        case "expand":
        case "fullscreen":
        case "zoom":
          toggleExpand(true);
          break;

        case "exit":
        case "close":
        case "minimize":
          if (state.expanded) {
            toggleExpand(false);
          } else {
            appendLine("already in inline mode — try &lsquo;clear&rsquo; or &lsquo;expand&rsquo;", "vf-dim", false, true);
          }
          break;

        case "history":
          appendGroup(
            state.history.slice(-12).map(function (h, i) {
              return { html: '<span class="vf-dim">' + pad(i + 1, 3) + "</span> " + esc(h) };
            }),
            15
          );
          break;

        case "date":
          appendLine(esc(new Date().toString()), "vf-dim", false, true);
          break;

        case "uname":
          appendLine("VulnForgeOS 6.12 x86_64 delta-sec-lab", "vf-dim", false, true);
          break;

        case "echo":
          appendLine(esc(rest), "", false, true);
          break;

        case "sudo":
          appendLine("nice try — read-only sandbox. run &lsquo;fix&rsquo; instead.", "vf-high", false, true);
          break;

        default:
          appendLine(
            "command not found: " + esc(cmd) + " \u2014 type &lsquo;help&rsquo;",
            "vf-high",
            false,
            true
          );
      }

      focusInput();
    }

    /* ---- Events --------------------------------------------------------- */
    promptRow.addEventListener("submit", function (ev) {
      ev.preventDefault();
      runCommand(input.value);
    });

    input.addEventListener("focus", function () {
      term.classList.add("is-focused");
    });
    input.addEventListener("blur", function () {
      term.classList.remove("is-focused");
    });

    input.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowUp") {
        ev.preventDefault();
        if (!state.history.length) return;
        if (state.histIdx === -1) {
          state.draft = input.value;
          state.histIdx = state.history.length - 1;
        } else if (state.histIdx > 0) {
          state.histIdx -= 1;
        }
        input.value = state.history[state.histIdx] || "";
      } else if (ev.key === "ArrowDown") {
        ev.preventDefault();
        if (state.histIdx === -1) return;
        if (state.histIdx < state.history.length - 1) {
          state.histIdx += 1;
          input.value = state.history[state.histIdx] || "";
        } else {
          state.histIdx = -1;
          input.value = state.draft;
        }
      } else if (ev.key === "Tab") {
        ev.preventDefault();
        var val = input.value;
        var pieces = val.split(/\s+/);
        if (pieces.length <= 1) {
          var prefix = val.toLowerCase();
          var matches = COMMANDS.filter(function (c) {
            return c.indexOf(prefix) === 0;
          });
          if (matches.length === 1) {
            input.value = matches[0] + " ";
          } else if (matches.length > 1) {
            appendLine(matches.join("   "), "vf-dim", false, false);
          }
        } else {
          var head = pieces[0].toLowerCase();
          var argPrefix = pieces[1].toLowerCase();
          var pool =
            head === "cat"
              ? Object.keys(FILES)
              : head === "open" || head === "goto" || head === "cd"
              ? Object.keys(OPEN_TARGETS)
              : head === "vulnforge"
              ? ["scan", "fix", "version"]
              : [];
          var argMatches = pool.filter(function (x) {
            return x.toLowerCase().indexOf(argPrefix) === 0;
          });
          if (argMatches.length === 1) {
            input.value = pieces[0] + " " + argMatches[0];
          } else if (argMatches.length > 1) {
            appendLine(argMatches.join("   "), "vf-dim", false, false);
          }
        }
      } else if (ev.ctrlKey && (ev.key === "l" || ev.key === "L")) {
        ev.preventDefault();
        runCommand("clear");
      } else if (ev.ctrlKey && (ev.key === "c" || ev.key === "C")) {
        if (state.busy) {
          ev.preventDefault();
          cancelPending();
          updateStatus(state.patched ? "clean" : "alert");
          appendLine("^C", "vf-crit", false, false);
        }
      } else if (ev.key === "Escape" && state.expanded) {
        ev.preventDefault();
        toggleExpand(false);
      }
    });

    /* Clicking anywhere in the terminal focuses input (or expands on mobile) */
    term.addEventListener("click", function () {
      if (window.innerWidth < 1024 && !state.expanded) {
        toggleExpand(true);
        return;
      }
      focusInput();
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && state.expanded) toggleExpand(false);
    });

    /* Re-adapt initial view on resize across the 1024px breakpoint if untouched */
    var lastCompact = window.innerWidth < 1024;
    window.addEventListener("resize", function () {
      var nowCompact = window.innerWidth < 1024;
      if (nowCompact !== lastCompact && !state.expanded && state.history.length <= 1) {
        lastCompact = nowCompact;
        renderInitialBoot(false);
      }
    });

    /* Initial animated boot */
    renderInitialBoot(true);
    return true;
  }

  /* Mount once React renders #hero .vf-panel-block */
  var tries = 0;
  function boot() {
    if (init()) return;
    if (++tries < 80) setTimeout(boot, 120);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
  window.addEventListener("load", init);
})();
