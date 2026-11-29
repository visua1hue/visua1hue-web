import { tapFeedback } from "@/scripts/lib/tap-feedback";

// A nav tap during the swap: the fades need their names when the old page is captured
const clearTextSwap = () => delete document.documentElement.dataset.textSwap;

/** Short/Extended swap under the page change's cross-fade (page-transitions.css). No-op without index.astro's markup */
export function initAboutToggle(): void {
  const buttons = [...document.querySelectorAll<HTMLButtonElement>("[data-version]")];
  if (buttons.length === 0) return;
  const texts = [...document.querySelectorAll<HTMLElement>("[data-text]")];
  const head = document.querySelector<HTMLElement>(".page-head");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let current = "short";
  let latest: ViewTransition | null = null;

  const show = (version: string) => {
    const away = (head?.getBoundingClientRect().bottom ?? 0) < 0;
    for (const t of texts) t.hidden = t.dataset.text !== version;
    for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset.version === version));
    // Toggled from below the toggle (keyboard): the shorter text clamps the scroll
    if (away) scrollTo({ top: 0, behavior: "instant" });
  };

  const swap = (version: string) => {
    // Recorded before show(): that runs a frame later and a tap in between would read stale intent
    current = version;
    if (reduce.matches || !document.startViewTransition) {
      show(version);
      return;
    }
    const root = document.documentElement;
    root.dataset.textSwap = "";
    const transition = document.startViewTransition(() => show(version));
    latest = transition;
    // A quick second click skips this one: ready rejects, the newer transition still needs the attribute
    void transition.ready.catch(() => {});
    void transition.finished.finally(() => {
      if (latest === transition) delete root.dataset.textSwap;
    });
  };

  for (const button of buttons) {
    tapFeedback(button);
    button.addEventListener("click", () => {
      const version = button.dataset.version;
      if (version && version !== current) swap(version);
    });
  }
  addEventListener("pageswap", clearTextSwap);
}
