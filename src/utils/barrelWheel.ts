import type { Maybe } from "./maybe.js";

export interface BarrelWheelData {
  sequence: string[];
  direction: "up" | "down";
}

// removes all transforms on ancestors, returns a cleanup function that restores them
//
// The cleanup restores each ancestor's *inline* style exactly as it was before.
// It must not write back the computed values: while an ancestor is mid
// `transition: transform` the computed value is an interpolated in-flight
// matrix, and pinning that as the inline style retargets the transition to it,
// so the ancestor ends up permanently stuck at the wrong transform.
export const temporarilyRemoveAncestorsTransform = (
  element: Maybe<Element>,
) => {
  if (!element) {
    return () => {};
  }
  const cache = new Map<
    HTMLElement,
    { transform: string; scale: string; rotate: string; translate: string }
  >();
  let parent = element.parentElement;
  while (parent) {
    const computedStyle = window.getComputedStyle(parent);
    const hasAny = [
      computedStyle.transform,
      computedStyle.scale,
      computedStyle.rotate,
      computedStyle.translate,
    ].some((v) => v !== "none");
    if (hasAny) {
      cache.set(parent, {
        transform: parent.style.transform,
        scale: parent.style.scale,
        rotate: parent.style.rotate,
        translate: parent.style.translate,
      });
      parent.style.transform = "none";
      parent.style.scale = "1";
      parent.style.rotate = "0deg";
      parent.style.translate = "0 0";
    }
    parent = parent.parentElement;
  }
  return () => {
    if (cache.size > 0) {
      cache.forEach(({ transform, scale, rotate, translate }, parent) => {
        parent.style.transform = transform;
        parent.style.scale = scale;
        parent.style.rotate = rotate;
        parent.style.translate = translate;
      });
    }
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
