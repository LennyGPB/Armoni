import { bodyPath, markPath } from "./logo-shape";
import { mix, MODULES } from "./modules";
import { CENTER, PILL_Y, RADIUS, REST, SIZE } from "./scene";
import { threadPath } from "./thread";

/** Le récit d'une phrase (ms) : elle s'écrit, se pose, monte dans le logo, file vers son module. */
const TYPE = 38;
const HOLD = 650;
const RISE = 420;
const FLOW = 620;
const SHOWN = 1500;
/** Distance d'attraction du pointeur. */
const REACH = 190;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v));

/** Anime la scène dans le SVG rendu par `brain.tsx`. Renvoie de quoi tout arrêter. */
export function animate(svg: SVGSVGElement) {
  const all = <T extends SVGElement>(selector: string) => [...svg.querySelectorAll<T>(selector)];
  const threads = all<SVGPathElement>("[data-thread]");
  const flows = all<SVGLinearGradientElement>("[data-flow]");
  const bubbles = all<SVGGElement>("[data-bubble]");
  const blobs = all<SVGGElement>("[data-blob]");
  const labels = all<SVGTextElement>("[data-label]");
  const [parts] = all<SVGGElement>("[data-parts]");
  const [logo] = all<SVGGElement>("[data-logo]");
  const [body] = all<SVGPathElement>("[data-body]");
  const [mark] = all<SVGPathElement>("[data-mark]");
  const [pill] = all<SVGGElement>("[data-pill]");
  const pillRect = pill.querySelector("rect")!;
  const pillText = pill.querySelector("text")!;

  // Toutes les gouttes sortent du logo.
  const drops = MODULES.map((m, i) => ({
    ...m,
    r: m.size / 2,
    px: CENTER.x,
    py: CENTER.y,
    vx: 0,
    vy: 0,
    pop: 0,
    popSpeed: 0,
    /** Jusqu'où la couleur a coulé dans le fil, et ce qu'il en reste. */
    front: 0,
    heat: 0,
    wait: 0.15 + i * 0.07,
  }));
  parts.style.animation = "none";
  parts.style.opacity = "1";

  let step = 0;
  let clock = -1500; // Le temps que les gouttes se placent.
  let typed = "";
  let width = 60;
  let gulp = 0;
  let gulpSpeed = 0;
  let swallowed = false;
  let arrived = false;
  let look = 0;
  let lookY = 0;
  const pointer = { x: 0, y: 0, near: false };
  let held = -1;
  let moved = 0;

  const tell = (index: number) => {
    step = index;
    clock = 0;
    swallowed = false;
    arrived = false;
  };

  const frame = (now: number, dt: number) => {
    const time = now / 1000;
    clock += dt * 1000;

    // ── Le récit ──
    const active = drops[step];
    const typing = active.say.length * TYPE;
    const rise = smooth((clock - typing - HOLD) / RISE);
    const flow = (clock - typing - HOLD - RISE) / FLOW;
    const text = active.say.slice(0, Math.max(0, Math.ceil(clock / TYPE)));
    if (text !== typed) {
      typed = text;
      pillText.textContent = text;
    }
    if (rise >= 0.85 && !swallowed) {
      swallowed = true;
      gulpSpeed += 1.5;
    }
    if (flow >= 1 && !arrived) {
      arrived = true;
      active.popSpeed += 5;
    }

    // ── La phrase ──
    const pillShown = clock > 0 && rise < 1;
    pill.setAttribute("opacity", pillShown ? "1" : "0");
    if (pillShown) {
      const target = Math.max(60, pillText.getComputedTextLength() + 56);
      width += (target - width) * (1 - Math.exp(-dt * 16));
      const w = width + (44 - width) * Math.min(1, rise * 1.6);
      const h = (60 + Math.sin(rise * Math.PI) * 26) * smooth(clock / 220);
      pillRect.setAttribute("x", `${-w / 2}`);
      pillRect.setAttribute("y", `${-h / 2}`);
      pillRect.setAttribute("width", `${w}`);
      pillRect.setAttribute("height", `${h}`);
      pillRect.setAttribute("rx", `${Math.min(w, h) / 2}`);
      pillRect.setAttribute("fill", active.color);
      pillText.setAttribute("opacity", `${1 - clamp(rise * 5)}`);
      const y = PILL_Y + Math.sin(time * 1.6) * 3;
      pill.setAttribute("transform", `translate(${CENTER.x} ${y + (CENTER.y - y) * rise})`);
    } else width = 60;

    // ── Le logo ──
    gulpSpeed += (-gulp * 170 - gulpSpeed * 9) * dt;
    gulp += gulpSpeed * dt;
    const scale = 1 + gulp * 0.8;
    const lift = Math.sin(time * 1.2) * 4;
    logo.setAttribute(
      "transform",
      `translate(${CENTER.x} ${CENTER.y + lift}) scale(${scale} ${scale - gulp * 0.25})`,
    );
    body.setAttribute("d", bodyPath(now, 1, RADIUS));

    // Il regarde ce qu'on lui dit, puis le module servi ; si on s'approche, le pointeur.
    const focus = pointer.near
      ? pointer
      : flow > 0
        ? { x: active.px, y: active.py }
        : clock > 0
          ? { x: CENTER.x, y: PILL_Y }
          : { x: 0, y: CENTER.y };
    const ease = 1 - Math.exp(-dt * 7);
    const before = look;
    look += (clamp(0.5 + (focus.x - CENTER.x) / 460) - look) * ease;
    lookY += (Math.max(-1, Math.min(1, (focus.y - CENTER.y) / 260)) - lookY) * ease;
    const speed = clamp((Math.abs(look - before) / dt) * 0.4);
    const blink = 1 - 0.8 * Math.sin(clamp(((time % 3.7) - 3.2) / 0.24) * Math.PI);
    mark.setAttribute("d", markPath(now, RADIUS, { look, lookY, speed, blink }));

    // ── Les gouttes et leurs fils ──
    drops.forEach((drop, i) => {
      drop.wait -= dt;
      const out = drop.wait <= 0;
      let tx = out ? drop.x + Math.sin(time * 0.7 + i * 1.9) * 7 : CENTER.x;
      let ty = out ? drop.y + Math.cos(time * 0.6 + i * 2.3) * 7 : CENTER.y;
      if (held === i) {
        tx = pointer.x;
        ty = pointer.y;
      } else if (pointer.near && out) {
        const toX = pointer.x - drop.x;
        const toY = pointer.y - drop.y;
        const pull = Math.max(0, 1 - Math.hypot(toX, toY) / REACH) * 0.4;
        tx += toX * pull;
        ty += toY * pull;
      }
      const stiff = held === i ? 260 : 70;
      const brake = held === i ? 24 : 7.5;
      drop.vx += ((tx - drop.px) * stiff - drop.vx * brake) * dt;
      drop.vy += ((ty - drop.py) * stiff - drop.vy * brake) * dt;
      drop.px += drop.vx * dt;
      drop.py += drop.vy * dt;
      drop.popSpeed += (-drop.pop * 190 - drop.popSpeed * 9) * dt;
      drop.pop += drop.popSpeed * dt;

      const on = i === step && flow > 0;
      if (on) {
        drop.front = clamp(flow);
        drop.heat = 1;
      } else {
        drop.heat = Math.max(0, drop.heat - dt * 2.2);
        if (!drop.heat) drop.front = 0;
      }

      // Elle s'étire dans le sens de sa course.
      const stretch = Math.min(0.22, Math.hypot(drop.vx, drop.vy) / 3800);
      const angle = (Math.atan2(drop.vy, drop.vx) * 180) / Math.PI;
      const size = 1 + drop.pop * 0.6;
      bubbles[i].setAttribute("transform", `translate(${drop.px} ${drop.py}) scale(${size})`);
      blobs[i].setAttribute(
        "transform",
        `rotate(${angle}) scale(${1 + stretch} ${1 - stretch * 0.7}) rotate(${Math.sin(time * 0.8 + i) * 12 - angle})`,
      );

      const home = { x: CENTER.x, y: CENTER.y + lift };
      const dx = drop.px - home.x;
      const dy = drop.py - home.y;
      const length = Math.hypot(dx, dy) || 1;
      // Le fil traîne derrière la goutte.
      const drag = (drop.vx * dy - drop.vy * dx) / length;
      const bend =
        drop.bend + Math.sin(time * 0.9 + i) * 5 + Math.max(-40, Math.min(40, drag * 0.06));
      threads[i].setAttribute(
        "d",
        threadPath(
          home,
          { x: drop.px, y: drop.py },
          RADIUS,
          drop.r,
          bend,
          on && flow < 1.15 ? flow : null,
        ),
      );
      const gradient = flows[i];
      gradient.setAttribute("x1", `${home.x + (dx / length) * RADIUS}`);
      gradient.setAttribute("y1", `${home.y + (dy / length) * RADIUS}`);
      gradient.setAttribute("x2", `${drop.px}`);
      gradient.setAttribute("y2", `${drop.py}`);
      const [full, rest] = gradient.children;
      full.setAttribute("offset", `${drop.front}`);
      full.setAttribute("stop-color", mix(REST, drop.color, drop.heat));
      rest.setAttribute("offset", `${Math.min(1, drop.front * 1.15)}`);

      const label = labels[i];
      const shown = drop.front < 1 ? 0 : on ? clamp((flow - 1) * 3) : drop.heat;
      label.setAttribute("opacity", `${shown}`);
      label.setAttribute("x", `${drop.px}`);
      label.setAttribute("y", `${drop.py + drop.r * size + 28}`);
    });

    if (clock > typing + HOLD + RISE + FLOW + SHOWN) tell((step + 1) % drops.length);
  };

  // ── Boucle : des pas courts et bornés, pour que les ressorts restent stables ──
  let last = performance.now();
  let raf = requestAnimationFrame(function loop(now) {
    const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000));
    last = now;
    frame(now, dt);
    raf = requestAnimationFrame(loop);
  });

  // ── Pointeur ──
  const place = (e: PointerEvent) => {
    const box = svg.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * SIZE;
    const y = ((e.clientY - box.top) / box.height) * SIZE;
    moved += Math.hypot(x - pointer.x, y - pointer.y);
    pointer.x = x;
    pointer.y = y;
  };
  const move = (e: PointerEvent) => {
    place(e);
    pointer.near = e.pointerType === "mouse" || held >= 0;
  };
  const down = (e: PointerEvent) => {
    place(e);
    const bubble = (e.target as Element).closest("[data-bubble]");
    if (bubble) {
      held = Number(bubble.getAttribute("data-bubble"));
      moved = 0;
    } else if ((e.target as Element).closest("[data-logo]")) gulpSpeed += 1.5;
  };
  const up = (e: PointerEvent) => {
    // Touchée sans être tirée : on raconte son exemple.
    if (held >= 0 && moved < 12 && e.type === "pointerup") {
      drops[held].popSpeed += 3;
      tell(held);
    }
    held = -1;
    if (e.pointerType !== "mouse") pointer.near = false;
  };
  const leave = () => {
    pointer.near = false;
  };
  svg.addEventListener("pointerdown", down);
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  document.documentElement.addEventListener("pointerleave", leave);

  return () => {
    cancelAnimationFrame(raf);
    svg.removeEventListener("pointerdown", down);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    document.documentElement.removeEventListener("pointerleave", leave);
  };
}
