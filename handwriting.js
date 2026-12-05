/* Shared handwriting engine.
   Turns typed text into the person's own written letters (from alphabet.html).
   Characters they have not written yet fall back to the Caveat font. */
(function () {
  const KEY = 'hwbook-alphabet-v1';
  // Layout, in em of the block's font size
  const CAP = 0.62;    // height of a tall letter (tall line to baseline)
  const LINE = 1.02;   // line height, matches the block's line-height
  const BASE = 0.78;   // baseline position from the top of the line
  const STROKE = 0.06; // pen width, in tall-letter units
  const NS = 'http://www.w3.org/2000/svg';
  let alphabet = null;

  // Seeded random so the same text always looks the same (no flicker while typing)
  function rand(seed) {
    let t = seed + 0x6D2B79F5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function load() {
    try {
      const a = JSON.parse(localStorage.getItem(KEY));
      return a && a.glyphs ? a : null;
    } catch (e) { return null; }
  }
  function save(a) { localStorage.setItem(KEY, JSON.stringify(a)); alphabet = a; }
  function reload() { alphabet = load(); return alphabet; }
  function hasGlyphs(a) { return !!a && Object.keys(a.glyphs).length > 0; }

  const r3 = n => +n.toFixed(3);
  function pathD(pts) {
    if (!pts.length) return '';
    if (pts.length === 1) return `M${r3(pts[0][0])} ${r3(pts[0][1])}l0.001 0`;
    let d = `M${r3(pts[0][0])} ${r3(pts[0][1])}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      d += `Q${r3(pts[i][0])} ${r3(pts[i][1])} ${r3(mx)} ${r3(my)}`;
    }
    const l = pts[pts.length - 1];
    return d + `L${r3(l[0])} ${r3(l[1])}`;
  }

  function glyphEl(g, letterGap) {
    const span = document.createElement('span');
    span.className = 'ch';
    const w = g.adv + letterGap;
    span.style.cssText = `display:inline-block;vertical-align:top;height:${LINE}em;width:${(w * CAP).toFixed(3)}em`;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `${-letterGap / 2} ${-BASE / CAP} ${w} ${LINE / CAP}`);
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.style.cssText = 'display:block;overflow:visible';
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', g.s.map(pathD).join(''));
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke', 'currentColor');
    p.setAttribute('stroke-width', STROKE);
    p.setAttribute('stroke-linecap', 'round');
    p.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(p);
    span.appendChild(svg);
    return span;
  }

  function fontEl(c) {
    const span = document.createElement('span');
    span.className = 'ch';
    span.style.cssText = `display:inline-block;vertical-align:top;height:${LINE}em;line-height:${LINE}em`;
    span.textContent = c;
    return span;
  }

  function renderText(container, text) {
    const a = hasGlyphs(alphabet) ? alphabet : null;
    const letterGap = a ? a.spacing.letter : 0;
    const wordGap = a ? a.spacing.word : 0;
    let n = 0, prevChar = null, prevV = -1;
    const lines = text.split('\n');
    lines.forEach((line, li) => {
      line.split(/\s+/).filter(Boolean).forEach(w => {
        const word = document.createElement('span');
        word.className = 'word';
        word.style.cssText = 'display:inline-block;white-space:nowrap';
        if (a) word.style.marginRight = (wordGap * CAP).toFixed(3) + 'em';
        for (const c of w) {
          const vars = a && a.glyphs[c];
          let el;
          if (vars && vars.length) {
            // Pick one of their written versions; never the same one twice in a row
            let v = Math.floor(rand(n * 7 + 5) * vars.length);
            if (vars.length > 1 && prevChar === c && v === prevV) v = (v + 1) % vars.length;
            el = glyphEl(vars[v], letterGap);
            prevChar = c; prevV = v;
          } else {
            el = fontEl(c);
            prevChar = null;
          }
          const r1 = rand(n * 3 + 1), r2 = rand(n * 3 + 2), r3v = rand(n * 3 + 3);
          el.style.transform = `translateY(${((r2 - .5) * .08).toFixed(3)}em) rotate(${((r1 - .5) * 4).toFixed(2)}deg) scale(1,${(0.96 + r3v * .08).toFixed(3)})`;
          word.appendChild(el);
          n++;
        }
        container.appendChild(word);
        // Break opportunity between words (spacing comes from the margin when using own letters)
        container.appendChild(document.createTextNode(a ? '\u200B' : ' '));
      });
      if (li < lines.length - 1) container.appendChild(document.createElement('br'));
    });
  }

  alphabet = load();
  window.HW = { KEY, load, save, reload, renderText, pathD, get alphabet() { return alphabet; } };
})();
