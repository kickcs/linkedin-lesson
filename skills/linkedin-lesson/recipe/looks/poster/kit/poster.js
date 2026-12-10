// The poster look: a printed poster on warm paper. A heavy headline, a grid of hairlines between three columns, flat
// ink drawings, one giant number as the hero; red only for a limit and a cut. Focus keeps the parts of the current
// action bright and dims the rest. One clock: every element gets its time windows once, and render(t) is a pure
// function of t. Coordinates are the 1080×1350 frame.
(function (global) {
  const NS = "http://www.w3.org/2000/svg";
  const W = 1080, H = 1350, CPS = 16.5;
  const SANS = "Archivo", MONO = "JetBrains Mono";
  const C = {
    paper: "#F0EDE6", ink: "#121212", red: "#E5321F", white: "#FFFFFF",
    dim: "#B9B3A7", grey: "#8C867A", wire: "#A39D91", screen: "#FBFAF6", shade: "#E4DFD3",
  };
  const r2 = (x) => Math.round(x * 100) / 100;
  // what the viewer reads in a title or conclusion: "|" breaks the line, "*" marks are dropped
  const plain = (str) => String(str).replace(/\*/g, "").split("|").map((l) => l.trim());
  // bin/pace.mjs reads the steps and the conclusion from here
  const report = () => (global.LessonPace = global.LessonPace || { calls: [], conclusion: null });

  // Reading pace: the next step comes max(lead + characters / cps, motion + 0.5) after the current one starts
  function pace(steps, start, cps) {
    let t = start;
    const r = steps.map((st) => {
      const chars = st.text.reduce((a, q) => a + q.length, 0), at = t;
      t += Math.max((st.lead || 0) + chars / (cps || CPS), (st.motion || 1) + 0.5);
      return Object.assign({}, st, { at, end: t, chars });
    });
    report().calls.push(r);
    return r;
  }
  const step = (text, motion, lead) => ({ text, motion, lead });
  // The conclusion comes when the last step ends and holds for its characters / 16.5 + 1 s; DUR = FADE + 0.7
  function timing(end, conclusion) {
    const FADE = r2(end + plain(conclusion).join(" ").length / CPS + 1);
    return { END: end, FADE, DUR: r2(FADE + 0.7) };
  }

  function stage(svg, opt) {
    const fade = opt && opt.fade != null ? opt.fade : 1e9;
    const add = (tag, a, parent) => { const e = document.createElementNS(NS, tag); for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]); (parent || svg).appendChild(e); return e; };
    const g = (parent, a) => add("g", a || {}, parent);
    const at = (x, y, k, parent) => g(parent, { transform: `translate(${x} ${y}) scale(${k || 1})` });
    const rr = (x, y, w, h, r) => `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y} Z`;
    // text: o.size, o.w, o.fill, o.anchor, o.font; letter and word spacing in em, o.st the width axis (Archivo 62–125 %)
    const tx = (x, y, str, o, parent) => {
      o = o || {};
      const size = o.size || 26;
      const e = add("text", { x, y, "font-size": size, "font-weight": o.w || 700, fill: o.fill || C.ink, "text-anchor": o.anchor, "font-family": o.font || SANS }, parent);
      const css = [];
      if (o.ls != null) css.push(`letter-spacing:${r2(o.ls * size)}px`);
      if (o.ws != null) css.push(`word-spacing:${r2(o.ws * size)}px`);
      if (o.st != null) css.push(`font-stretch:${o.st}%`);
      if (o.tnum) css.push('font-feature-settings:"tnum" 1');
      if (css.length) e.setAttribute("style", css.join(";"));
      e.textContent = str;
      return e;
    };
    const solid = (d, fill, parent) => add("path", { d, fill }, parent);
    const stroke = (d, color, sw, parent, o) => add("path", { d, fill: "none", stroke: color, "stroke-width": sw, "stroke-linecap": "round", "stroke-linejoin": "round", "stroke-dasharray": o && o.dash }, parent);

    // ---- time
    const acts = [];
    const clamp = (v) => Math.max(0, Math.min(1, v));
    const prog = (t, from, dur) => (dur > 0 ? clamp((t - from) / dur) : t >= from ? 1 : 0);
    const eio = (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
    const back = (u) => 1 + 2.70158 * Math.pow(u - 1, 3) + 1.70158 * Math.pow(u - 1, 2);
    const alpha = (el, a, keep) => { el.style.display = a > 0.004 || keep ? "" : "none"; el.style.opacity = a > 0.996 ? "" : a.toFixed(2); };
    // visible inside the windows [from, to, fadeIn, fadeOut]; a window without to lasts until the fade and leaves with
    // it in 0.35 s. With o.except the element is visible outside the windows; o.keep leaves it laid out while hidden.
    const showW = (el, wins, o) => {
      o = o || {};
      acts.push((t) => {
        let a = 0;
        for (const w of wins) {
          let [from, to, fi = 0.2, fo = 0.2] = w;
          if (to == null) { to = fade; if (w[3] == null) fo = 0.35; }
          a = Math.max(a, Math.min(prog(t, from, fi), 1 - prog(t, to, fo)));
        }
        alpha(el, o.except ? 1 - a : a, o.keep);
      });
      return el;
    };
    const show = (el, from, to, o) => showW(el, [[from, to, o && o.in, o && o.out]], o);
    // a part's resting state that the lesson replaces comes back with this window, so the frame after the fade = frame 0
    const BACK = [fade, 1e9, 0.35, 0];
    // a resting state: seen from frame 0 until from, back with the fade
    const rest = (el, from, out) => showW(el, [[-1, from, 0, out == null ? 0.2 : out], BACK]);
    // bounce: scale 0 → 1.1 → 1 around (cx, cy)
    const pop = (el, cx, cy, from, dur) => {
      acts.push((t) => { const u = prog(t, from, dur || 0.25); el.setAttribute("transform", u < 1 ? `translate(${cx} ${cy}) scale(${Math.max(0.01, back(u)).toFixed(3)}) translate(${-cx} ${-cy})` : ""); });
      return el;
    };
    // an object that pops in at from and leaves at to; build draws it into the given group
    const enter = (cx, cy, from, to, build, parent, out) => {
      const outer = g(parent), inner = g(outer);
      build(inner);
      show(outer, from, to, { in: 0, out: out == null ? (to == null ? 0.35 : 0.2) : out });
      pop(inner, cx, cy, from);
      return outer;
    };
    // a stroke that draws itself
    const draw = (path, from, dur) => {
      path.setAttribute("pathLength", 1); path.setAttribute("stroke-dasharray", "1 1");
      acts.push((t) => path.setAttribute("stroke-dashoffset", (1 - eio(prog(t, from, dur))).toFixed(3)));
      return path;
    };
    const fontsIn = () => document.fonts.check(`700 40px ${SANS}`) && document.fonts.check(`500 26px "${MONO}"`);
    // lines of one block shrink together to maxW, once the fonts are in
    const fit = (els, maxW) => {
      let done = false;
      acts.push(() => {
        if (done || !fontsIn()) return;
        const w = Math.max(...els.map((e) => e.getComputedTextLength()));
        if (!w) return;
        if (w > maxW) els.forEach((e) => e.setAttribute("font-size", (+e.getAttribute("font-size") * maxW / w).toFixed(1)));
        done = true;
      });
      return els;
    };
    // an invisible rect that changes on every frame forces a full repaint: a partial one alternates two antialiasing
    // variants on a still frame, and gifpack cannot merge the pause
    const repaint = add("rect", { width: "100%", height: "100%", fill: "none", "fill-opacity": 0, "pointer-events": "none", "data-role": "repaint" });
    acts.push((t) => repaint.setAttribute("fill", `rgb(${Math.round(t * 1000) % 256},0,0)`));
    const render = (t) => { for (const a of acts) a(t); };

    // ---- frame: paper, headline and subtitle, the top rule with its ticks, the column hairlines, the band rule, the
    // signature and the series; then the layers links → parts → over → caps
    const L = {};
    function chrome(title, o) {
      o = o || {};
      add("rect", { width: W, height: H, fill: C.paper });
      const lines = plain(title);
      if (lines.length > 1) throw new Error("title: one line in this look");
      const r = { series: series(o.series) };
      // the subtitle takes the columns right of x 704; without one the headline may run across the frame
      r.title = fit([tx(54, 141, lines[0], { size: 140, w: 800, ls: -0.055 })], o.sub ? 640 : 960);
      r.title[0].setAttribute("data-role", "title");
      // the subtitle stands in two lines on the right of the headline
      if (o.sub) {
        // two balanced lines; on a tie the first is the shorter
        const words = o.sub.split(" ");
        let parts = [o.sub, ""];
        for (let k = 1; k < words.length; k++) {
          const a = words.slice(0, k).join(" "), b = words.slice(k).join(" ");
          if (Math.max(a.length, b.length) < Math.max(parts[0].length, parts[1].length) || (Math.max(a.length, b.length) === Math.max(parts[0].length, parts[1].length) && a.length < parts[0].length)) parts = [a, b];
        }
        r.sub = fit(parts.map((s, k) => tx(716, 103 + 39 * k, s, { size: 34, w: 500, ls: -0.012 })), 304);
        r.sub.forEach((n) => n.setAttribute("data-role", "subtitle"));
      }
      const hair = g(null, { stroke: C.ink, "stroke-opacity": 0.2, "stroke-width": 1.5 });
      for (const [x1, y1, x2, y2] of [[376, 186, 376, 1100], [704, 186, 704, 1100], [60, 610, 1020, 610]]) add("line", { x1, y1, x2, y2 }, hair);
      add("rect", { x: 60, y: 172, width: 960, height: 5, fill: C.ink });
      add("rect", { x: 60, y: 1104, width: 960, height: 5, fill: C.ink });
      const ticks = g(null, { stroke: C.ink, "stroke-width": 2 });
      for (let x = 142; x <= 962; x += 82) add("line", { x1: x, y1: 177, x2: x, y2: 185 }, ticks);
      if (o.sign) r.sign = tx(60, 1308, o.sign, { size: 26, w: 600, ls: -0.01 });
      L.links = g(); L.parts = g(); L.over = g(); L.caps = g();
      return r;
    }
    // "7/30": "Day 7 of 30" in mono at the bottom right, across from the signature
    function series(str) {
      if (!str) return undefined;
      const m = /^(\d+)\s*\/\s*(\d+)$/.exec(str);
      if (!m) throw new Error(`series: expected "day/total", e.g. 7/30, got "${str}"`);
      return tx(1020, 1308, `Day ${+m[1]} of ${+m[2]}`, { size: 26, w: 600, font: MONO, ls: -0.02, anchor: "end" });
    }

    // ---- focus: the zones of the current action at full strength, the rest of the scene at DIM; the frame and the
    // band never dim. zone(names, build) wraps what build adds to the scene layers in place, so the drawing order stays
    const DIM = 0.25, SHIFT = 0.35, zones = [], lights = [[-1, null]];
    let zoning = false;
    const zone = (names, build) => {
      if (!L.parts) throw new Error("zone: call chrome first");
      if (zoning) throw new Error("zones do not nest");
      const ls = [L.links, L.parts, L.over], before = ls.map((l) => l.childNodes.length);
      let out;
      zoning = true;
      try { out = build(); } finally { zoning = false; }
      ls.forEach((l, k) => {
        const fresh = [...l.childNodes].slice(before[k]);
        if (!fresh.length) return;
        const w = g(l);
        fresh.forEach((n) => w.appendChild(n));
        zones.push([w, [].concat(names)]);
      });
      return out;
    };
    // focus(t, names…) moves the light to those zones in SHIFT s; without names the whole scene is lit. Frame 0 is lit,
    // and the conclusion lights the scene by itself
    const focus = (t, ...names) => {
      for (const n of names) if (!zones.some(([, ns]) => ns.includes(n))) throw new Error(`focus: no zone "${n}"`);
      if (t <= 0 && names.length) throw new Error("focus: frame 0 shows the whole scene");
      const near = lights.find(([u]) => u >= 0 && Math.abs(u - t) < SHIFT - 1e-6);
      if (near) throw new Error(`focus at ${t}: the light moves at most once in ${SHIFT} s, it moves at ${near[0]} too`);
      lights.push([t, names.length ? names : null]);
      lights.sort((p, q) => p[0] - q[0]);
    };
    const level = (lit, names) => (!lit || names.some((n) => lit.includes(n)) ? 1 : DIM);
    acts.push((t) => {
      let i = 0;
      while (i + 1 < lights.length && lights[i + 1][0] <= t) i++;
      const cur = lights[i][1], prev = i ? lights[i - 1][1] : null, u = eio(prog(t, lights[i][0], SHIFT));
      for (const [w, names] of zones) {
        const v0 = level(prev, names), v = v0 + (level(cur, names) - v0) * u;
        const str = v > 0.999 ? "1" : v.toFixed(3);
        if (w.getAttribute("opacity") !== str) w.setAttribute("opacity", str);
      }
    });

    // ---- part labels: an optional mono index ("01", or null) and a condensed name; a mono note under it
    const label = (x, y, idx, name, size, parent) => {
      const q = g(parent || L.parts);
      if (idx) tx(x, y, idx, { size: 26, w: 600, font: MONO, ls: -0.02 }, q);
      tx(idx ? x + 40 : x, y, name, { size: size || 36, w: 700, ls: -0.02, st: 80 }, q);
      return q;
    };
    const note = (x, y, str, parent) => tx(x, y, str, { size: 26, w: 500, font: MONO, ls: -0.04 }, parent || L.parts);

    // ---- links: thin ink wires; a request on its way is a dot along the wire's points
    const wire = (d, parent, o) => stroke(d, (o && o.color) || C.ink, (o && o.sw) || 3, parent || L.links, o);
    const packet = (pts, from, dur, parent) => {
      const c = add("circle", { r: 9, fill: C.ink, stroke: C.paper, "stroke-width": 4 }, parent || L.over);
      const segs = [];
      let total = 0;
      for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(d); total += d; }
      dur = dur || 0.5;
      acts.push((t) => {
        const on = t > from && t < from + dur;
        c.style.display = on ? "" : "none";
        // placed even while hidden, so the frame does not depend on the seek order
        let d = eio(prog(t, from, dur)) * total, i = 0;
        while (i < segs.length - 1 && d > segs[i]) { d -= segs[i]; i++; }
        const k = segs[i] ? Math.min(1, d / segs[i]) : 0, [ax, ay] = pts[i], [bx, by] = pts[i + 1];
        c.setAttribute("cx", (ax + (bx - ax) * k).toFixed(1)); c.setAttribute("cy", (ay + (by - ay) * k).toFixed(1));
      });
      return c;
    };
    // a tap on a screen: a ring that grows and fades in 0.5 s
    const tap = (cx, cy, from, parent) => {
      const c = add("circle", { cx, cy, fill: "none", stroke: C.ink, "stroke-width": 5 }, parent || L.over);
      acts.push((t) => { const u = prog(t, from, 0.5); c.style.display = u > 0 && u < 1 ? "" : "none"; c.setAttribute("r", (12 + 34 * u).toFixed(1)); c.style.opacity = (1 - u).toFixed(2); });
      return c;
    };

    // ---- chips: a request is outlined, a reply filled with ink; the triangle points where it goes. (x, y) is the
    // top left corner, 44 high; an idle chip (o.idle) has a dashed grey outline and no triangle
    const CH = 14.3;
    const chipW = (label, o) => (o && o.idle ? 36 : 60) + label.length * CH;
    const chip = (x, y, label, o, from, to, out, parent) => {
      o = o || {};
      const w = chipW(label, o);
      return enter(x + w / 2, y + 22, from, to, (q) => {
        add("path", { d: rr(x + 1.5, y + 1.5, w - 3, 41, 9), fill: o.reply ? C.ink : C.paper, stroke: o.idle ? C.grey : C.ink, "stroke-width": 3, "stroke-dasharray": o.idle ? "6 5" : null }, q);
        const fg = o.reply ? C.paper : C.ink;
        if (!o.idle) {
          const tx0 = x + 13, ty = y + 15;
          const d = o.dir === "up" ? `M${tx0 + 8} ${ty + 2} L${tx0 + 14} ${ty + 12} H${tx0 + 2} Z` : `M${tx0 + 8} ${ty + 12} L${tx0 + 14} ${ty + 2} H${tx0 + 2} Z`;
          add("path", { d, fill: fg, stroke: fg, "stroke-width": 2, "stroke-linejoin": "round" }, q);
        }
        tx(x + (o.idle ? 13 : 37), y + 31, label, { size: 26, w: 500, font: MONO, ls: -0.05, fill: fg }, q);
      }, parent || L.over, out);
    };
    // an outline that draws itself around what a line of text is about
    const ring = (x, y, w, h, from, to, out, parent) => showW(draw(stroke(rr(x, y, w, h, Math.min(h / 2, 30)), C.ink, 5, parent || L.over), from, 0.4), [[from, to, 0, out == null ? (to == null ? 0.35 : 0.2) : out]]);

    // ---- drawings, at the frame's coordinates
    // a shop or any service: an awning over a server, 140 × 136 from (x, y)
    const shop = (x, y, parent) => {
      const q = at(x, y, 1, parent || L.parts);
      solid(rr(0, 0, 140, 16, 8), C.ink, q);
      for (let i = 0; i < 4; i++) solid(`M${35 * i} 16 h35 a17.5 17.5 0 0 1 -35 0 Z`, C.ink, q);
      solid(rr(8, 42, 124, 94, 18), C.ink, q);
      for (const yy of [64, 98]) { solid(rr(24, yy, 66, 13, 6.5), C.paper, q); add("circle", { cx: 110, cy: yy + 6.5, r: 6.5, fill: C.paper }, q); }
      return q;
    };
    // a stopwatch around (cx, cy): crown, ring, face, ticks. limit (the red face) and ringing are drawn on: give them a
    // window with show(); hand(parent) draws a hand the lesson turns
    const stopwatch = (cx, cy, parent) => {
      const q = g(parent || L.parts);
      solid(rr(cx - 17, cy - 96, 34, 16, 6), C.ink, q);
      solid(rr(cx - 6, cy - 86, 12, 20, 3), C.ink, q);
      add("rect", { x: cx + 35, y: cy - 62, width: 22, height: 14, rx: 5, fill: C.ink, transform: `rotate(45 ${cx + 46} ${cy - 55})` }, q);
      add("circle", { cx, cy, r: 58, fill: C.ink }, q);
      add("circle", { cx, cy, r: 45, fill: C.screen }, q);
      const ticks = (color, parent2) => { const t = g(parent2, { stroke: color, "stroke-width": 5, "stroke-linecap": "round" }); for (const [a, b, c, d] of [[0, -38, 0, -29], [38, 0, 29, 0], [0, 38, 0, 29], [-38, 0, -29, 0]]) add("line", { x1: cx + a, y1: cy + b, x2: cx + c, y2: cy + d }, t); return t; };
      ticks(C.ink, q);
      // the limit: the face goes red with light ticks, and the watch rings
      const limit = g(q);
      add("circle", { cx, cy, r: 45, fill: C.red }, limit);
      ticks(C.paper, limit);
      const ringing = g(q, { stroke: C.ink, "stroke-width": 7, "stroke-linecap": "round" });
      add("line", { x1: cx - 46, y1: cy - 55, x2: cx - 55, y2: cy - 66 }, ringing);
      add("line", { x1: cx - 67, y1: cy - 24, x2: cx - 80, y2: cy - 29 }, ringing);
      const hand = (parent2) => { const h = g(parent2 || q); add("line", { x1: cx, y1: cy, x2: cx, y2: cy - 35, stroke: C.ink, "stroke-width": 9, "stroke-linecap": "round" }, h); add("circle", { cx, cy, r: 10, fill: C.ink }, h); return h; };
      return { group: q, limit, ringing, hand };
    };
    // a tag tied to (hx, hy) with a string: a flag with a hole, its text in mono; returns the group
    const tag = (x, y, label, fill, color, hx, hy, parent) => {
      const q = g(parent || L.parts);
      const w = label.length * 15.08 + 55;
      add("path", { d: `M${x + 18} ${y} H${x + w - 12} Q${x + w} ${y} ${x + w} ${y + 12} V${y + 32} Q${x + w} ${y + 44} ${x + w - 12} ${y + 44} H${x + 18} L${x} ${y + 26} Q${x - 2} ${y + 22} ${x} ${y + 18} Z`, fill, stroke: fill, "stroke-width": 6, "stroke-linejoin": "round" }, q);
      add("circle", { cx: x + 16, cy: y + 22, r: 6.5, fill: C.paper }, q);
      tx(x + 36, y + 31, label, { size: 26, w: 600, font: MONO, ls: -0.02, fill: color }, q);
      return q;
    };
    const tagString = (x, y, hx, hy, parent) => stroke(`M${x + 12} ${y + 22} C ${x - 28} ${y + 24}, ${hx + 18} ${y + 66}, ${hx} ${hy}`, C.ink, 2.5, parent || L.parts);
    // a phone 240 × 414 from (x, y); the screen (x + 11, y + 11, 218 × 392) holds what the lesson draws
    const phone = (x, y, parent) => {
      const q = g(parent || L.parts);
      solid(rr(x, y, 240, 414, 40), C.ink, q);
      solid(rr(x + 11, y + 11, 218, 392, 30), C.screen, q);
      solid(rr(x + 92, y + 23, 56, 14, 7), C.ink, q);
      solid(rr(x + 90, y + 384, 60, 6, 3), C.ink, q);
      return q;
    };
    // a catalog or any store of records: a cabinet of four drawers, 250 × 240 from (x, y)
    const cabinet = (x, y, parent) => {
      const q = g(parent || L.parts);
      solid(rr(x, y, 250, 240, 28), C.ink, q);
      for (const [dx, dy] of [[20, 20], [132, 20], [20, 127], [132, 127]]) { solid(rr(x + dx, y + dy, 98, 93, 12), C.paper, q); solid(rr(x + dx + 29, y + dy + 20, 40, 11, 5.5), C.ink, q); }
      return q;
    };
    // a shelf of suggestions with a heart (recommendations), 240 × 230 from (x, y), in one color
    const shelf = (x, y, color, parent) => {
      const q = g(parent || L.parts);
      add("path", { d: rr(x, y, 240, 230, 26), fill: C.paper, stroke: color, "stroke-width": 10 }, q);
      solid(rr(x + 27, y + 29, 54, 72, 10), color, q);
      solid(rr(x + 159, y + 29, 54, 72, 10), color, q);
      solid(rr(x + 27, y + 129, 186, 14, 7), color, q);
      solid(rr(x + 27, y + 159, 120, 14, 7), color, q);
      add("path", { d: `M${x + 120} ${y + 91} l-25 -25 a14.5 14.5 0 0 1 25 -17 a14.5 14.5 0 0 1 25 17 Z`, fill: color, stroke: color, "stroke-width": 4, "stroke-linejoin": "round" }, q);
      return q;
    };
    // a small stopwatch for a person's wait, 26 wide, its center at (cx, cy)
    const watch = (cx, cy, color, parent) => {
      const q = g(parent);
      add("rect", { x: cx - 6, y: cy - 20, width: 12, height: 6, rx: 2, fill: color }, q);
      add("circle", { cx, cy, r: 13, fill: "none", stroke: color, "stroke-width": 4.5 }, q);
      add("line", { x1: cx, y1: cy, x2: cx, y2: cy - 8, stroke: color, "stroke-width": 4, "stroke-linecap": "round" }, q);
      return q;
    };
    // a Lucide icon (assets/kit/icons.js) in clean strokes: size is its width, o.sw the stroke in the frame; without a
    // parent it goes into the parts layer like any drawing, so its zone can dim it
    const icon = (name, x, y, size, o, parent) => {
      const shapes = global.ICONS && global.ICONS[name];
      if (!shapes) throw new Error("no such icon: " + name);
      o = o || {};
      const k = size / 24, q = at(x, y, k, parent || L.parts);
      const st = { fill: o.fill || "none", stroke: o.color || C.ink, "stroke-width": +((o.sw || Math.max(4, size * 0.073)) / k).toFixed(3), "stroke-linecap": "round", "stroke-linejoin": "round" };
      const pts = (s) => s.trim().split(/[\s,]+/).join(" ");
      for (const e of shapes) {
        const a = { p: () => ["path", { d: e[1] }], r: () => ["rect", { x: e[1], y: e[2], width: e[3], height: e[4], rx: 2 }], c: () => ["circle", { cx: e[1], cy: e[2], r: e[3] }],
          e: () => ["ellipse", { cx: e[1], cy: e[2], rx: e[3], ry: e[4] }], l: () => ["line", { x1: e[1], y1: e[2], x2: e[3], y2: e[4] }],
          pl: () => ["polyline", { points: pts(e[1]) }], pg: () => ["polygon", { points: pts(e[1]) }] }[e[0]];
        if (!a) throw new Error("unknown shape: " + e[0]);
        const [tg, attrs] = a();
        add(tg, Object.assign(attrs, st), q);
      }
      return q;
    };

    // ---- the hero: one giant number. The lesson sets it by segments: run(from, to, v0, v1) counts, set(at, v) jumps,
    // over(from, to, str) shows a text instead of the number; the latest segment that has started wins. A wider value
    // shrinks to maxW, so "60.0 s" stays in its columns
    const hero = (x, y, maxW, o, parent) => {
      o = o || {};
      const SIZE = o.size || 290, fmt = o.fmt || ((v) => v.toFixed(1) + " s");
      const style = { size: SIZE, w: 800, ls: -0.055, ws: 0.148, fill: o.fill || C.ink, tnum: true };
      const el = tx(x, y, fmt(0), style, parent || L.parts);
      // widths are measured on a twin that is never display:none: a hidden text measures 0
      const meter = tx(x, y, "", style, parent || L.parts);
      meter.setAttribute("opacity", 0);
      const segs = [], overs = [], paints = [], sizes = {};
      const value = (t) => {
        let sg = null;
        for (const s0 of segs) if (t >= s0[0] && (!sg || s0[0] >= sg[0])) sg = s0;
        return sg ? sg[2] + (sg[3] - sg[2]) * prog(t, sg[0], sg[1] - sg[0]) : 0;
      };
      acts.push((t) => {
        const ov = overs.find(([a, b]) => t >= a && t < b);
        const str = ov ? ov[2] : fmt(value(t));
        if (el.textContent !== str) el.textContent = str;
        if (sizes[str] == null) {
          meter.textContent = str;
          const w = meter.getComputedTextLength(), k = w > maxW ? +(SIZE * maxW / w).toFixed(1) : SIZE;
          // emptied again, so the DOM does not keep the last value measured and stays the same in any seek order
          meter.textContent = "";
          if (fontsIn() && w > 0) sizes[str] = k;
          el.setAttribute("font-size", k);
        } else el.setAttribute("font-size", sizes[str]);
        const p = paints.find(([a, b]) => t >= a && t < b);
        el.setAttribute("fill", p ? p[2] : o.fill || C.ink);
      });
      return {
        el, value,
        run: (from, to, v0, v1) => segs.push([from, to, v0, v1]),
        set: (t, v) => segs.push([t, t, v, v]),
        over: (from, to, str) => overs.push([from, to, str]),
        paint: (from, to, color) => paints.push([from, to == null ? 1e9 : to, color]),
      };
    };

    // ---- the band under the bottom rule: one caption at a time, then the fix, the benefits, the conclusion
    const BX = 60, BW = 960;
    const lines = (arr, ys, size, from, to, o) => fit(arr.map((str, k) => showW(tx(BX, ys[k], str, Object.assign({ size, w: 700, ls: -0.025 }, o), L.caps), [[from + 0.3 * k, to, 0.25, 0.2]], { keep: true })), BW);
    // a step caption of one or two lines, from its step's start to the next one's
    const say = (arr, from, to) => {
      if (arr.length > 2) throw new Error("a caption is one or two lines");
      return lines(arr, arr.length === 2 ? [1176, 1235] : [1205], 50, from, to);
    };
    // a heading tab that hangs from the band rule: ink with light text; its width follows the text once the fonts are in
    const tab = (str, from, to) => {
      const q = showW(g(L.caps), [[from, to, 0.25, 0.2]], { keep: true });
      const bg = add("path", { fill: C.ink }, q);
      const t = tx(BX + 16, 1136, str, { size: 28, w: 700, ls: -0.01, fill: C.paper }, q);
      let done = false;
      const shape = (w) => bg.setAttribute("d", `M${BX} 1106 H${BX + w} V1137 Q${BX + w} 1148 ${BX + w - 11} 1148 H${BX + 11} Q${BX} 1148 ${BX} 1137 Z`);
      shape(str.length * 14 + 32);
      acts.push(() => { if (done || !fontsIn()) return; const w = t.getComputedTextLength(); if (w) { shape(Math.round(w + 32)); done = true; } });
      return q;
    };
    const IY = [1201, 1255];
    // the fix: a heading tab, then its lines; items are [[line, line], second], each holds the band until the next
    const fix = (title, from, items, to) => {
      tab(title, from, to);
      items.forEach(([arr, s], k) => {
        const until = k + 1 < items.length ? items[k + 1][1] - 0.05 : to;
        const start = k ? s + 0.15 : s;
        fit(arr.map((str, j) => showW(tx(BX, IY[j], str, { size: 46, w: 700, ls: -0.025 }, L.caps), [[start + 0.25 * j, until, 0.25, 0.15]], { keep: true })), BW);
      });
    };
    // what the technique gives: a heading tab, then a checked line per benefit; items are [text, second]
    const benefits = (title, from, items, to) => {
      tab(title, from, to);
      items.forEach(([str, s], k) => {
        const y = IY[k], q = showW(g(L.caps), [[s, to, 0.3, 0.2]], { keep: true });
        add("circle", { cx: BX + 19, cy: y - 16, r: 19, fill: C.ink }, q);
        stroke(`M${BX + 10} ${y - 16} l6 6 l10 -12`, C.paper, 4.5, q);
        fit([tx(BX + 52, y, str, { size: 46, w: 700, ls: -0.025 }, q)], BW - 52);
      });
    };
    // the conclusion takes the band at from, lights the whole scene and stays until the fade; without from it stands
    // from frame 0 (the key frame)
    const conclusion = (text, from) => {
      const ls = plain(text);
      if (ls.length > 2) throw new Error("conclusion: at most two lines");
      if (from != null) focus(from);
      const ys = ls.length > 1 ? [1186, 1264] : [1222];
      const nodes = ls.map((str, k) => {
        const n = tx(BX - 3, ys[k], str, { size: 80, w: 800, ls: -0.045, ws: 0.12 }, L.caps || svg);
        return from == null ? n : showW(n, [[from + 0.25 + 0.3 * k, fade, 0.3, 0.35]], { keep: true });
      });
      nodes.forEach((n) => n.setAttribute("data-role", "conclusion"));
      fit(nodes, BW);
      if (from != null) report().conclusion = { text: ls.join(" "), at: from, node: nodes[0] };
      return nodes;
    };

    return {
      C, W, H, SANS, MONO, fade, BACK, acts, add, g, at, rr, tx, solid, stroke, prog, eio, show, showW, rest, pop, enter, draw, fit, render,
      chrome, series, layers: L, DIM, SHIFT, zone, focus, label, note, wire, packet, tap, chipW, chip, ring,
      shop, stopwatch, tag, tagString, phone, cabinet, shelf, watch, icon, hero,
      say, tab, fix, benefits, conclusion,
    };
  }

  global.Poster = { C, W, H, SANS, MONO, CPS, pace, step, timing, stage };
})(window);
