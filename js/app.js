(() => {
  const DEFAULT_CONFIG = window.CONFESSION_CONFIG || {
    herName: "Jaan",
    yourName: "Yours Secretly",
    questionText: "Forgive Me & Be Mine?",
    customNote:
      "I'm truly sorry for hurting you. I don't want to win any argument — I just want to hold your hand, make you smile again, and finally confess that I really, deeply like you.",
    subtlePersonalize: false,
  };

  const GIFS = {
    naraz: "assets/gifs/naraz.gif",
    sorry: "assets/gifs/sorry.gif",
    please: "assets/gifs/please.gif",
    love: "assets/gifs/love.gif",
    hug: "assets/gifs/hug.gif",
    happy: "assets/gifs/happy-dance.gif",
  };

  const STORAGE_KEY = "bubu_dudu_confession_config_v1";

  let config = { ...DEFAULT_CONFIG };
  const flippedNotes = new Set();
  let dodgeCount = 0;
  let saidYes = false;
  let lastDodgeTime = 0;
  let celebrationTriggeredOnce = false;

  /* ==================== WEB AUDIO ROMANTIC MUSIC BOX ==================== */
  const SoundEngine = (() => {
    let ctx = null;
    let enabled = false;
    let timer = null;
    let step = 0;

    const PROGRESSION = [
      [349.23, 440.0, 523.25, 659.25],
      [293.66, 349.23, 440.0, 659.25],
      [233.08, 293.66, 349.23, 523.25],
      [261.63, 392.0, 440.0, 587.33],
    ];

    function ensureCtx() {
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
      }
      if (ctx.state === "suspended") {
        ctx.resume();
      }
      return ctx;
    }

    function playTone(freq, duration = 2.6, volume = 0.032, delay = 0) {
      if (!ctx || !enabled) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.05);
    }

    function scheduleNextChord() {
      if (!enabled) return;
      const chord = PROGRESSION[step % PROGRESSION.length];
      chord.forEach((f, idx) => playTone(f, 3.6, 0.022, idx * 0.24));
      step += 1;
      timer = window.setTimeout(scheduleNextChord, 3400);
    }

    function updateBtn() {
      const btn = document.getElementById("soundToggle");
      const label = document.getElementById("soundLabel");
      if (!btn || !label) return;
      btn.setAttribute("aria-pressed", String(enabled));
      label.textContent = enabled ? "Music: On" : "Music: Off";
    }

    function set(state) {
      enabled = state;
      updateBtn();
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      if (enabled && ensureCtx()) {
        scheduleNextChord();
      }
    }

    return {
      toggle() {
        set(!enabled);
      },
      startIfOff() {
        if (!enabled) set(true);
      },
      chime(idx = 0) {
        if (!enabled) return;
        ensureCtx();
        const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
        playTone(notes[idx % notes.length], 1.8, 0.045, 0);
      },
      celebrateChord() {
        if (!enabled) return;
        ensureCtx();
        [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((f, idx) => {
          playTone(f, 3.0, 0.04, idx * 0.1);
        });
      },
    };
  })();

  /* ==================== HELPERS & CONFIG ==================== */
  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatQuestionTitle(text) {
    const clean = (text || DEFAULT_CONFIG.questionText).trim();
    const words = clean.split(/\s+/);
    if (words.length <= 1) return escapeHtml(clean);
    const last = words.pop();
    const match = last.match(/^([a-zA-Z0-9'’-]+)(.*)$/);
    if (!match) {
      return `${escapeHtml(words.join(" "))} <em>${escapeHtml(last)}</em>`;
    }
    return `${escapeHtml(words.join(" "))} <em>${escapeHtml(match[1])}</em>${escapeHtml(match[2])}`;
  }

  function setGif(elId, key) {
    const el = document.getElementById(elId);
    if (!el || !GIFS[key]) return;
    if (el.getAttribute("src") !== GIFS[key]) {
      el.setAttribute("src", GIFS[key]);
    }
  }

  function loadInitialConfig() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        config = { ...config, ...JSON.parse(saved) };
      }
    } catch (_) {
      // Ignore storage errors
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get("to")) {
      config.herName = params.get("to").trim().slice(0, 32);
      config.subtlePersonalize = true;
    }
    if (params.get("from")) {
      config.yourName = params.get("from").trim().slice(0, 32);
    }
    if (params.get("q")) {
      config.questionText = params.get("q").trim().slice(0, 60);
    }
    if (params.get("note")) {
      config.customNote = params.get("note").trim().slice(0, 500);
    }
  }

  function applyConfigToDOM() {
    const her = config.herName || "Jaan";
    const you = config.yourName || "Yours Secretly";
    const q = config.questionText || DEFAULT_CONFIG.questionText;
    const note = config.customNote || DEFAULT_CONFIG.customNote;

    document.querySelectorAll("[data-her-name]").forEach((el) => {
      el.textContent = her;
    });
    document.querySelectorAll("[data-your-name]").forEach((el) => {
      el.textContent = you;
    });
    const noteEl = document.getElementById("customNoteText");
    if (noteEl) noteEl.textContent = note;

    const questionEl = document.getElementById("questionTitle");
    if (questionEl) questionEl.innerHTML = formatQuestionTitle(q);

    document.title = `Maan Jao & Dil Ki Baat, ${her} 💌`;

    const fab = document.getElementById("customizeFab");
    if (fab) {
      fab.classList.toggle("is-subtle", Boolean(config.subtlePersonalize));
    }

    document.getElementById("inputHerName").value = her;
    document.getElementById("inputYourName").value = you;
    document.getElementById("inputQuestion").value = q;
    document.getElementById("inputCustomNote").value = note;
  }

  function setDates() {
    const formatted = new Date().toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    document.getElementById("todayDate").textContent = formatted;
    document.getElementById("voucherDate").textContent = formatted;
  }

  let toastTimer = null;
  function showToast(msg) {
    const toast = document.getElementById("toast");
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
  }

  /* ==================== SCROLL PROGRESS BAR ==================== */
  function initReadingProgress() {
    const fill = document.getElementById("progressFill");
    window.addEventListener(
      "scroll",
      () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        if (max <= 0) {
          fill.style.width = "0%";
          return;
        }
        const pct = Math.min(100, Math.max(0, (window.scrollY / max) * 100));
        fill.style.width = `${pct.toFixed(1)}%`;
      },
      { passive: true }
    );
  }

  /* ==================== ENVELOPE OPENING ==================== */
  function initEnvelope() {
    const wrap = document.getElementById("envelopeWrap");
    const stage = document.getElementById("introStage");
    const main = document.getElementById("mainShell");
    const rail = document.getElementById("progressRail");
    let opened = false;

    function openLetter() {
      if (opened) return;
      opened = true;
      wrap.classList.add("is-opening");
      SoundEngine.startIfOff();
      SoundEngine.chime(2);

      setTimeout(() => {
        main.classList.add("is-visible");
        stage.classList.add("is-hidden");
        rail.classList.add("is-visible");
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            main.classList.add("is-shown");
            revealVisibleChapters();
          });
        });
      }, 720);
    }

    wrap.addEventListener("click", openLetter);
    wrap.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openLetter();
      }
    });

    document.getElementById("soundToggle").addEventListener("click", () => {
      SoundEngine.toggle();
    });
  }

  /* ==================== SCROLL REVEAL ==================== */
  function revealVisibleChapters() {
    const chapters = document.querySelectorAll(".chapter");
    if (!("IntersectionObserver" in window)) {
      chapters.forEach((c) => c.classList.add("in-view"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );

    chapters.forEach((c) => io.observe(c));
  }

  /* ==================== NARAZ-TO-SMILE METER (WITH LIVE GIF) ==================== */
  function initBlushMeter() {
    const slider = document.getElementById("blushSlider");
    const badge = document.getElementById("meterBadge");
    const reaction = document.getElementById("meterReaction");
    const pulseHeart = document.getElementById("pulseHeart");

    function updateMeter() {
      const v = Number(slider.value);
      const beatSeconds = (0.75 + (v / 100) * 0.85).toFixed(2);
      pulseHeart.style.animationDuration = `${beatSeconds}s`;

      if (v >= 85) {
        badge.textContent = `${v}% Super Naraz 😤`;
        reaction.textContent =
          '"Full gussa completely justified... slide left whenever you melt even 1% 🥺"';
        setGif("meterGif", "naraz");
      } else if (v >= 60) {
        badge.textContent = `${v}% Still Gussa 😠`;
        reaction.textContent =
          '"Okay, thoda sa kam hua! Keep reading — the real confession is right below 💌"';
        setGif("meterGif", "sorry");
      } else if (v >= 35) {
        badge.textContent = `${v}% Thoda Melting 🥺`;
        reaction.textContent =
          '"Wait... softening up?! Ice cream + my whole heart are both locked in 🍦"';
        setGif("meterGif", "please");
      } else if (v >= 10) {
        badge.textContent = `${v}% Almost Smiling + Blushing 😳`;
        reaction.textContent =
          '"Hold on! Was that a tiny hidden smile + blush I just caught?! 💗"';
        setGif("meterGif", "love");
      } else {
        badge.textContent = `0% Maan Gayi + Butterflies!! 🦋`;
        reaction.textContent =
          '"YESSS!! Dil jeet liya! Scroll down for my big confession & keepsake 🎉"';
        setGif("meterGif", "hug");
      }
    }

    slider.addEventListener("input", updateMeter);
    updateMeter();
  }

  /* ==================== 6 FLIP NOTES ==================== */
  function initFlipNotes() {
    const cards = document.querySelectorAll(".flip-card");
    const progress = document.getElementById("notesProgress");
    const banner = document.getElementById("notesCompleteBanner");

    cards.forEach((card, idx) => {
      card.addEventListener("click", () => {
        card.classList.toggle("is-flipped");
        SoundEngine.chime(idx);
        const id = card.getAttribute("data-note");
        flippedNotes.add(id);
        progress.textContent = `${flippedNotes.size} of ${cards.length} opened`;
        if (flippedNotes.size === cards.length) {
          banner.classList.add("show");
          if (!celebrationTriggeredOnce) {
            celebrationTriggeredOnce = true;
            launchConfetti(42);
          }
        }
      });
    });
  }

  /* ==================== PROMISES & FIRST DATE BUILDER ==================== */
  function getSelectedTreats() {
    const selected = Array.from(document.querySelectorAll(".treat-btn.is-selected")).map((el) =>
      el.getAttribute("data-treat")
    );
    return selected.length ? selected : ["🍦 Ice Cream + Late Drive", "💐 Flowers + Tightest Hug"];
  }

  function updateDatePreview() {
    const preview = document.getElementById("datePreviewText");
    if (preview) {
      preview.textContent = getSelectedTreats().join(" • ");
    }
  }

  function renderVoucherTreats() {
    const container = document.getElementById("voucherTreats");
    container.innerHTML = "";
    getSelectedTreats().forEach((treat) => {
      const span = document.createElement("span");
      span.className = "voucher-pill";
      span.textContent = treat;
      container.appendChild(span);
    });
  }

  function initPromisesAndTreats() {
    document.querySelectorAll(".promise-item").forEach((item) => {
      function toggle() {
        const checked = item.classList.toggle("is-checked");
        item.setAttribute("aria-checked", String(checked));
        if (checked) SoundEngine.chime(3);
      }
      item.addEventListener("click", toggle);
      item.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggle();
        }
      });
    });

    document.querySelectorAll(".treat-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        btn.classList.toggle("is-selected");
        updateDatePreview();
        if (saidYes) renderVoucherTreats();
      });
    });

    updateDatePreview();
  }

  /* ==================== THE DOUBLE QUESTION & DODGING BUTTON ==================== */
  const NO_PLEAS = [
    { btn: "Still naraz? 🥺", bubble: "Arre itna gussa mat karo na, dil ki baat sun lo!", gif: "sorry" },
    { btn: "Arre maan jao na...", bubble: "Look at Bubu & Dudu right now 🥺", gif: "please" },
    { btn: "Sorry + Ice cream dono! 🍦", bubble: "Double scoop, your favorite flavor, pakka!", gif: "sorry" },
    { btn: "Main ro dunga seriously 😭", bubble: "Please don't break this idiot's heart...", gif: "naraz" },
    { btn: "Flowers + Tightest Hug? 💐", bubble: "Unlimited warm hugs & dramatic manana pending!", gif: "hug" },
    { btn: "My heart is racing 💓", bubble: "Cross my heart, zero ego, 100% effort 🤞", gif: "please" },
    { btn: "Momos + Chocolate too? 🍫", bubble: "Okay I'm raising the peace treaty officially!", gif: "sorry" },
    { btn: "You're smiling, admit it! 💗", bubble: "Thoda sa smile aa gaya na, admit it!", gif: "love" },
    { btn: "Okay fine, forgiven + coffee date? ☕🤍", bubble: "Haha! Half-forgiven + coffee date counts as a yes 🤍", gif: "hug" },
  ];

  function initQuestionStage() {
    const stage = document.getElementById("decisionStage");
    const yesBtn = document.getElementById("yesBtn");
    const noBtn = document.getElementById("noBtn");
    const bubble = document.getElementById("mascotBubble");
    const counter = document.getElementById("dodgeCounter");

    function moveNoButton() {
      const now = Date.now();
      if (now - lastDodgeTime < 170) return;
      lastDodgeTime = now;

      if (saidYes) return;

      if (dodgeCount >= NO_PLEAS.length) {
        acceptConfession(true);
        return;
      }

      const plea = NO_PLEAS[dodgeCount];
      dodgeCount += 1;

      noBtn.textContent = plea.btn;
      bubble.textContent = plea.bubble;
      setGif("questionGif", plea.gif);

      const scale = Math.min(1 + dodgeCount * 0.045, 1.32);
      yesBtn.style.transform = `scale(${scale.toFixed(2)})`;

      if (dodgeCount >= NO_PLEAS.length) {
        noBtn.style.position = "relative";
        noBtn.style.left = "";
        noBtn.style.top = "";
        noBtn.classList.add("is-melted");
        counter.textContent = "Okay, you win! Click either button to lock in our first date 🤍";
        return;
      }

      counter.textContent = `Attempt #${dodgeCount}: That button really wants you to say yes 😅`;

      const stageRect = stage.getBoundingClientRect();
      const yesRect = yesBtn.getBoundingClientRect();
      noBtn.style.position = "absolute";
      const btnW = Math.min(noBtn.offsetWidth, stageRect.width - 20);
      const btnH = noBtn.offsetHeight;

      const pad = 10;
      const maxX = Math.max(pad, stageRect.width - btnW - pad);
      const maxY = Math.max(pad, stageRect.height - btnH - pad);

      const yesRel = {
        left: yesRect.left - stageRect.left - 10,
        right: yesRect.right - stageRect.left + 10,
        top: yesRect.top - stageRect.top - 10,
        bottom: yesRect.bottom - stageRect.top + 10,
      };

      let chosenX = pad;
      let chosenY = pad;
      for (let attempt = 0; attempt < 25; attempt += 1) {
        const rx = pad + Math.random() * (maxX - pad);
        const ry = pad + Math.random() * (maxY - pad);
        const overlaps =
          rx < yesRel.right &&
          rx + btnW > yesRel.left &&
          ry < yesRel.bottom &&
          ry + btnH > yesRel.top;
        if (!overlaps) {
          chosenX = rx;
          chosenY = ry;
          break;
        }
        chosenX = rx;
        chosenY = ry;
      }

      noBtn.style.left = `${Math.round(chosenX)}px`;
      noBtn.style.top = `${Math.round(chosenY)}px`;
    }

    noBtn.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse" && dodgeCount < NO_PLEAS.length) {
        moveNoButton();
      }
    });

    noBtn.addEventListener("click", (e) => {
      e.preventDefault();
      if (dodgeCount >= NO_PLEAS.length) {
        acceptConfession(true);
      } else {
        moveNoButton();
      }
    });

    yesBtn.addEventListener("click", () => acceptConfession(false));
  }

  function acceptConfession(coffeeDate) {
    saidYes = true;
    SoundEngine.celebrateChord();

    const bubble = document.getElementById("mascotBubble");
    const yesBtn = document.getElementById("yesBtn");
    const noBtn = document.getElementById("noBtn");
    const counter = document.getElementById("dodgeCounter");
    const slider = document.getElementById("blushSlider");

    setGif("questionGif", coffeeDate ? "hug" : "happy");
    setGif("celebrationGif", coffeeDate ? "hug" : "happy");

    bubble.textContent = coffeeDate
      ? "Maan gayi + coffee date locked in = best day ever!! 🤍"
      : "Maan gayi & said yes!! I'm the luckiest idiot alive!! 💗";

    yesBtn.style.transform = "scale(1.06)";
    yesBtn.textContent = coffeeDate ? "Half-Forgiven + Date Locked 🤍" : "Forgiven & Officially Yours 🤍";
    noBtn.style.display = "none";
    counter.textContent = "Case closed with sorry, love & peace offerings ✓";

    slider.value = 0;
    slider.dispatchEvent(new Event("input"));

    document.getElementById("celebrationKicker").textContent = coffeeDate
      ? "☕ HALF-FORGIVEN + COFFEE DATE LOCKED!!"
      : "🎉 MAAN GAYI & SHE SAID YES!!";
    document.getElementById("voucherStatus").textContent = coffeeDate
      ? "Hug & Coffee Pending ✓"
      : "Forgiven & Ours ✓";

    renderVoucherTreats();

    const cel = document.getElementById("celebrationSection");
    cel.classList.add("is-visible");
    launchConfetti(125);

    setTimeout(() => {
      cel.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 220);
  }

  /* ==================== KEEPSAKE IMAGE EXPORT (PNG) ==================== */
  function downloadKeepsakeImage() {
    const c = document.createElement("canvas");
    c.width = 1080;
    c.height = 1350;
    const ctx = c.getContext("2d");

    const grad = ctx.createRadialGradient(540, 260, 80, 540, 720, 960);
    grad.addColorStop(0, "#FFFDFB");
    grad.addColorStop(0.55, "#FCEBE5");
    grad.addColorStop(1, "#F7D8DF");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1350);

    ctx.strokeStyle = "rgba(196, 138, 63, 0.45)";
    ctx.lineWidth = 3;
    ctx.strokeRect(48, 48, 984, 1254);

    ctx.strokeStyle = "rgba(200, 67, 100, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(66, 66, 948, 1218);

    ctx.textAlign = "center";
    ctx.fillStyle = "#C48A3F";
    ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText("PEACE TREATY & CONFESSION KEEPSAKE ✦", 540, 160);

    ctx.fillStyle = "#C84364";
    ctx.font = "68px Georgia, serif";
    ctx.fillText("♥", 540, 265);

    const her = config.herName || "Jaan";
    const you = config.yourName || "Yours Secretly";
    ctx.fillStyle = "#27171F";
    ctx.font = '600 72px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(`${her} & ${you}`, 540, 385);

    ctx.fillStyle = "#9E2947";
    ctx.font = 'italic 38px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(`"${config.questionText || "Forgive Me & Be Mine?"}" — She Said Yes!`, 540, 460);

    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(120, 540, 840, 440, 28);
    } else {
      ctx.rect(120, 540, 840, 440);
    }
    ctx.fill();
    ctx.strokeStyle = "rgba(200, 67, 100, 0.25)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#C84364";
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText("PEACE OFFERINGS & FIRST DATE PLANS", 540, 610);

    const treats = getSelectedTreats().slice(0, 6);
    ctx.fillStyle = "#27171F";
    ctx.font = '500 32px "Plus Jakarta Sans", sans-serif';
    treats.forEach((item, idx) => {
      ctx.fillText(item, 540, 685 + idx * 48);
    });

    const dateStr = document.getElementById("voucherDate").textContent || new Date().toLocaleDateString();
    ctx.fillStyle = "#634954";
    ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(dateStr, 540, 1105);

    ctx.fillStyle = "#9E2947";
    ctx.font = '700 44px "Caveat", cursive';
    ctx.fillText("Bubu & Dudu Approved Forever ✿", 540, 1190);

    const link = document.createElement("a");
    const slug = her.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "us";
    link.download = `keepsake-${slug}.png`;
    link.href = c.toDataURL("image/png");
    link.click();
    showToast("Keepsake card saved! 📸");
  }

  /* ==================== CELEBRATION ACTIONS ==================== */
  function initCelebrationActions() {
    document.getElementById("replayConfettiBtn").addEventListener("click", () => {
      launchConfetti(110);
      SoundEngine.celebrateChord();
      showToast("Sending extra hearts your way 💗");
    });

    document.getElementById("saveKeepsakeBtn").addEventListener("click", downloadKeepsakeImage);

    document.getElementById("copyReplyBtn").addEventListener("click", async () => {
      const treats = getSelectedTreats().join(", ");
      const msg = `Okay fine, maan gayi & you won my heart! 🤍 You officially owe me: ${treats} — ab jaldi milo! 😌`;
      try {
        await navigator.clipboard.writeText(msg);
        showToast("Cute reply copied! Paste it in his chat 💌");
      } catch {
        prompt("Copy this cute reply and send it to him:", msg);
      }
    });
  }

  /* ==================== PERSONALIZE DRAWER ==================== */
  function initPersonalizeDrawer() {
    const fab = document.getElementById("customizeFab");
    const drawer = document.getElementById("customizeDrawer");
    const backdrop = document.getElementById("drawerBackdrop");
    const closeBtn = document.getElementById("drawerClose");

    function openDrawer() {
      drawer.classList.add("is-open");
      backdrop.classList.add("is-open");
    }
    function closeDrawer() {
      drawer.classList.remove("is-open");
      backdrop.classList.remove("is-open");
    }

    fab.addEventListener("click", openDrawer);
    closeBtn.addEventListener("click", closeDrawer);
    backdrop.addEventListener("click", closeDrawer);

    function syncFromInputs() {
      const her = document.getElementById("inputHerName").value.trim();
      const you = document.getElementById("inputYourName").value.trim();
      const q = document.getElementById("inputQuestion").value.trim();
      const note = document.getElementById("inputCustomNote").value.trim();
      if (her) config.herName = her;
      if (you) config.yourName = you;
      if (q) config.questionText = q;
      if (note) config.customNote = note;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
      } catch (_) {
        // Ignore storage errors
      }
      applyConfigToDOM();
    }

    document.getElementById("applyChangesBtn").addEventListener("click", () => {
      syncFromInputs();
      closeDrawer();
      showToast(`Updated for ${config.herName} 💌`);
    });

    document.getElementById("copyLinkBtn").addEventListener("click", async () => {
      syncFromInputs();
      const url = new URL(window.location.href);
      url.searchParams.set("to", config.herName);
      url.searchParams.set("from", config.yourName);
      url.searchParams.set("q", config.questionText);
      url.searchParams.set("note", config.customNote);
      try {
        await navigator.clipboard.writeText(url.toString());
        showToast("Personalized link copied! 🔗");
      } catch {
        prompt("Copy your personalized link:", url.toString());
      }
    });

    document.getElementById("downloadConfigBtn").addEventListener("click", () => {
      syncFromInputs();
      const exportObj = {
        herName: config.herName,
        yourName: config.yourName,
        questionText: config.questionText,
        customNote: config.customNote,
        subtlePersonalize: true,
      };
      const fileContent = `/* Personalized Bubu & Dudu Confession Config */\nwindow.CONFESSION_CONFIG = ${JSON.stringify(
        exportObj,
        null,
        2
      )};\n`;
      const blob = new Blob([fileContent], { type: "text/javascript;charset=utf-8" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "config.js";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 1500);
      showToast("Downloaded config.js — replace js/config.js in your repo!");
    });
  }

  /* ==================== AMBIENT BOKEH & HEARTS CANVAS ==================== */
  function initAmbientHearts() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = document.getElementById("ambientCanvas");
    const ctx = canvas.getContext("2d");
    let w;
    let h;

    function resize() {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    const heartCount = Math.min(22, Math.max(11, Math.floor(window.innerWidth / 70)));
    const hearts = Array.from({ length: heartCount }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      size: 6 + Math.random() * 10,
      speedY: 0.2 + Math.random() * 0.36,
      drift: (Math.random() - 0.5) * 0.3,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.08 + Math.random() * 0.14,
      color: Math.random() > 0.4 ? "#D9536F" : "#F2A38C",
    }));

    const bokehs = Array.from({ length: 12 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 22 + Math.random() * 44,
      speedY: 0.08 + Math.random() * 0.14,
      alpha: 0.04 + Math.random() * 0.06,
      color: Math.random() > 0.5 ? "#F4A68D" : "#E788A0",
    }));

    function drawHeart(x, y, size, color, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      const s = size * 0.5;
      ctx.moveTo(0, s * 0.4);
      ctx.bezierCurveTo(-s, -s * 0.4, -s * 1.15, s * 0.85, 0, s * 1.6);
      ctx.bezierCurveTo(s * 1.15, s * 0.85, s, -s * 0.4, 0, s * 0.4);
      ctx.fill();
      ctx.restore();
    }

    function tick() {
      ctx.clearRect(0, 0, w, h);

      for (const b of bokehs) {
        b.y -= b.speedY;
        if (b.y < -b.r * 2) {
          b.y = h + b.r * 2;
          b.x = Math.random() * w;
        }
        ctx.save();
        ctx.globalAlpha = b.alpha;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (const p of hearts) {
        p.y -= p.speedY;
        p.phase += 0.012;
        p.x += Math.sin(p.phase) * 0.35 + p.drift;
        if (p.y < -24) {
          p.y = h + 24;
          p.x = Math.random() * w;
        }
        drawHeart(p.x, p.y, p.size, p.color, p.alpha);
      }
      requestAnimationFrame(tick);
    }
    tick();
  }

  /* ==================== CELEBRATION CONFETTI BURST ==================== */
  let confettiPieces = [];
  let confettiRunning = false;
  function launchConfetti(amount = 110) {
    const canvas = document.getElementById("confettiCanvas");
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ["#E45E7E", "#F4A68D", "#C48A3F", "#F7D3DC", "#C84364", "#FFFFFF"];
    const burst = Array.from({ length: amount }, () => {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.65;
      const speed = 5 + Math.random() * 11;
      return {
        x: canvas.width / 2 + (Math.random() - 0.5) * 160,
        y: canvas.height * 0.56,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2,
        size: 7 + Math.random() * 9,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.18,
        color: colors[Math.floor(Math.random() * colors.length)],
        isHeart: Math.random() > 0.3,
        life: 1,
      };
    });
    confettiPieces.push(...burst);

    if (confettiRunning) return;
    confettiRunning = true;

    function frame() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      confettiPieces = confettiPieces.filter((p) => p.life > 0);
      for (const p of confettiPieces) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.23;
        p.vx *= 0.99;
        p.rot += p.vrot;
        p.life -= 0.0085;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;

        if (p.isHeart) {
          const s = p.size * 0.5;
          ctx.beginPath();
          ctx.moveTo(0, s * 0.35);
          ctx.bezierCurveTo(-s, -s * 0.4, -s * 1.15, s * 0.85, 0, s * 1.55);
          ctx.bezierCurveTo(s * 1.15, s * 0.85, s, -s * 0.4, 0, s * 0.35);
          ctx.fill();
        } else {
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.6);
        }
        ctx.restore();
      }

      if (confettiPieces.length > 0) {
        requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        confettiRunning = false;
      }
    }
    frame();
  }

  /* ==================== BOOT ==================== */
  loadInitialConfig();
  applyConfigToDOM();
  setDates();
  initReadingProgress();
  initEnvelope();
  initBlushMeter();
  initFlipNotes();
  initPromisesAndTreats();
  initQuestionStage();
  initCelebrationActions();
  initPersonalizeDrawer();
  initAmbientHearts();
})();
