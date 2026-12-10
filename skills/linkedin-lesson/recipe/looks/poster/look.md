---
version: 1
name: Poster
description: >
  A printed poster on warm paper: a heavy one-line headline, hairlines that split the frame into
  three columns and two rows, flat ink drawings of the parts, and one giant number as the hero (a
  wait, a count). Requests and replies are mono chips on thin wires; one caption at a time in a band
  under a bold rule. Red only for a limit and a cut. Focus keeps the parts of the current action
  bright and dims the rest of the scene, so the eye knows where to look.
unit: the SVG canvas is the frame itself, viewBox 1080×1350
principle: the parts stand from frame 0 in their columns · one action at a time, the light on it · the hero number tells the outcome · red is a limit or a cut, backed by a word

colors:
  paper: "#F0EDE6 (the frame background, a reply chip's text, a hole in a tag)"
  ink: "#121212 (text, drawings, wires, rules, a reply chip)"
  red: "#E5321F (a limit, a cut, the hero at its limit; never decoration)"
  white: "#FFFFFF (text on a red tag)"
  dim: "#B9B3A7 (a part that stopped answering, a loading screen's spinner)"
  grey: "#8C867A (an idle chip's dashed outline, a skipped block, the z of a hang)"
  wire: "#A39D91 (a cut wire's dashed end)"
  screen: "#FBFAF6 (a phone's screen, a stopwatch face)"
  shade: "#E4DFD3 (placeholders on a screen, pads under drawings)"

typography:
  sans: "Archivo, variable wght 100–900 and width 62–125 % (SIL OFL), assets/kit/fonts — all text but code; `st` sets the width axis"
  mono: "JetBrains Mono, variable wght 100–800 (SIL OFL) — requests, replies, notes, tags, the series"
  floor: "text no smaller than 26 px (notes, chips, tags); captions 50"
  title:      { font: "Archivo 800", size: 140, x: 54, y: 141, tracking: "-0.055 em", note: "one line only; shrinks to 640 wide next to a subtitle, to 960 without one; the preview rejects anything below 70" }
  subtitle:   { font: "Archivo 500", size: 34, x: 716, y: "103 and 142", note: "the question the GIF answers, in two balanced lines right of the headline; shrinks to 304, the preview rejects anything below 28" }
  series:     { font: "JetBrains Mono 600", size: 26, note: "“Day 7 of 30”, right-aligned at (1020, 1308), across from the signature" }
  caption:    { font: "Archivo 700", size: 50, note: "one line at y 1205 or two at 1176 and 1235; lines of one caption shrink together to 960" }
  fix:        { font: "an ink tab with Archivo 700 28 in paper, hanging from the band rule (y 1106–1148); lines Archivo 700 46 at y 1201 and 1255" }
  benefits:   { font: "the same tab; lines Archivo 700 46 at x 112 after an ink check, y 1201 and 1255" }
  conclusion: { font: "Archivo 800", size: 80, tracking: "-0.045 em", note: "one line at y 1222 or two at 1186 and 1264; shrinks to 960, the preview rejects anything below 60" }
  sign:       { font: "Archivo 600", size: 26, x: 60, y: 1308 }
  parts:      { name: "Archivo 700 36 at width 80 % (42 for the main service), an optional mono index 600 26 before it", note: "mono 500 26 under the name", chip: "mono 500 26 in a rounded box 44 high", tag: "mono 600 26 on a flag tied with a string", hero: "Archivo 800 290, tabular figures, shrinks to its width" }

strokes:
  wire: "ink 3, round ends; a cut wire's end is dashed in wire color, the cut a red bar 12 wide"
  chips: "outline 3, radius 9; a request outlined on paper, a reply filled with ink, an idle chip dashed grey"
  marks: "ring 5 (draws itself around a part), tap 5 (a ring that grows and fades)"
  corners: "every shape is rounded: rr() draws quadratic corners"

spacing:
  header: "title y 141, subtitle x 716 y 103 / 142, top rule y 172–177 (x 60–1020) with ticks every 82 from x 142"
  grid: "hairlines at x 376 and 704 (y 186–1100) and at y 610 (x 60–1020): three columns x 60–376, 376–704, 704–1020; two rows y 186–610 and 610–1100"
  columns: "the service top left (label y 241, note y 282, drawing from (60, 330)); the hero across the middle and right columns (x 375, baseline 464, width 645) with its stopwatch at (302, 408) and a tag at (392, 192); the person bottom left (phone 240×414 at (60, 626), name y 1084); two parts bottom middle and right (drawings from y 724, labels y 1034, notes y 1082)"
  links: "wires leave the service at y 466 and run down to the parts at y 724; request chips at y 500, replies at y 552, each in its own column"
  band: "the band rule y 1104–1109; captions, fix, benefits and conclusion y 1106–1270; signature and series y 1308"

skeletons: "DUR / FADE: columns 33.04 / 32.34 (why a page needs a timeout)"
---

## Overview

