import type { Maybe } from "./maybe.js";

export interface BarrelWheelData {
  sequence: string[];
  direction: "up" | "down";
}

// removes all transforms on ancestors, returns a cleanup function that restores them
//
// The cleanup restores each ancestor's *inline* declarations (value and
// priority) exactly as they were. It must not write back the computed values:
// while an ancestor is mid `transition: transform` the computed value is an
// interpolated in-flight matrix, and pinning that as the inline style
// retargets the transition to it, so the ancestor ends up permanently stuck at
// the wrong transform. A plain `style.transform = value` write would also drop
// an `!important` priority.
const NEUTRAL_ANCESTOR_TRANSFORM = {
  transform: "none",
  scale: "1",
  rotate: "0deg",
  translate: "0 0",
} as const;
const ANCESTOR_TRANSFORM_PROPERTIES = Object.keys(
  NEUTRAL_ANCESTOR_TRANSFORM,
) as Array<keyof typeof NEUTRAL_ANCESTOR_TRANSFORM>;

export const temporarilyRemoveAncestorsTransform = (
  element: Maybe<Element>,
) => {
  if (!element) {
    return () => {};
  }
  const cache = new Map<
    HTMLElement,
    Array<{ property: string; value: string; priority: string }>
  >();
  let parent = element.parentElement;
  while (parent) {
    const computedStyle = window.getComputedStyle(parent);
    const hasAny = ANCESTOR_TRANSFORM_PROPERTIES.some(
      (property) => computedStyle[property] !== "none",
    );
    if (hasAny) {
      const inline = parent.style;
      cache.set(
        parent,
        ANCESTOR_TRANSFORM_PROPERTIES.map((property) => ({
          property,
          value: inline.getPropertyValue(property),
          priority: inline.getPropertyPriority(property),
        })),
      );
      ANCESTOR_TRANSFORM_PROPERTIES.forEach((property) =>
        inline.setProperty(property, NEUTRAL_ANCESTOR_TRANSFORM[property]),
      );
    }
    parent = parent.parentElement;
  }
  return () => {
    cache.forEach((declarations, parent) => {
      declarations.forEach(({ property, value, priority }) => {
        if (value) {
          parent.style.setProperty(property, value, priority);
        } else {
          parent.style.removeProperty(property);
        }
      });
    });
  };
};

// Measures `element` relative to `container` in the container's own (untransformed)
// coordinate space, without touching any ancestor's style. Used by per-frame loops,
// where `temporarilyRemoveAncestorsTransform` would restart any running ancestor
// transition on every frame and keep it from ever progressing. Compensates for
// uniform scale only; rotation and skew on ancestors are not compensated.
export const measureRelativeRect = (
  element: HTMLElement,
  container: HTMLElement,
): { left: number; top: number; width: number; height: number } => {
  const rect = element.getBoundingClientRect();
  const containerRect = container.getBoundingClientRect();
  const scaleX =
    container.offsetWidth > 0 ? containerRect.width / container.offsetWidth : 1;
  const scaleY =
    container.offsetHeight > 0
      ? containerRect.height / container.offsetHeight
      : 1;
  const sx = scaleX > 0 ? scaleX : 1;
  const sy = scaleY > 0 ? scaleY : 1;
  return {
    left: (rect.left - containerRect.left) / sx,
    top: (rect.top - containerRect.top) / sy,
    width: rect.width / sx,
    height: rect.height / sy,
  };
};

// Whether `element` or any of its descendants still has a running or paused
// animation/transition. Returns false where `getAnimations` is unavailable (jsdom).
export const hasActiveAnimations = (element: HTMLElement): boolean => {
  if (typeof element.getAnimations !== "function") {
    return false;
  }
  return element
    .getAnimations({ subtree: true })
    .some((a) => a.playState === "running" || a.playState === "paused");
};

// Whether the wheel's expected animation window (`data-anim-end-at`) has
// passed with nothing left animating inside it. A wheel whose transition never
// started (e.g. the input was hidden while it was set up) fires neither
// `transitionend` nor `transitioncancel`, so this is the only signal left.
export const isBarrelWheelSettled = (
  wheel: HTMLElement,
  now: number,
): boolean => {
  const endAtAttr = wheel.getAttribute("data-anim-end-at");
  if (endAtAttr === null) {
    // No deadline stamped yet: the wheel was just created and hasn't started.
    return false;
  }
  const endAt = parseFloat(endAtAttr);
  if (Number.isFinite(endAt) && now < endAt) {
    return false;
  }
  return !hasActiveAnimations(wheel);
};

export const cleanupWidthAnimation = (charSpan: HTMLElement): void => {
  charSpan.removeAttribute("data-width-animate");
  charSpan.style.width = "";
  charSpan.style.minWidth = "";
  charSpan.style.maxWidth = "";
  const inlineDisplay = charSpan.style.display;
  if (inlineDisplay === "inline-block") {
    charSpan.style.display = "";
  }
  const transition = charSpan.style.transition;
  if (
    transition &&
    (transition.includes("width") ||
      transition.includes("min-width") ||
      transition.includes("max-width"))
  ) {
    charSpan.style.transition = "";
  }
};

export const repositionBarrelWheel = (
  wheel: HTMLElement,
  charSpan: HTMLElement,
  parentContainer: HTMLElement,
): void => {
  const cleanup = temporarilyRemoveAncestorsTransform(parentContainer);

  const rect = charSpan.getBoundingClientRect();
  const parentRect = parentContainer.getBoundingClientRect();
  wheel.style.left = `${rect.left - parentRect.left}px`;
  wheel.style.top = `${rect.top - parentRect.top}px`;
  wheel.style.width = `${rect.width}px`;
  wheel.style.height = `${rect.height}px`;

  cleanup();
};

export const getBarrelWheel = (
  container: HTMLElement,
  index: number,
): HTMLElement | null => {
  const selector = `[data-char-index="${index}"][data-barrel-wheel]`;
  return container.querySelector(selector) as HTMLElement | null;
};

export const getAllBarrelWheels = (container: HTMLElement): HTMLElement[] => {
  const selector = "[data-char-index][data-barrel-wheel]";
  return Array.from(container.querySelectorAll(selector)) as HTMLElement[];
};

export const setWidthConstraints = (span: HTMLElement, width: number): void => {
  span.style.display = "inline-block";
  span.style.width = `${width}px`;
  span.style.minWidth = `${width}px`;
  span.style.maxWidth = `${width}px`;
};

export const clearBarrelWheelsAndSpans = (
  spanElement: HTMLElement,
  parentContainer: HTMLElement | null,
): void => {
  while (spanElement.firstChild) {
    spanElement.removeChild(spanElement.firstChild);
  }
  if (parentContainer) {
    const selector = "[data-char-index][data-barrel-wheel]";
    parentContainer
      .querySelectorAll(selector)
      .forEach((wheel) => wheel.remove());
  }
};
