(function () {
  "use strict";
  const CFG = window.GAZEWAM_CONFIG;
  const CLIPS = window.GAZEWAM_CLIPS;
  const ICONS = window.GAZEWAM_ICONS;
  const $ = (sel, root = document) => root.querySelector(sel);
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else n.setAttribute(k, v);
    }
    kids.forEach((k) => n.append(k));
    return n;
  };
  const icon = (name) => {
    const t = document.createElement("template");
    t.innerHTML = ICONS[name]; // trusted, bundled SVG markup
    return t.content.firstElementChild;
  };

  // ---------- header ----------
  const authors = $("#authors");
  const affs = $("#affiliations");
  if (!CFG.authors.length) {
    authors.remove();
    affs.remove();
  } else {
    const multi = CFG.affiliations.length > 1;
    CFG.authors.forEach((a, i) => {
      authors.append(a.url ? el("a", { href: a.url, text: a.name }) : el("span", { text: a.name }));
      if (multi) authors.append(el("sup", { text: a.aff.join(",") }));
      if (i < CFG.authors.length - 1) authors.append(document.createTextNode(", "));
    });
    CFG.affiliations.forEach((name, i) => {
      const aff = el("span", { class: "aff" });
      if (multi) aff.append(el("sup", { text: String(i + 1) }));
      aff.append(document.createTextNode(name));
      affs.append(aff);
    });
  }

  const BUTTONS = [
    { key: "paper", label: "arXiv", icon: "arxiv" },
    { key: "code", label: "Code", icon: "github" },
    { key: "models", label: "Models", icon: "hf" },
    { key: "video", label: "Video", icon: "video" },
  ];
  const links = $("#links");
  BUTTONS.forEach((b) => {
    const url = CFG.links[b.key];
    const a = el("a", { class: "btn btn-" + b.key, href: url || "#" });
    a.append(icon(b.icon), el("span", { text: b.label }));
    if (!url) {
      a.classList.add("is-placeholder");
      a.title = "Coming soon";
      a.append(el("span", { class: "soon", text: "soon" }));
      a.addEventListener("click", (e) => e.preventDefault());
    } else if (/^https?:/.test(url)) {
      a.target = "_blank";
      a.rel = "noopener";
    }
    links.append(a);
  });

  document.querySelectorAll("#resource-grid .resource").forEach((card) => {
    const url = CFG.links[card.dataset.link];
    const slot = $(".ricon", card);
    if (slot) slot.append(icon(slot.dataset.icon));
    const status = $(".status", card);
    if (url) {
      card.href = url;
      card.target = "_blank";
      card.rel = "noopener";
      status.textContent = "Available";
      status.classList.add("live");
    } else {
      status.textContent = "Coming soon";
      status.classList.add("soon");
    }
  });

  const nav = $("#nav");
  const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // ---------- examples ----------
  // Trusted, bundled markup.
  const NOTES = {
    which: '<span><span class="nb"><i class="sw sw-base"></i><b>BaseWAM</b></span> is the same model as <span class="nb"><i class="sw sw-ours"></i><b>GazeWAM</b></span>, trained without gaze. Both see the same past.</span>',
    words: '<span><span class="nb"><i class="sw sw-text"></i><b>TextWAM</b></span> reads a narration of future actions that may not specify which object or where it is.</span>' +
      '<span><span class="nb"><i class="sw sw-ours"></i><b>GazeWAM</b></span> sees only the past.</span>',
  };
  const video = $("#demo-video");
  const thumbs = $("#demo-thumbs");
  let group = "which";
  let current = null;

  function select(clip, autoplay) {
    current = clip;
    video.poster = `static/videos/${clip.slug}.jpg`;
    video.src = `static/videos/${clip.slug}.mp4`;
    thumbs.querySelectorAll(".thumb").forEach((t) => t.classList.toggle("is-active", t.dataset.slug === clip.slug));
    if (autoplay) video.play().catch(() => {});
  }

  function showGroup(g, autoplay) {
    group = g;
    document.querySelectorAll("#demo-tabs .tab").forEach((t) => {
      const on = t.dataset.group === g;
      t.classList.toggle("is-active", on);
      t.setAttribute("aria-selected", String(on));
    });
    $("#demo-note").innerHTML = NOTES[g];
    thumbs.textContent = "";
    const list = CLIPS.filter((c) => c.group === g);
    list.forEach((c) => {
      const b = el("button", { class: "thumb", type: "button", "data-slug": c.slug, title: c.title, "aria-label": c.title });
      b.append(el("img", { src: `static/videos/${c.slug}_thumb.jpg`, alt: "" }));
      b.addEventListener("click", () => select(c, true));
      thumbs.append(b);
    });
    select(list[0], autoplay);
  }
  document.querySelectorAll("#demo-tabs .tab").forEach((t) => t.addEventListener("click", () => showGroup(t.dataset.group, true)));
  video.addEventListener("ended", () => {
    const list = CLIPS.filter((c) => c.group === group);
    select(list[(list.indexOf(current) + 1) % list.length], true);
  });
  showGroup("which", false);

  // Play the hero and the example player only while they are on screen.
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause()));
  }, { threshold: 0.35 });
  io.observe(video);
  io.observe($("#hero-video"));

  // ---------- hero timeline ----------
  // The hero chains three 9 s clips with the timing of render_supp_video.segments (no replay): 0.5 s on the first
  // past frame, the past 0.75 s at 0.5x (1.5 s), 0.4 s on t = 0, the future 2 s at 0.5x (4 s), then a hold.
  const hero = $("#hero-video");
  const compare = $("#hero-compare");
  const pastFill = $(".track-past i", compare);
  const futureFill = $(".track-future i", compare);
  const frac = (t, start, dur) => Math.min(Math.max((t - start) / dur, 0), 1);
  let heroFrame = 0;
  function heroTick() {
    const t = hero.currentTime % 9;
    pastFill.style.width = frac(t, 0.5, 1.5) * 100 + "%";
    futureFill.style.width = frac(t, 2.4, 4) * 100 + "%";
    compare.dataset.phase = t < 2.4 ? "past" : "future";
    heroFrame = hero.paused ? 0 : requestAnimationFrame(heroTick);
  }
  hero.addEventListener("play", () => heroFrame || (heroFrame = requestAnimationFrame(heroTick)));

  // ---------- charts ----------
  const C = { ours: "#e8803a", base: "#2f6fd6", deemph: "#b4b9c2" };
  const NS = "http://www.w3.org/2000/svg";
  const s = (tag, attrs = {}) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    return n;
  };
  const txt = (attrs, text) => {
    const t = s("text", attrs);
    t.textContent = text;
    return t;
  };
  function tooltip(host) {
    const tip = el("div", { class: "tooltip", role: "status" });
    host.append(tip);
    return {
      show(evt, rows) {
        tip.textContent = "";
        rows.forEach(([color, value, label]) => {
          tip.append(el("div", {}, el("span", { class: "tk", style: `background:${color}` }), el("b", { text: value }), document.createTextNode(" " + label)));
        });
        const r = host.getBoundingClientRect();
        const x = (evt.clientX ?? r.left + r.width / 2) - r.left;
        const y = (evt.clientY ?? r.top + 20) - r.top;
        tip.style.left = Math.min(Math.max(x + 14, 0), r.width - 190) + "px";
        tip.style.top = Math.max(y - 54, 0) + "px";
        tip.style.opacity = 1;
      },
      hide() { tip.style.opacity = 0; },
    };
  }
  function hover(svg, tip, rect, rows) {
    const hit = s("rect", { ...rect, class: "hit", tabindex: 0 });
    const show = (e) => tip.show(e, rows);
    hit.addEventListener("pointermove", show);
    hit.addEventListener("focus", show);
    hit.addEventListener("pointerleave", tip.hide);
    hit.addEventListener("blur", tip.hide);
    svg.append(hit);
  }

  // Dumbbell: without gaze -> with gaze, by difficulty.
  (function dumbbell() {
    const host = $("#chart-dumbbell");
    const rows = [
      { label: "All clips", n: 1245, base: 66.1, ours: 70.5, d: "+4.4" },
      { label: "≥1 closer", n: 736, base: 58.3, ours: 64.9, d: "+6.6" },
      { label: "≥3 closer", n: 273, base: 53.9, ours: 61.9, d: "+8.1" },
    ];
    const W = 520, L = 92, R = 70, T = 16, rowH = 56;
    const H = T + rows.length * rowH + 14;
    const X = (v) => L + ((v - 50) / 25) * (W - L - R);
    const svg = s("svg", { viewBox: `0 0 ${W} ${H}` });
    for (let v = 50; v <= 75; v += 5) {
      svg.append(s("line", { x1: X(v), x2: X(v), y1: T - 6, y2: T + rows.length * rowH - 18, class: "grid" }));
      svg.append(txt({ x: X(v), y: H - 2, "text-anchor": "middle", class: "axis-label" }, v));
    }
    const tip = tooltip(host);
    rows.forEach((r, i) => {
      const y = T + i * rowH + 10;
      svg.append(txt({ x: 0, y: y + 5, class: "row-label" }, r.label));
      svg.append(s("line", { x1: X(r.base), x2: X(r.ours), y1: y, y2: y, stroke: "#d4d8de", "stroke-width": 3, "stroke-linecap": "round" }));
      svg.append(s("circle", { cx: X(r.base), cy: y, r: 7, fill: C.base, stroke: "#fff", "stroke-width": 2 }));
      svg.append(s("circle", { cx: X(r.ours), cy: y, r: 8, fill: C.ours, stroke: "#fff", "stroke-width": 2 }));
      svg.append(txt({ x: X(r.base) - 13, y: y + 4, "text-anchor": "end", class: "val" }, r.base.toFixed(1)));
      svg.append(txt({ x: X(r.ours) + 14, y: y + 4, class: "val-strong" }, r.ours.toFixed(1)));
      svg.append(txt({ x: X(r.ours) + 14, y: y + 20, class: "delta" }, r.d));
      hover(svg, tip, { x: 0, y: y - rowH / 2 + 4, width: W, height: rowH - 8 },
        [[C.ours, r.ours.toFixed(1) + "%", "with gaze"], [C.base, r.base.toFixed(1) + "%", "without gaze"], ["#d4d8de", `n = ${r.n.toLocaleString()}`, "clips"]]);
    });
    host.append(svg);
  })();

  // Emphasis bars: hard cases, GazeWAM highlighted.
  (function methods() {
    const host = $("#chart-methods");
    const rows = [
      { label: "GazeWAM (ours)", v: 61.9, color: C.ours, strong: true },
      { label: "BaseWAM", v: 53.9, color: C.base },
      { label: "UniEgoMotion", v: 50.1 },
      { label: "π0.5", v: 47.5 },
      { label: "GazeMotion", v: 42.7 },
      { label: "STAformer", v: 39.2 },
      { label: "VLM reasoner", v: 35.5 },
    ];
    const W = 520, L = 128, R = 46, T = 4, band = 29, bar = 17;
    const H = T + rows.length * band + 22;
    const X = (v) => L + (v / 70) * (W - L - R);
    const svg = s("svg", { viewBox: `0 0 ${W} ${H}` });
    for (let v = 0; v <= 70; v += 10) {
      svg.append(s("line", { x1: X(v), x2: X(v), y1: T, y2: T + rows.length * band, class: "grid" }));
      svg.append(txt({ x: X(v), y: H - 4, "text-anchor": "middle", class: "axis-label" }, v));
    }
    const tip = tooltip(host);
    rows.forEach((r, i) => {
      const y = T + i * band + (band - bar) / 2;
      const color = r.color || C.deemph;
      svg.append(txt({ x: L - 10, y: y + bar / 2 + 4, "text-anchor": "end", class: r.strong ? "row-label" : "val" }, r.label));
      const w = X(r.v) - X(0);
      svg.append(s("path", { d: `M${X(0)},${y} h${w - 4} q4,0 4,4 v${bar - 8} q0,4 -4,4 h${-(w - 4)} z`, fill: color }));
      svg.append(txt({ x: X(r.v) + 8, y: y + bar / 2 + 4, class: r.strong ? "val-strong" : "val" }, r.v.toFixed(1)));
      hover(svg, tip, { x: 0, y: T + i * band, width: W, height: band }, [[color, r.v.toFixed(1) + "%", r.label]]);
    });
    host.append(svg);
  })();

  // ---------- BibTeX ----------
  $("#bib-code").textContent = CFG.bibtex;
  $("#copy-bib").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(CFG.bibtex);
      $("#copy-bib").textContent = "Copied";
      setTimeout(() => ($("#copy-bib").textContent = "Copy"), 1600);
    } catch (e) {
      $("#copy-bib").textContent = "Select and copy";
    }
  });
})();