A poster that explains one number. The headline and the question stand from frame 0; under the top
rule the frame is a grid of three columns and two rows, and every part has its cell: the service and
its giant number on top, the person and the parts the service calls below. The GIF walks the
request's path one action at a time, and focus keeps that action bright while the rest of the scene
dims, so the viewer always knows where to look. The hero number shows the outcome; the band under the
bottom rule holds one caption at a time, then the fix, the benefits and the conclusion. The sample
frame is the skill's `examples/timeouts/frame.png`.

## The Frame

The SVG `viewBox="0 0 1080 1350"` is the frame itself: coordinates are frame pixels. Top to bottom:
the headline (y 141) with the subtitle on its right, the top rule (y 172), the grid of parts
(y 186–1100), the band rule (y 1104), the band (y 1106–1270), the signature and the series (y 1308).
Text starts at x 54–60 and ends by x 1020.

## Layouts

One layout, **columns** (`layouts/columns.html`): the parts in the cells of the grid, wires between
them, the hero number on top, the band under the bottom rule. Poster suits a lesson around one number
the viewer can feel: a wait, a count, a size.

- **“why”** — the skeleton is this flow. A usual day walks the path once; the failure plays on the
  parts and the hero number; its outcome comes at once as the result (`60.0 s`). The fix is the fix
  list in the band (`s.fix`) and a visible change of the mechanism on the scene (the tag `no limit`
  becomes `timeout: 0.3 s`); the replay runs the same scenario with the fix. Benefits, if the lesson
  has them, take the band (`s.benefits`), each outlined on the scene (`s.ring`) before its line.
- **“how it works”** — the parts in order along the request's path; the hero holds the quantity the
  mechanism changes.
- **“how they differ”** — the middle and right columns are the two sides, compared one axis at a
  time with the light on the side being read. Without one number to compare, Cards fits better.

Zones for the lesson card:

- **Parts** — what stands from frame 0 in its cell: names, notes, drawings, wires, the stopwatch and
  its tag. A part hidden during the lesson comes back with the `BACK` window. Each part is a focus
  zone (`s.zone`), and so is each wire the light lights alone.
- **Hero** — the giant number: it rests at its start value, counts or jumps during the lesson, and
  crossfades back with the fade.
- **States and chips** — what a step changes: a chip on a wire, a dot on its way, a tap, a ring, a
  pale part, a cut. Each goes into the zone of the part or wire it belongs to, and leaves when its
  action is over or at the fade.
- **Band** — one caption per step (`s.say`), then the fix, the benefits and the conclusion. It never
  dims.

## Focus

The light follows the caption. In each action, only the zones of that action stay at full strength;
the rest of the scene dims to 25 % (`s.DIM`) and stays readable. The title, the caption band, the
signature and the series never dim: they are outside the zones. Frame 0 shows the whole scene lit,
and the conclusion lights it again by itself, so the loop returns to frame 0 without a seam.

- One focus per action, set as the action starts: `s.focus(t, "ben")` for the tap,
  `s.focus(t, "linkBen")` for the request on its wire, the parts the request reaches, then the
  replies, the number, the page. In a step with several actions the light moves with each one, about
  1 s apart (0.8 s of action and a 0.2 s gap).
- The cause stays lit with its effect: while the scissors cut the wait and the page comes, the clock
  that fired stays lit, so the red reads as the reason, not as a new event.
- While a caption is read, the light rests on the step's result.
- A focus change takes 0.35 s (`s.SHIFT`), so it moves no more than three times a second; the engine
  throws on two changes closer than that. No new color and no blinking outlines: the light is the
  only highlight.

## Text

Archivo carries all text but code; JetBrains Mono carries requests, replies, notes, tags and the
series. Sizes are in the front matter; captions at 50 read on a phone at 400 px. There is no accent:
`*asterisks*` in a title or conclusion are dropped. The title is one line, with a subtitle or
without one.

A request is a chip outlined in ink on paper, a reply a chip filled with ink; the triangle points
where it goes. A part that stops answering turns pale with an idle chip (`no reply`) next to it. A
limit is a tag tied to the stopwatch with a string: ink `no limit` before the fix, red
`timeout: 0.3 s` after it. The hero number counts while a wait runs and turns red when it reaches
the limit; the outcome of the failure comes at once as the result. A person's own wait stands next
to their name with a small stopwatch (`0.1 s`, `still loading`).

## Composition Rules

Each part keeps its cell from start to end; a step changes what is in the cell, it does not move the
part. One action at a time along the request's path: the tap, the request on its wire, the parts it
reaches, the replies, the number, the result. Each action is about 0.8 s with a 0.2 s gap: a chip
pops in, a dot runs its wire, the light moves with it. A replay walks the same path and may put
several actions under one caption. Red is backed by a word: the red number stands under the red tag
`timeout: 0.3 s`, the red bar is where the scissors cut.

