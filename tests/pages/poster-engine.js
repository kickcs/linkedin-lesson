// Poster engine checks; done() is the last call
(async () => {
  const K = window.Poster;
  await Promise.all([`800 140px ${K.SANS}`, `700 40px ${K.SANS}`, `500 34px ${K.SANS}`, `500 26px "${K.MONO}"`].map((f) => document.fonts.load(f)));
  check("fonts loaded", () => ok(document.fonts.check(`800 140px ${K.SANS}`) && document.fonts.check(`500 26px "${K.MONO}"`)));
  const NS = "http://www.w3.org/2000/svg";
  function fresh(build, o) {
    o = o || {};
    const svg = document.createElementNS(NS, "svg");
    for (const [k, v] of Object.entries({ viewBox: "0 0 1080 1350", width: 1080, height: 1350 })) svg.setAttribute(k, v);
    document.body.appendChild(svg);
    const s = K.stage(svg, { fade: 10 });
    const made = s.chrome(o.title || "Timeouts", o.chrome || { sub: "Why a page waits for a silent service", series: "7/30", sign: "Ann Author" });
    const out = build ? build(s) : null;
    return { s, svg, made, out };
  }
  // parts in two zones, a link, a caption, chips, a dot, a ring, a tap, the hero, focus and the conclusion
  function sample(s) {
    const C = s.C;
    s.zone("svc", () => { s.label(60, 241, null, "Shop service", 42); s.shop(60, 330); });
    s.zone("recs", () => { s.shelf(729, 729, C.ink); s.label(716, 1034, null, "Recommendations"); });
    s.zone("link", () => s.wire("M176 466 V724"));
    const hero = s.zone("svc", () => s.hero(375, 464, 645));
    hero.run(2, 3, 0, 0.3);
    s.say(["Then Recommendations hangs.", "The service waits for it with no limit."], 1, 3);
    s.zone("link", () => { s.chip(440, 500, "GET /item/42", { dir: "down" }, 1.5, 4); s.chip(440, 552, "200 · 0.1 s", { reply: true }, 4.2); s.packet([[176, 466], [176, 724]], 2, 0.5); });
    s.zone("svc", () => s.ring(378, 182, 204, 64, 2.5, 5));
    s.zone("recs", () => s.tap(180, 830, 1));
    s.focus(1, "svc");
    s.focus(2.5, "recs", "link");
    return s.conclusion("Never wait|without a limit.", 6);
  }
  const html = (svg) => svg.innerHTML.replace(/ style=""/g, "");
  // drawn shapes and text that a viewer sees: no hidden ancestor and no zero opacity
  const seen = (svg) => [...svg.querySelectorAll("path, text, rect, circle, line, ellipse, polyline, polygon")].map((e, i) => {
    let a = 1;
    for (let n = e; n && n !== svg; n = n.parentNode) {
      if (n.style.display === "none") return null;
      if (n.style.opacity !== "") a *= +n.style.opacity;
    }
    return a > 0 ? i : null;
  }).filter((i) => i !== null).join(",");
  // the opacity focus gives a zone's wrapper
  const lit = (svg, name) => [...svg.querySelectorAll("g[opacity]")].filter((w) => w.dataset.z === name).map((w) => +w.getAttribute("opacity"));

  check("render(t) does not depend on seek order", () => {
    const { s, svg } = fresh(sample);
    s.render(5);
    const a = html(svg);
    for (const t of [0, 11, 2.5, 7, 0.3, 2.6]) s.render(t);
    s.render(5);
    eq(html(svg), a);
  });
  check("two identical builds give the same frame", () => {
    const a = fresh(sample), b = fresh(sample);
    a.s.render(2.7); b.s.render(2.7);
    eq(html(a.svg), html(b.svg));
  });
  check("what the lesson adds is gone 0.35 s after the fade, what stands from frame 0 stays", () => {
    const { s, svg } = fresh(sample);
    s.render(0);
    const zero = seen(svg);
    s.render(4.5);
    ok(seen(svg) !== zero, "nothing changed in the lesson");
    s.render(10.36);
    eq(seen(svg), zero);
    // the light is back too
    eq([...svg.querySelectorAll("g[opacity]")].filter((w) => w.getAttribute("opacity") !== "1").length, 0, "dimmed after the fade:");
  });
  check("a still frame repaints in full: an invisible rect changes on every frame at 12–30 fps", () => {
    const { s, svg } = fresh(sample);
    const r = svg.querySelector('[data-role="repaint"]');
    ok(r, "the repaint rect is there");
    eq(r.getAttribute("fill-opacity"), "0");
    for (const fps of [12, 13, 14, 15, 16, 17, 20, 24, 25, 30]) for (const t of [0, 3.3, 41.7, 99.9]) {
      s.render(t); const a = r.getAttribute("fill");
      s.render(t + 1 / fps); ok(r.getAttribute("fill") !== a, `same fill at ${t} s and the next frame at ${fps} fps`);
    }
  });
  check("a part hidden in the lesson comes back with BACK", () => {
    const { s, out: el } = fresh((s) => s.showW(s.tx(64, 600, "before", {}, s.layers.parts), [[-1, 2, 0, 0.3], s.BACK]));
    const vis = (t) => { s.render(t); return el.style.display !== "none"; };
    ok(vis(0), "visible at frame 0");
    ok(!vis(5), "hidden in the lesson");
    ok(vis(10.36) && el.style.opacity === "", "back at full opacity after the fade");
  });

  // ---- focus
  const zoned = (build) => fresh((s) => {
    const names = ["a", "b", "c"];
    for (const n of names) s.zone(n, () => s.tx(100, 300, n, {}, s.layers.parts));
    [...s.layers.parts.querySelectorAll(":scope > g")].forEach((w, k) => { w.dataset.z = names[k]; });
    return build(s);
  });
  check("focus: frame 0 is lit; the light moves in 0.35 s; the rest dims to 0.25", () => {
    const { s, svg } = zoned((s) => { s.focus(2, "a"); s.focus(4, "b", "c"); });
    const at = (t) => { s.render(t); return ["a", "b", "c"].map((n) => lit(svg, n)[0]).join(); };
    eq(at(0), "1,1,1");
    eq(at(2.35), "1,0.25,0.25");
    const mid = at(2.17).split(",").map(Number);
    ok(mid[0] === 1 && mid[1] > 0.25 && mid[1] < 1, `halfway ${mid}`);
    eq(at(4.4), "0.25,1,1");
    eq([s.DIM, s.SHIFT].join(), "0.25,0.35");
  });
  check("focus: the conclusion lights the whole scene; the frame and the band never dim", () => {
    const { s, svg, made } = zoned((s) => { s.focus(2, "a"); s.say(["A caption."], 1, 5); return s.conclusion("Never wait.", 5); });
    s.render(3);
    eq(lit(svg, "b")[0], 0.25);
    for (const n of [made.title[0], made.sign, svg.querySelector("text[data-role=conclusion]"), ...s.layers.caps.querySelectorAll("text")]) {
      for (let p = n; p && p !== svg; p = p.parentNode) ok(!p.hasAttribute("opacity") || +p.getAttribute("opacity") === 1, `${n.textContent} under a dimmed group`);
    }
    s.render(5.4);
    eq(["a", "b", "c"].map((n) => lit(svg, n)[0]).join(), "1,1,1");
  });
  check("focus: a zone keeps the drawing order and wraps only what its build adds to the scene layers", () => {
    const { s } = fresh((s) => {
      s.tx(0, 0, "before", {}, s.layers.parts);
      s.zone("x", () => { s.tx(0, 0, "in", {}, s.layers.parts); s.tx(0, 0, "band", {}, s.layers.caps); });
      s.tx(0, 0, "after", {}, s.layers.parts);
    });
    eq([...s.layers.parts.childNodes].map((n) => n.textContent).join(), "before,in,after");
    eq(s.layers.caps.lastChild.textContent, "band");
  });
  check("focus throws on an unknown zone, a change closer than 0.35 s, a lit name at frame 0 and nested zones", () => {
    const errs = [];
    for (const f of [(s) => s.focus(2, "nope"), (s) => { s.focus(2, "a"); s.focus(2.2, "b"); }, (s) => s.focus(0, "a"), (s) => s.zone("x", () => s.zone("y", () => null))]) {
      try { zoned(f); errs.push(null); } catch (e) { errs.push(e.message); }
    }
    ok(/no zone "nope"/.test(errs[0] || ""), `got ${errs[0]}`);
    ok(/at most once in 0.35 s/.test(errs[1] || ""), `got ${errs[1]}`);
    ok(/frame 0/.test(errs[2] || ""), `got ${errs[2]}`);
    ok(/do not nest/.test(errs[3] || ""), `got ${errs[3]}`);
  });

  // ---- frame
  check("chrome: one title line at 140, the subtitle in two lines on the right; two title lines throw", () => {
    const { made } = fresh(null);
    eq(made.title.length, 1);
    eq([+made.title[0].getAttribute("font-size"), +made.title[0].getAttribute("y")].join(), "140,141");
    eq(made.sub.map((n) => `${n.textContent}@${n.getAttribute("x")},${n.getAttribute("y")}`).join("|"), "Why a page waits@716,103|for a silent service@716,142");
    let err = null;
    try { fresh(null, { title: "Two|lines", chrome: {} }); } catch (e) { err = e.message; }
    ok(/one line/.test(err || ""), `got ${err}`);
  });
  check("asterisks are dropped: this look has no accent", () => eq(fresh(null, { title: "Time*outs*" }).made.title[0].textContent, "Timeouts"));
  check("a long title shrinks to 640 next to a subtitle and to 960 without one", () => {
    for (const [o, w] of [[{ sub: "Why one slow bank stops every payment" }, 640], [{}, 960]]) {
      const { s, made } = fresh(null, { title: "Why every short transaction keeps the pool free", chrome: o });
      s.render(0);
      const n = made.title[0];
      ok(+n.getAttribute("font-size") < 140, `font size ${n.getAttribute("font-size")}`);
      ok(n.getComputedTextLength() <= w + 0.5, `width ${n.getComputedTextLength()} > ${w}`);
    }
  });
  check("series: \"Day 7 of 30\" in mono at the bottom right; a series not \"day/total\" throws", () => {
    const { made } = fresh(null);
    eq(`${made.series.textContent}@${made.series.getAttribute("x")},${made.series.getAttribute("y")}`, "Day 7 of 30@1020,1308");
    eq(made.series.getAttribute("font-family"), K.MONO);
    let err = null;
    try { fresh(null, { chrome: { series: "Day 7" } }); } catch (e) { err = e.message; }
    ok(/day\/total/.test(err || ""), `got ${err}`);
  });
  check("a chip is as wide as chipW says, from its corner", () => {
    const { svg } = fresh((s) => s.chip(400, 500, "GET /similar/42", { dir: "down" }, 1));
    const box = svg.querySelector("g g path").getBBox();
    const w = K.stage(document.createElementNS(NS, "svg")).chipW("GET /similar/42");
    ok(Math.abs(box.width + 3 - w) < 0.5 && Math.abs(box.x - 401.5) < 0.5, `box ${box.x} ${box.width}, chipW ${w}`);
  });
  check("an icon is drawn from icons.js in clean strokes; an unknown name throws", () => {
    const { svg } = fresh((s) => s.icon("scissors", 100, 100, 48));
    const shapes = svg.querySelectorAll('g[transform^="translate(100 100)"] > *');
    ok(shapes.length >= 3, `shapes ${shapes.length}`);
    ok([...shapes].every((e) => e.getAttribute("stroke-linecap") === "round" && e.getAttribute("fill") === "none"));
    let err = null;
    try { fresh((s) => s.icon("no-such-icon", 0, 0, 24)); } catch (e) { err = e.message; }
    ok(/no such icon/.test(err || ""), `got ${err}`);
  });
  check("an icon without a parent goes into the parts layer, so its zone dims it", () => {
    const { s, svg } = fresh((s) => { s.zone("bot", () => s.icon("bot", 60, 318, 170)); s.zone("other", () => s.tx(0, 0, "x", {}, s.layers.parts)); s.focus(2, "other"); });
    const icon = svg.querySelector('g[transform^="translate(60 318)"]');
    ok(s.layers.parts.contains(icon), "not in the parts layer");
    s.render(2.4);
    eq(+icon.parentNode.getAttribute("opacity"), 0.25);
  });
  check("the hero counts, jumps and shrinks a wide value to its columns", () => {
    const { s, out: hero } = fresh((s) => { const h = s.hero(375, 464, 645); h.run(1, 2, 0, 1); h.set(3, 60); h.paint(4, null, s.C.red); return h; });
    const at = (t) => { s.render(t); return hero.el.textContent; };
    eq([at(0), at(1.5), at(2.5), at(3.2)].join(), "0.0 s,0.5 s,1.0 s,60.0 s");
    s.render(3.2);
    ok(hero.el.getComputedTextLength() <= 645.5, `width ${hero.el.getComputedTextLength()}`);
    s.render(4.2);
    eq(hero.el.getAttribute("fill"), K.C.red);
  });
  check("a caption is one or two lines; the conclusion one or two", () => {
    eq(fresh((s) => s.say(["a", "b"], 1, 2)).out.map((n) => n.getAttribute("y")).join(), "1176,1235");
    const errs = [];
    for (const f of [(s) => s.say(["a", "b", "c"], 1, 2), (s) => s.conclusion("a|b|c", 1)]) {
      try { fresh(f); errs.push(null); } catch (e) { errs.push(e.message); }
    }
    ok(errs.every(Boolean), `did not throw: ${errs}`);
    eq(fresh((s) => s.conclusion("Never wait|without a limit.", 1)).out.map((n) => n.getAttribute("y")).join(), "1186,1264");
  });
  check("the conclusion reports its text, second and node to LessonPace; the key frame does not", () => {
    window.LessonPace = { calls: [], conclusion: null };
    fresh((s) => s.conclusion("Never wait."));
    eq(window.LessonPace.conclusion, null);
    const { out } = fresh((s) => s.conclusion("Never *wait*|without a limit.", 6));
    const c = window.LessonPace.conclusion;
    eq(`${c.text}@${c.at}`, "Never wait without a limit.@6");
    ok(c.node === out[0], "node is the first line");
  });
  check("the conclusion stays until the fade and is gone 0.35 s after it", () => {
    const { s, out } = fresh(sample);
    s.render(9.99);
    ok(out[0].style.display === "" && out[0].style.opacity === "", "full at the fade");
    s.render(10.36);
    eq(+out[0].style.opacity, 0);
  });
  check("pace: the next step comes max(lead + characters / 16.5, motion + 0.5) later; DUR = FADE + 0.7", () => {
    window.LessonPace = { calls: [], conclusion: null };
    const r = K.pace([K.step(["a".repeat(33)], 0.5, 0.1), K.step(["b"], 2, 0)], 0.2, 16.5);
    eq(r.map((x) => `${x.at.toFixed(2)}-${x.end.toFixed(2)}/${x.chars}`).join(), "0.20-2.30/33,2.30-4.80/1");
    ok(window.LessonPace.calls[0] === r, "the steps are reported");
    // "Never wait without a limit." is 27 characters: FADE 4.8 + 27 / 16.5 + 1
    const tm = K.timing(4.8, "Never *wait*|without a limit.");
    eq(`${tm.END} ${tm.FADE} ${tm.DUR}`, "4.8 7.44 8.14");
  });
  done();
})();
