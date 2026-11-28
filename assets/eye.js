/**
 * The home page's mark, alive: an ooid's layers as an eye. Each layer is moved toward where it looks, the further in the
 * more (the nucleus most), so the rings turn as an eye does. Left alone it glances at random points; with the pointer
 * over it, it follows the pointer. Eased every frame toward its target, paused while off screen, and still for anyone
 * who asks for reduced motion.
 */
const svg = document.querySelector("[data-eye]");
if (svg && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  // (each layer, inner ones last, and how far it moves: a share of the reach, in the mark's units)
  const layers = [...svg.querySelectorAll("[data-layer]")].map((el) => ({ el, k: Number(el.dataset.layer) }));
  const REACH = 7.5;
  let gaze = [0, 0], target = [0, 0], following = false, next = 0, frame = 0, visible = true;

  // (a random point to glance at, mostly near the middle, sometimes toward an edge)
  const glance = (now) => {
    const a = Math.random() * Math.PI * 2, r = Math.random() < 0.3 ? 0 : Math.sqrt(Math.random()) * 0.9;
    target = [Math.cos(a) * r, Math.sin(a) * r];
    next = now + 900 + Math.random() * 2200;
  };
  const tick = (now) => {
    frame = 0;
    if (!following && now > next) glance(now);
    // (eased toward its target: quick to follow the pointer, slower to wander)
    const ease = following ? 0.22 : 0.08;
    gaze = [gaze[0] + (target[0] - gaze[0]) * ease, gaze[1] + (target[1] - gaze[1]) * ease];
    for (const { el, k } of layers) el.setAttribute("transform", `translate(${(gaze[0] * REACH * k).toFixed(2)} ${(gaze[1] * REACH * k).toFixed(2)})`);
    if (visible) frame = requestAnimationFrame(tick);
  };
  const go = () => { if (!frame && visible) frame = requestAnimationFrame(tick); };

  // the pointer over the mark: the gaze toward it, held within the eye
  svg.addEventListener("pointermove", (e) => {
    const r = svg.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 2 - 1, y = ((e.clientY - r.top) / r.height) * 2 - 1;
    const d = Math.hypot(x, y), m = Math.min(1, d) / (d || 1);
    target = [x * m, y * m]; following = true; go();
  });
  svg.addEventListener("pointerleave", () => { following = false; next = 0; });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; go(); }).observe(svg);
  go();
}
