/* ==========================================================
   Stack the floors: drop each slab onto the one below.
   Whatever overhangs is cut off; a miss ends the build.
   ========================================================== */
(function () {
  const wrap = document.getElementById("game");
  if (!wrap) return;
  const cv = wrap.querySelector("canvas");
  const ctx = cv.getContext("2d");
  const ov = wrap.querySelector(".game-ov");
  const ovKicker = ov.querySelector(".game-k");
  const ovTitle = ov.querySelector(".game-t");
  const ovMsg = ov.querySelector(".game-m");
  const goBtn = ov.querySelector(".game-go");
  const share = ov.querySelector(".game-share");
  const flash = wrap.querySelector(".game-flash");
  const scoreEl = document.getElementById("g-score");
  const bestEl = document.getElementById("g-best");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* world: 480 units wide, height follows the canvas shape */
  const WU = 480;
  const BASE_W = 200;
  const RANGE = 190;
  let cssW = 0, cssH = 0, dpr = 1, s = 1, HU = 600, slabH = 24, groundY = 540;

  let state = "idle";            // idle | play | over
  let stack = [];                // placed slabs {x, w, c}
  let mover = null;              // the sliding slab {x, w, dir, speed, c}
  let debris = [];               // falling offcuts
  let fx = [];                   // "perfect" pulses
  let cam = 0, camTarget = 0, zoom = 1, zoomTarget = 1;
  let streak = 0, score = 0;
  let endTimer = 0;
  let best = 0;
  try { best = parseInt(localStorage.getItem("stack-best"), 10) || 0; } catch (e) {}
  bestEl.textContent = best;

  /* ---------- colours from the page theme ---------- */
  let col = {};
  const readColours = () => {
    const cs = getComputedStyle(wrap);
    const v = (n) => cs.getPropertyValue(n).trim();
    const dark = document.documentElement.dataset.theme !== "light";
    col = {
      fg: v("--fg"), mut: v("--mut"), rule: v("--rule"), gold: v("--gold"), acc: v("--acc"),
      grid: dark ? "rgba(238,235,227,.05)" : "rgba(27,28,26,.06)",
      yellow: "#F2C230", yellowEdge: "#C99B12",
      slab: dark ? "#D3CFC4" : "#3A3B37", slabEdge: dark ? "#A9A59A" : "#1B1C1A",
    };
  };

  /* ---------- sizing ---------- */
  const resize = () => {
    const r = wrap.getBoundingClientRect();
    cssW = Math.max(1, r.width); cssH = Math.max(1, r.height);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(cssW * dpr); cv.height = Math.round(cssH * dpr);
    s = cssW / WU;
    HU = cssH / s;
    slabH = Math.max(18, Math.min(30, HU / 20));
    groundY = HU - Math.max(56, HU * 0.12);
    updateCamTarget();
    cam = camTarget; zoom = zoomTarget;
    draw();
  };

  /* ---------- helpers ---------- */
  const topY = (i) => groundY - (i + 1) * slabH;            // top edge of floor i (0 = foundation)
  const colourFor = (i) => (i % 2 ? "yellow" : "slab");
  const updateCamTarget = () => {
    if (state === "over") {
      const towerH = stack.length * slabH + 40;
      zoomTarget = Math.min(1, (groundY * 0.55) / towerH);
      camTarget = 0;
    } else {
      zoomTarget = 1;
      camTarget = Math.max(0, (stack.length + 1) * slabH - groundY * 0.55);
    }
  };
  const bump = () => {
    scoreEl.textContent = score;
    scoreEl.classList.remove("bump"); void scoreEl.offsetWidth; scoreEl.classList.add("bump");
  };
  const say = (text) => {
    flash.textContent = text;
    flash.classList.remove("show"); void flash.offsetWidth; flash.classList.add("show");
  };

  const spawn = () => {
    const prev = stack[stack.length - 1];
    const dir = stack.length % 2 ? 1 : -1;
    const centre = (WU - prev.w) / 2;
    mover = {
      w: prev.w,
      x: dir > 0 ? centre - RANGE : centre + RANGE,
      dir,
      speed: Math.min(520, 210 * (1 + stack.length * 0.045)),
      c: colourFor(stack.length),
    };
  };

  const start = () => {
    clearTimeout(endTimer);
    stack = [{ x: (WU - BASE_W) / 2, w: BASE_W, c: "found" }];
    debris = []; fx = [];
    streak = 0; score = 0; bump();
    state = "play";
    updateCamTarget(); cam = camTarget; zoom = 1;
    spawn();
    ov.classList.add("is-hidden");
    share.hidden = true;
    cv.focus({ preventScroll: true });
    loop();
  };

  const end = () => {
    state = "over";
    mover = null;
    const isBest = score > best;
    if (isBest) {
      best = score; bestEl.textContent = best;
      try { localStorage.setItem("stack-best", String(best)); } catch (e) {}
    }
    updateCamTarget();
    endTimer = setTimeout(() => {
      ovKicker.textContent = isBest && score > 0 ? "New best" : "Topped out";
      ovTitle.textContent = `${score} ${score === 1 ? "floor" : "floors"}`;
      ovMsg.textContent = score >= 25 ? "That's a high-rise. Structural sign-off granted."
        : score >= 12 ? "Solid build. Can you beat it?"
        : "Every project starts with the foundation. Go again.";
      goBtn.textContent = "Build again";
      share.hidden = score < 1;
      ov.classList.add("is-end");
      ov.classList.remove("is-hidden");
      goBtn.focus({ preventScroll: true });
    }, reduceMotion ? 200 : 1100);
    loop();
  };

  const drop = () => {
    if (state !== "play" || !mover) return;
    const prev = stack[stack.length - 1];
    const level = stack.length;
    const y = topY(level);
    const tol = Math.max(3, prev.w * 0.035);
    const off = mover.x - prev.x;

    if (Math.abs(off) <= tol) {
      // perfect: snap onto the floor below
      streak += 1;
      let x = prev.x, w = prev.w;
      if (streak >= 3 && w < BASE_W) {
        const grow = Math.min(BASE_W - w, BASE_W * 0.1);
        w += grow; x = Math.max(0, Math.min(WU - w, x - grow / 2));
        say("Perfect: slab widened");
      } else {
        say(streak > 1 ? `Perfect ×${streak}` : "Perfect");
      }
      stack.push({ x, w, c: mover.c });
      fx.push({ x, y, w, t: 0 });
    } else {
      const l = Math.max(mover.x, prev.x);
      const r = Math.min(mover.x + mover.w, prev.x + prev.w);
      if (r - l <= 0) {
        debris.push({ x: mover.x, y, w: mover.w, c: mover.c, vx: mover.dir * 40, vy: 0, rot: 0, vr: mover.dir * 1.6 });
        end();
        return;
      }
      streak = 0;
      // the offcut falls away
      if (mover.x < prev.x) debris.push({ x: mover.x, y, w: prev.x - mover.x, c: mover.c, vx: -60, vy: -40, rot: 0, vr: -2.2 });
      else debris.push({ x: r, y, w: mover.x + mover.w - r, c: mover.c, vx: 60, vy: -40, rot: 0, vr: 2.2 });
      stack.push({ x: l, w: r - l, c: mover.c });
    }
    score = stack.length - 1;
    bump();
    updateCamTarget();
    spawn();
  };

  /* ---------- drawing ---------- */
  const fill = (c) => (c === "yellow" ? col.yellow : col.slab);
  const edge = (c) => (c === "yellow" ? col.yellowEdge : col.slabEdge);

  const slab = (x, y, w, c) => {
    ctx.fillStyle = fill(c);
    ctx.fillRect(x, y, w, slabH);
    ctx.fillStyle = edge(c);
    ctx.fillRect(x, y + slabH - 3, w, 3);
    // window bays on the concrete floors
    if (c === "slab" && w > 30) {
      ctx.fillStyle = "rgba(0,0,0,.18)";
      const bays = Math.floor(w / 22);
      const gap = w / bays;
      for (let i = 0; i < bays; i++) ctx.fillRect(x + i * gap + gap * 0.25, y + slabH * 0.28, gap * 0.5, slabH * 0.36);
    }
  };

  const foundation = (x, y, w) => {
    ctx.fillStyle = col.fg;
    ctx.globalAlpha = 0.08;
    ctx.fillRect(x - 14, y, w + 28, groundY - y + 26);
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.beginPath(); ctx.rect(x - 14, y, w + 28, groundY - y + 26); ctx.clip();
    ctx.strokeStyle = col.mut; ctx.lineWidth = 1.2 / s;
    ctx.beginPath();
    for (let i = -80; i < w + 120; i += 12) { ctx.moveTo(x - 14 + i, y); ctx.lineTo(x - 14 + i - 60, y + 60); }
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = col.fg; ctx.lineWidth = 2 / s;
    ctx.strokeRect(x - 14, y, w + 28, groundY - y + 26);
  };

  const draw = () => {
    if (!col.fg) readColours();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    // drafting grid (screen space)
    ctx.strokeStyle = col.grid; ctx.lineWidth = 1;
    ctx.beginPath();
    const g = 32;
    const shift = ((cam * s * zoom) % g + g) % g;
    for (let x = 0.5; x < cssW; x += g) { ctx.moveTo(x, 0); ctx.lineTo(x, cssH); }
    for (let y = shift + 0.5; y < cssH; y += g) { ctx.moveTo(0, y); ctx.lineTo(cssW, y); }
    ctx.stroke();

    // big faint floor count
    if (state === "play") {
      ctx.fillStyle = col.mut; ctx.globalAlpha = 0.35;
      ctx.font = `900 ${Math.round(Math.min(cssW, cssH) * 0.2)}px "Big Shoulders Stencil Display", Impact, sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "top";
      ctx.fillText(String(score), cssW / 2, cssH * 0.06);
      ctx.globalAlpha = 1;
    }

    // world transform: zoom about the bottom centre
    const k = s * zoom;
    ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (cssW / 2 - (WU / 2) * k), dpr * (cssH - HU * k));
    ctx.translate(0, cam);

    // ground line with hatching
    ctx.strokeStyle = col.fg; ctx.lineWidth = 2 / s;
    ctx.beginPath(); ctx.moveTo(-400, groundY + 26); ctx.lineTo(WU + 400, groundY + 26); ctx.stroke();
    ctx.strokeStyle = col.mut; ctx.lineWidth = 1 / s;
    ctx.beginPath();
    for (let x = -400; x < WU + 400; x += 16) { ctx.moveTo(x, groundY + 26); ctx.lineTo(x - 12, groundY + 40); }
    ctx.stroke();

    // level ruler on the left
    ctx.strokeStyle = col.mut; ctx.fillStyle = col.mut; ctx.lineWidth = 1 / s;
    ctx.font = `700 ${11 / k}px Archivo, sans-serif`; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    const hi = stack.length + 40;
    ctx.beginPath();
    ctx.moveTo(14, groundY); ctx.lineTo(14, topY(hi));
    for (let i = 0; i <= hi; i++) {
      const y = topY(i) + slabH;
      const major = i % 5 === 0;
      ctx.moveTo(14, y); ctx.lineTo(major ? 26 : 20, y);
    }
    ctx.stroke();
    for (let i = 5; i <= hi; i += 5) ctx.fillText(`L${i}`, 30, topY(i) + slabH);

    // the tower
    stack.forEach((b, i) => {
      if (i === 0) foundation(b.x, topY(0), b.w);
      else slab(b.x, topY(i), b.w, b.c);
    });

    // level tag on the top floor
    if (stack.length > 1) {
      const t = stack[stack.length - 1];
      const y = topY(stack.length - 1) + slabH / 2;
      ctx.strokeStyle = col.gold; ctx.fillStyle = col.gold; ctx.lineWidth = 1.5 / s;
      ctx.beginPath(); ctx.moveTo(t.x + t.w + 6, y); ctx.lineTo(t.x + t.w + 22, y); ctx.stroke();
      ctx.font = `800 ${14 / k}px "Big Shoulders Display", Impact, sans-serif`;
      ctx.textAlign = "left"; ctx.textBaseline = "middle";
      ctx.fillText(`LEVEL ${stack.length - 1}`, t.x + t.w + 26, y);
    }

    // perfect pulses
    fx.forEach((f) => {
      const p = f.t / 0.45;
      ctx.strokeStyle = col.yellow; ctx.globalAlpha = 1 - p; ctx.lineWidth = 2 / s;
      const g2 = 4 + p * 14;
      ctx.strokeRect(f.x - g2, f.y - g2, f.w + g2 * 2, slabH + g2 * 2);
    });
    ctx.globalAlpha = 1;

    // falling offcuts
    debris.forEach((d) => {
      ctx.save();
      ctx.translate(d.x + d.w / 2, d.y + slabH / 2);
      ctx.rotate(d.rot);
      slab(-d.w / 2, -slabH / 2, d.w, d.c);
      ctx.restore();
    });

    // the sliding slab, with a drop guide
    if (mover) {
      const y = topY(stack.length);
      ctx.strokeStyle = col.mut; ctx.globalAlpha = 0.5; ctx.lineWidth = 1 / s;
      ctx.setLineDash([4 / s, 4 / s]);
      ctx.beginPath();
      ctx.moveTo(mover.x, y + slabH); ctx.lineTo(mover.x, y + slabH + 10);
      ctx.moveTo(mover.x + mover.w, y + slabH); ctx.lineTo(mover.x + mover.w, y + slabH + 10);
      ctx.stroke();
      ctx.setLineDash([]); ctx.globalAlpha = 1;
      slab(mover.x, y, mover.w, mover.c);
    }
  };

  /* ---------- loop: runs only while something moves ---------- */
  let raf = 0, last = 0;
  const step = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;

    if (mover) {
      const centre = (WU - mover.w) / 2;
      mover.x += mover.dir * mover.speed * dt;
      if (mover.x > centre + RANGE) { mover.x = centre + RANGE; mover.dir = -1; }
      if (mover.x < centre - RANGE) { mover.x = centre - RANGE; mover.dir = 1; }
    }
    debris.forEach((d) => { d.vy += 1500 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.rot += d.vr * dt; });
    debris = debris.filter((d) => d.y + cam < HU + 200);
    fx.forEach((f) => (f.t += dt));
    fx = fx.filter((f) => f.t < 0.45);

    const ease = reduceMotion ? 1 : Math.min(1, dt * 5);
    cam += (camTarget - cam) * ease;
    zoom += (zoomTarget - zoom) * ease;
    if (Math.abs(camTarget - cam) < 0.05) cam = camTarget;
    if (Math.abs(zoomTarget - zoom) < 0.001) zoom = zoomTarget;

    draw();
    const busy = state === "play" || debris.length || fx.length || cam !== camTarget || zoom !== zoomTarget;
    raf = busy ? requestAnimationFrame(step) : 0;
  };
  const loop = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };

  /* ---------- input ---------- */
  goBtn.addEventListener("click", start);
  cv.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (state === "play") { e.preventDefault(); drop(); }
  });
  cv.addEventListener("keydown", (e) => {
    if (e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    if (state === "play") drop();
    else if (state === "idle" && !e.repeat) start();
  });

  /* ---------- setup ---------- */
  readColours();
  stack = [{ x: (WU - BASE_W) / 2, w: BASE_W, c: "found" }];
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(wrap);
  else window.addEventListener("resize", resize);
  resize();
  window.addEventListener("themechange", () => { readColours(); draw(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
})();
