import { computeDeterministicTrace, initNavigation } from "/shared.js";

initNavigation();

const OFFICIAL_ARRAY = [3, 8, 12, 17, 23, 31, 38, 42, 56];
const OFFICIAL_TARGET = 31;
const trace = computeDeterministicTrace(OFFICIAL_ARRAY, OFFICIAL_TARGET);

let stepIdx = 0;
let playTimer = null;

const cellsEl = document.getElementById("hero-array-cells");
const narrationEl = document.getElementById("hero-narration");
const spaceBarEl = document.getElementById("hero-space-bar");
const spacePctEl = document.getElementById("hero-space-pct");
const pointersEl = document.getElementById("hero-pointers");
const comparisonEl = document.getElementById("hero-comparison");
const inspectedEl = document.getElementById("hero-inspected");
const stepBtn = document.getElementById("hero-step-btn");
const playBtn = document.getElementById("hero-play-btn");
const resetBtn = document.getElementById("hero-reset-btn");

function stopPlay() {
  if (playTimer) {
    clearInterval(playTimer);
    playTimer = null;
    playBtn.textContent = "Play Trace";
  }
}

function renderHeroPreview() {
  const n = OFFICIAL_ARRAY.length;
  let low = 0;
  let high = n - 1;
  let mid = null;
  let foundIdx = null;
  let compText = "Ready";
  let narration =
    "Initial range [0, 8] — click Next Step or Play Trace to watch Binary Search locate 31.";

  if (stepIdx > 0) {
    const s = trace[stepIdx - 1];
    low = s.low;
    high = s.high;
    mid = s.mid;
    if (s.found) {
      foundIdx = s.mid;
      compText = `arr[${s.mid}] = 31 === 31`;
      narration = `Step ${s.step}: mid = ${s.mid}, arr[${s.mid}] = 31 matches target! Return index ${s.mid}.`;
    } else if (s.comparison === "less") {
      compText = `arr[${s.mid}] = ${s.midValue} < 31`;
      narration = `Step ${s.step}: mid = ${s.mid} (${s.midValue} < 31) — discard left half, next low = ${s.nextLow}.`;
    } else {
      compText = `arr[${s.mid}] = ${s.midValue} > 31`;
      narration = `Step ${s.step}: mid = ${s.mid} (${s.midValue} > 31) — discard right half, next high = ${s.nextHigh}.`;
    }
  }

  const leftPct = (low / n) * 100;
  const widthPct = ((high - low + 1) / n) * 100;
  spaceBarEl.style.left = `${leftPct}%`;
  spaceBarEl.style.width = `${widthPct}%`;
  spacePctEl.textContent = `${Math.round(widthPct)}% remaining (${high - low + 1}/${n})`;

  narrationEl.textContent = narration;
  pointersEl.textContent = `${low} / ${mid === null ? "—" : mid} / ${high}`;
  comparisonEl.textContent = compText;
  inspectedEl.textContent = `${stepIdx} / ${trace.length}`;
  stepBtn.disabled = stepIdx >= trace.length;

  cellsEl.innerHTML = "";
  OFFICIAL_ARRAY.forEach((val, idx) => {
    const cell = document.createElement("div");
    cell.className = "array-cell";
    cell.setAttribute("role", "listitem");
    if (idx >= low && idx <= high) cell.classList.add("is-candidate");
    else cell.classList.add("is-eliminated");
    if (idx === mid) cell.classList.add("is-mid");
    if (idx === foundIdx) cell.classList.add("is-found");

    const ptrs = document.createElement("div");
    ptrs.className = "cell-pointers";
    if (idx === low) {
      const t = document.createElement("span");
      t.className = "ptr-tag ptr-low";
      t.textContent = "L";
      ptrs.appendChild(t);
    }
    if (idx === mid) {
      const t = document.createElement("span");
      t.className = "ptr-tag ptr-mid";
      t.textContent = "M";
      ptrs.appendChild(t);
    }
    if (idx === high) {
      const t = document.createElement("span");
      t.className = "ptr-tag ptr-high";
      t.textContent = "H";
      ptrs.appendChild(t);
    }

    const v = document.createElement("span");
    v.className = "cell-value";
    v.textContent = String(val);

    const i = document.createElement("span");
    i.className = "cell-index";
    i.textContent = `[${idx}]`;

    cell.append(ptrs, v, i);
    cellsEl.appendChild(cell);
  });
}

stepBtn.addEventListener("click", () => {
  stopPlay();
  if (stepIdx < trace.length) {
    stepIdx += 1;
    renderHeroPreview();
  }
});

resetBtn.addEventListener("click", () => {
  stopPlay();
  stepIdx = 0;
  renderHeroPreview();
});

playBtn.addEventListener("click", () => {
  if (playTimer) {
    stopPlay();
    return;
  }
  if (stepIdx >= trace.length) stepIdx = 0;
  renderHeroPreview();
  playBtn.textContent = "Pause";
  playTimer = setInterval(() => {
    if (stepIdx < trace.length) {
      stepIdx += 1;
      renderHeroPreview();
    } else {
      stopPlay();
    }
  }, 950);
});

renderHeroPreview();
