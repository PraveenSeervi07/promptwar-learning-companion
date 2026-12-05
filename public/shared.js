/**
 * Shared deterministic Binary Search trace & UI helpers for all 5 studio pages.
 */

export function computeDeterministicTrace(array, target) {
  const steps = [];
  let low = 0;
  let high = array.length - 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const midValue = array[mid];
    let comparison = "equal";
    let nextLow = low;
    let nextHigh = high;

    if (midValue === target) {
      comparison = "equal";
    } else if (midValue < target) {
      comparison = "less";
      nextLow = mid + 1;
    } else {
      comparison = "greater";
      nextHigh = mid - 1;
    }

    steps.push({
      step: steps.length + 1,
      low,
      high,
      mid,
      midValue,
      comparison,
      nextLow,
      nextHigh,
      found: midValue === target,
    });

    if (midValue === target) break;
    low = nextLow;
    high = nextHigh;
  }

  return steps;
}

export function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function initNavigation() {
  const toggleBtn = document.getElementById("nav-toggle-btn");
  const navLinks = document.getElementById("primary-nav-links");
  if (!toggleBtn || !navLinks) return;

  toggleBtn.addEventListener("click", () => {
    const expanded = toggleBtn.getAttribute("aria-expanded") === "true";
    toggleBtn.setAttribute("aria-expanded", String(!expanded));
    navLinks.classList.toggle("is-open", !expanded);
  });
}