The fade: everything the lesson adds has a window that ends at the fade; a window without its end
(`[from]`, or a chip, ring or `enter` without `to`) lasts until the fade and leaves in 0.35 s with
the conclusion. What stands from frame 0 never fades, so the frame after the fade equals frame 0. A
part the lesson replaces (the resting number, the ink tag) comes back with `BACK` (`s.rest`).

## Building

In the skeleton (`layouts/columns.html`) replace the texts in `T`, the parts and the steps with the
card's; keep `@font-face`, `data-composition-id="lesson"` and the tail with the timeline. In order:

- `K.pace([K.step(text, motion, lead), …], 0.2, 16.5)` — the steps; `bin/pace.mjs` reads them. A
  step with several actions gives its whole motion (about 1 s per action) as `motion`;
- `K.timing(lastStep.end, T.end)` gives `END`, `FADE` and `DUR`; `DUR` goes into `data-duration`
  of `index.html` (`pace.mjs` prints it);
- `K.stage(svg, { fade: FADE })` gives the drawing context `s`;
- `s.chrome(T.title, { sub, series: "7/30", sign })` — the paper, headline, subtitle, rules, grid,
  signature and series, then the layers `links`, `parts`, `over`, `caps` (`s.layers`) in this order:
  wires lie under the parts, chips and marks over them, the band on top;
- the parts, each inside `s.zone(name, () => …)`, then the steps in time order with `s.focus` at
  each action, then `s.conclusion(T.end, END)`.

Do not measure widths in the composition: the captions, fix and benefits lines, title, subtitle,
conclusion and hero shrink by themselves; wrap a name or note that may not fit in
`s.fit([node], width)`. Check every step on a snapshot: nothing may cover a name, a chip must stay in
its column, and the lit zones must be the ones the caption talks about.

## Engine

The global `Poster` from `assets/kit/poster.js`: `C` (palette), `SANS`, `MONO`, `CPS`, `pace`,
`step`, `timing`, `stage(svg, { fade })`. The context `s` that `stage` returns:

- time: `show(el, from, to, { in, out, keep })`, `showW(el, [[from, to, in, out], …], { except,
  keep })` (windows read at render time), `rest(el, from, out)` (a resting state that comes back
  with the fade), `pop`, `enter(cx, cy, from, to, build, parent, out)`, `draw(path, from, dur)`,
  `packet(points, from, dur)`, `tap(cx, cy, from)`, `fit`, `prog`, `eio`, `acts`, `render`, `BACK`;
- shapes: `add`, `g`, `at`, `rr`, `tx(x, y, str, { size, w, fill, anchor, font, ls, ws, st, tnum })`,
  `solid`, `stroke`;
- frame: `chrome`, `series`, `layers`;
- focus: `zone(names, build)` wraps what `build` adds to `links`, `parts` and `over` into a group
  the light can dim, in place (zones do not nest; one name or several, a wire shared by two paths
  takes both); `focus(t, …names)` moves the light there, without names lights the whole scene;
  `DIM`, `SHIFT`;
- parts and links: `label(x, y, index, name, size)`, `note(x, y, text)`, `wire(d, parent, { color,
  sw, dash })`;
- chips and marks: `chip(x, y, label, { reply, dir, idle }, from, to, out)` from its top left corner,
  `chipW`, `ring(x, y, w, h, from, to, out)`, `tag(x, y, label, fill, color, hx, hy)`,
  `tagString(x, y, hx, hy)`;
- drawings: `shop(x, y)` (a service, 140×136), `cabinet(x, y)` (a catalog or store, 250×240),
  `shelf(x, y, color)` (recommendations, 240×230), `phone(x, y)` (240×414, the lesson draws the
  screen), `stopwatch(cx, cy)` → `{ group, limit, ringing, hand }`, `watch(cx, cy, color)`,
  `icon(name, x, y, size, { color, sw, fill }, parent)` — a Lucide icon from `assets/kit/icons.js` in
  clean strokes, drawn into `parts` unless a parent is given, so its zone dims it;
- the hero `hero(x, y, maxW, { size, fmt, fill })`: `run(from, to, v0, v1)` counts, `set(t, v)`
  jumps, `over(from, to, text)` shows a text instead, `paint(from, to, color)`, `value(t)`, `el`;
- the band: `say(lines, from, to)`, `tab(heading, from, to)`, `fix(heading, from, [[lines, at], …],
  to)`, `benefits(heading, from, [[line, at], …], to)`, `conclusion(text, at)` (it also lights the
  scene).

## Known Gaps

Tested with hyperframes 0.9.19: the `columns` skeleton renders at 15 fps to 496 frames, after
gifpack 278 frames and 3.30 MB; the seam matches byte for byte. That is 8.4 frames a second after
gifpack against 4.6 in the Cards skeleton: every move of the light is 0.35 s of changing frames. At
this rate a lesson of about 60 s comes near 500 frames at 15 fps and renders lower by the formula in
`render.budget`. `check` gives the same expected warnings as any look (`frame.md`). A dimmed zone is
a group with an `opacity` attribute: a lesson that sets `opacity` on its own groups inside a zone
multiplies with it.
