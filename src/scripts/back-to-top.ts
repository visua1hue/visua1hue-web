import { scrollToTop } from "@/scripts/lib/scroll-to-top";
import { tapFeedback } from "@/scripts/lib/tap-feedback";

/** In viewBox units */
const RISE = "-3.5px";
/** Touch moving further is a scroll, not a tap */
const SLOP_PX = 10;
/** Window for the click iOS sends after a touch tap already handled */
const CLICK_AFTER_TAP_MS = 600;

/** No-op without BackToTop.astro's markup */
export function initBackToTop(): void {
  const button = document.querySelector<HTMLButtonElement>("[data-back-to-top]");
  const mark = document.querySelector("[data-back-to-top-mark]");
  if (!button || !mark) return;
  const end = document.querySelector("[data-back-to-top-end]");
  const arrow = button.querySelector<SVGPathElement>(".arrow");
  const bar = button.querySelector<SVGPathElement>(".bar");

  function dock() {
    if (!arrow || !bar || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const css = getComputedStyle(document.documentElement);
    // The CSS minifier writes 620ms as .62s
    const dur = css.getPropertyValue("--dock-dur").trim();
    const duration = Number.parseFloat(dur) * (dur.endsWith("ms") ? 1 : 1000);
    for (const a of [...arrow.getAnimations(), ...bar.getAnimations()]) a.cancel();
    arrow.animate(
      [
        { transform: "none" },
        { transform: `translateY(${RISE})`, offset: 0.35 },
        { transform: `translateY(${RISE})`, offset: 0.55 },
        { transform: "none" },
      ],
      { duration, easing: css.getPropertyValue("--ease-out").trim() },
    );
    bar.animate(
      [
        { transform: "none" },
        { transform: "none", offset: 0.3 },
        { transform: "scaleX(1.25)", offset: 0.4 },
        { transform: "none" },
      ],
      { duration, easing: css.getPropertyValue("--ease-standard").trim() },
    );
  }

  // Shown once the mark scrolled off, or at the end of a page shorter than that (About, Short)
  let markGone = false;
  let atEnd = false;
  // scrollY: a page that does not scroll has no top to go back to
  const update = () => button.toggleAttribute("data-shown", markGone || (atEnd && scrollY > 0));
  new IntersectionObserver(([e]) => {
    markGone = !(e?.isIntersecting ?? true);
    update();
  }).observe(mark);
  if (end) {
    new IntersectionObserver(([e]) => {
      atEnd = e?.isIntersecting ?? false;
      button.toggleAttribute("data-at-end", atEnd);
      update();
    }).observe(end);
  }

  tapFeedback(button);

  const activate = (keyboard: boolean) => {
    dock();
    scrollToTop();
    // The button hides at the top, so focus the nav
    if (keyboard) document.querySelector<HTMLElement>(".nav a")?.focus({ preventScroll: true });
  };

  // iOS drops the click when a tap stops momentum scroll: act on touch release
  let touchStart: { x: number; y: number } | null = null;
  let tappedAt = Number.NEGATIVE_INFINITY;
  button.addEventListener("pointerdown", (e) => {
    touchStart = e.pointerType === "touch" ? { x: e.clientX, y: e.clientY } : null;
  });
  button.addEventListener("pointercancel", () => (touchStart = null));
  button.addEventListener("pointerup", (e) => {
    if (!touchStart) return;
    const moved = Math.hypot(e.clientX - touchStart.x, e.clientY - touchStart.y);
    touchStart = null;
    if (moved > SLOP_PX) return;
    tappedAt = e.timeStamp;
    activate(false);
  });
  button.addEventListener("click", (e) => {
    if (e.timeStamp - tappedAt < CLICK_AFTER_TAP_MS) return;
    activate(e.detail === 0);
  });
}
