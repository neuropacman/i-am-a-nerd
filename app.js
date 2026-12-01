(() => {
  const STORE_KEY = "iamanerd:v1";

  // ---------- date helpers (local time, so "today" resets at your midnight) ----------
  const dayKey = (d = new Date()) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
  const prevDay = (key) => {
    const [y, m, d] = key.split("-").map(Number);
    return dayKey(new Date(y, m - 1, d - 1));
  };

  // ---------- state ----------
  const load = () => {
    try {
      return JSON.parse(localStorage.getItem(STORE_KEY)) || {};
    } catch {
      return {};
    }
  };
  // Games always come from games.js; only play history is saved in the browser.
  const state = { games: window.DEFAULT_GAMES, history: load().history || {} };
  const save = () =>
    localStorage.setItem(STORE_KEY, JSON.stringify({ history: state.history }));

  const today = () => dayKey();
  const playedToday = () => new Set(state.history[today()] || []);

  let filter = "all";

  // ---------- DOM ----------
  const $ = (id) => document.getElementById(id);
  const grid = $("grid");


  function streak() {
    // Count consecutive days with at least one game played. Today counts if played;
    // if not played yet today, the streak from yesterday is still alive.
    let key = today();
    if (!(state.history[key] || []).length) key = prevDay(key);
    let n = 0;
    while ((state.history[key] || []).length) {
      n++;
      key = prevDay(key);
    }
    return n;
  }

  function renderFilters() {
    const cats = ["all", ...new Set(state.games.map((g) => g.category))];
    if (!cats.includes(filter)) filter = "all";
    $("filters").innerHTML = "";
    for (const c of cats) {
      const b = document.createElement("button");
      b.className = "chip";
      b.type = "button";
      b.textContent = c;
      b.setAttribute("aria-pressed", String(c === filter));
      b.onclick = () => {
        filter = c;
        render();
      };
      $("filters").append(b);
    }
  }

  function card(game, done) {
    const li = document.createElement("li");
    li.className = "card" + (done ? " done" : "");
    li.dataset.cat = game.category;

    const a = document.createElement("a");
    a.className = "card-link";
    a.href = game.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.addEventListener("click", () => setPlayed(game.id, true));

    const top = document.createElement("div");
    top.className = "card-top";
    const emoji = document.createElement("span");
    emoji.className = "card-emoji";
    emoji.textContent = game.emoji || "🎲";
    top.append(emoji);

    const body = document.createElement("div");
    body.className = "card-body";
    const h = document.createElement("h3");
    h.className = "card-name";
    h.textContent = game.name;
    const p = document.createElement("p");
    p.className = "card-blurb";
    p.textContent =
      game.blurb || new URL(game.url).hostname.replace(/^www\./, "");
    body.append(h, p);
    a.append(top, body);

    const foot = document.createElement("div");
    foot.className = "card-foot";
    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = game.category;
    const check = document.createElement("button");
    check.className = "check";
    check.type = "button";
    check.textContent = done ? "✓ Done" : "Mark done";
    check.setAttribute("aria-pressed", String(done));
    check.onclick = () => setPlayed(game.id, !done);
    foot.append(tag, check);

    li.append(a, foot);
    return li;
  }

  function render() {
    const played = playedToday();
    const total = state.games.length;
    const done = state.games.filter((g) => played.has(g.id)).length;
    const pct = total ? done / total : 0;

    $("done-count").textContent = `${done}/${total}`;
    $("streak").textContent = streak();
    $("progress-fill").style.width = `${pct * 100}%`;
    $("progress").setAttribute("aria-valuenow", Math.round(pct * 100));

    renderFilters();
    grid.innerHTML = "";
    const shown = state.games.filter(
      (g) => filter === "all" || g.category === filter
    );
    // Unplayed games first so today's to-do list stays on top.
    shown.sort((a, b) => played.has(a.id) - played.has(b.id));
    shown.forEach((g, i) => {
      const el = card(g, played.has(g.id));
      el.style.animationDelay = `${i * 30}ms`;
      grid.append(el);
    });
    if (!shown.length) {
      const li = document.createElement("li");
      li.className = "empty";
      li.textContent = "No games here yet — add some in games.js!";
      grid.append(li);
    }
  }

  function setPlayed(id, value) {
    const key = today();
    const set = playedToday();
    const before = state.games.every((g) => set.has(g.id));
    value ? set.add(id) : set.delete(id);
    state.history[key] = [...set];
    save();
    // Delay render slightly on link-click so the new tab opens before the grid reshuffles.
    setTimeout(() => {
      render();
      const after =
        state.games.length && state.games.every((g) => set.has(g.id));
      if (after && !before) confetti();
    }, 120);
  }

  function confetti() {
    const box = $("confetti");
    const colors = [
      "#ffd23f",
      "#ff6b6b",
      "#a0e7e5",
      "#b4f8c8",
      "#ffaebc",
      "#cdb4ff"
    ];
    for (let i = 0; i < 120; i++) {
      const c = document.createElement("i");
      c.style.left = `${Math.random() * 100}vw`;
      c.style.background = colors[i % colors.length];
      c.style.animationDuration = `${2 + Math.random() * 2}s`;
      c.style.animationDelay = `${Math.random() * 0.6}s`;
      box.append(c);
      setTimeout(() => c.remove(), 5000);
    }
  }

  // ---------- personal message ----------
  // The message lives in message.txt so it can be edited on GitHub without
  // touching the app. Lines starting with # are ignored. Fetched fresh on every open.
  async function loadMessage() {
    try {
      const res = await fetch("message.txt", { cache: "no-cache" });
      if (!res.ok) return;
      const text = (await res.text())
        .split(/\r?\n/)
        .filter((line) => !line.trim().startsWith("#"))
        .join("\n")
        .trim();
      $("note").textContent = text;
      $("note").hidden = !text;
    } catch {
      /* offline: keep whatever we had */
    }
  }

  // ---------- boot ----------
  $("today").textContent = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric"
  });

  // Re-render when the tab regains focus (e.g. coming back after midnight or from a game).
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      $("today").textContent = new Date().toLocaleDateString(undefined, {
        weekday: "long",
        month: "long",
        day: "numeric"
      });
      render();
      loadMessage();
    }
  });

  render();
  loadMessage();
})();
