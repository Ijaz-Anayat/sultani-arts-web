export function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

export function lerp(from: number, to: number, amount: number) {
  return from + (to - from) * amount;
}

export function pin(element: HTMLElement) {
  const box = element.getBoundingClientRect();
  return clamp(-box.top / Math.max(1, box.height - window.innerHeight));
}

export function loop(
  element: HTMLElement,
  frame: (time: number, delta: number) => void,
  once?: () => void,
) {
  const reduced = prefersReducedMotion();
  let raf = 0;
  let visible = false;
  let last = 0;
  let time = 0;

  const tick = (now: number) => {
    const delta = Math.min((now - last) / 1000, 0.05);
    last = now;
    time += delta;
    frame(time, delta);
    raf = requestAnimationFrame(tick);
  };

  const start = () => {
    if (raf || !visible || document.hidden || reduced) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };

  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };

  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    },
    { rootMargin: "80px" },
  );
  observer.observe(element);

  const onVisibility = () => {
    if (document.hidden) stop();
    else start();
  };
  document.addEventListener("visibilitychange", onVisibility);

  if (reduced && once) once();

  return () => {
    observer.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
    stop();
  };
}
