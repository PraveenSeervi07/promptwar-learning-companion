import { computeDeterministicTrace, initNavigation } from "/shared.js";

initNavigation();

const elements = {
  challengeList: document.getElementById("viz-challenge-list"),
  customForm: document.getElementById("viz-custom-form"),
  customArray: document.getElementById("viz-custom-array"),
  customTarget: document.getElementById("viz-custom-target"),
  customError: document.getElementById("viz-custom-error"),
  modeBadge: document.getElementById("viz-mode-badge"),
  title: document.getElementById("viz-title"),
  boundsPill: document.getElementById("viz-bounds-pill"),
  targetPill: document.getElementById("viz-target-pill"),
  narration: document.getElementById("viz-step-narration"),
  spacePct: document.getElementById("viz-space-pct"),
  spaceBar: document.getElementById("viz-space-bar"),
  low: document.getElementById("viz-low"),
  mid: document.getElementById("viz-mid"),
  high: document.getElementById("viz-high"),
  comparison: document.getElementById("viz-comparison"),
  range: document.getElementById("viz-range"),
  eliminated: document.getElementById("viz-eliminated"),
  inspected: document.getElementById("viz-inspected"),
  result: document.getElementById("viz-result"),
  prevBtn: document.getElementById("viz-prev-btn"),
  nextBtn: document.getElementById("viz-next-btn"),
  replayBtn: document.getElementById("viz-replay-btn"),
  resetBtn: document.getElementById("viz-reset-btn"),
  arrayCells: document.getElementById("array-cells"),
  traceLog: document.getElementById("viz-trace-log"),
};

let challenges = [];
let activeChallenge = null;
let trace = [];
let stepIndex = 0;
let replayTimer = null;

function stopReplay() {
  if (replayTimer) {
    clearInterval(replayTimer);
    replayTimer = null;
  }
}

function renderChallengeList() {
  elements.challengeList.innerHTML = "";
  for (const ch of challenges) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "challenge-item";
    if (activeChallenge && activeChallenge.id === ch.id) {
      btn.classList.add("is-active");
      btn.setAttribute("aria-current", "true");
    }
    const top = document.createElement("div");
    top.className = "challenge-item-top";
    const title = document.createElement("span");
    title.className = "challenge-item-title";
    title.textContent = ch.id === "official" ? "Hackathon Challenge" : ch.title;
    const diff = document.createElement("span");
    diff.className = "difficulty-pill";
    diff.textContent = ch.difficulty;
    top.append(title, diff);

    const meta = document.createElement("span");
    meta.className = "challenge-item-meta";
    meta.textContent = `${ch.array.length} items · Target ${ch.target}`;
    btn.append(top, meta);
    btn.addEventListener("click", () => selectChallenge(ch));
    elements.challengeList.appendChild(btn);
  }
}

function selectChallenge(ch) {
  stopReplay();
  activeChallenge = ch;
  trace = computeDeterministicTrace(ch.array, ch.target);
  stepIndex = 0;

  elements.modeBadge.textContent = ch.badge || ch.difficulty;
  elements.title.textContent = ch.title;
  elements.boundsPill.textContent = `low = 0, high = ${ch.array.length - 1}`;
  elements.targetPill.textContent = `Target: ${ch.target}`;

  renderChallengeList();
  renderVisualizer();
}

function renderVisualizer() {
  if (!activeChallenge) return;
  const arr = activeChallenge.array;
  const n = arr.length;
  const target = activeChallenge.target;
  const total = trace.length;

  let low = 0;
  let high = n - 1;
  let mid = null;
  let foundIdx = null;
  let compText = "Not started";
  let resultText = "In Progress";
  let narration = `Initial state: low = 0, high = ${high}. Click Next Step to inspect the first midpoint.`;

  if (stepIndex > 0 && total > 0) {
    const s = trace[stepIndex - 1];
    low = s.low;
    high = s.high;
    mid = s.mid;
    if (s.found) {
      foundIdx = s.mid;
      compText = `arr[${s.mid}] (${s.midValue}) === ${target}`;
      resultText = `Found at index ${s.mid}`;
      narration = `Step ${s.step} of ${total}: mid = ${s.mid}, arr[${s.mid}] = ${s.midValue} === ${target}. Target found!`;
    } else if (s.comparison === "less") {
      compText = `arr[${s.mid}] (${s.midValue}) < ${target}`;
      if (stepIndex === total && s.nextLow > s.nextHigh) {
        resultText = "Not Found (-1)";
        narration = `Step ${s.step} of ${total}: arr[${s.mid}] = ${s.midValue} < ${target}, low = ${s.nextLow} > high = ${s.nextHigh}. Target absent (-1).`;
      } else {
        narration = `Step ${s.step} of ${total}: arr[${s.mid}] = ${s.midValue} < ${target}. Next low = ${s.nextLow}, high = ${s.high}.`;
      }
    } else {
      compText = `arr[${s.mid}] (${s.midValue}) > ${target}`;
      if (stepIndex === total && s.nextLow > s.nextHigh) {
        resultText = "Not Found (-1)";
        narration = `Step ${s.step} of ${total}: arr[${s.mid}] = ${s.midValue} > ${target}, high = ${s.nextHigh} < low = ${s.nextLow}. Target absent (-1).`;
      } else {
        narration = `Step ${s.step} of ${total}: arr[${s.mid}] = ${s.midValue} > ${target}. Next high = ${s.nextHigh}, low = ${s.low}.`;
      }
    }
  }

  const remainingCount = Math.max(0, high - low + 1);
  const eliminatedCount = Math.max(0, n - remainingCount);
  const leftPct = (low / n) * 100;
  const widthPct = (remainingCount / n) * 100;

  elements.spaceBar.style.left = `${leftPct}%`;
  elements.spaceBar.style.width = `${widthPct}%`;
  elements.spacePct.textContent = `${Math.round(widthPct)}% (${remainingCount} of ${n} elements)`;

  elements.low.textContent = String(low);
  elements.mid.textContent = mid === null ? "—" : String(mid);
  elements.high.textContent = String(high);
  elements.comparison.textContent = compText;
  elements.range.textContent = `[${low}, ${high}]`;
  elements.eliminated.textContent = `${eliminatedCount} of ${n}`;
  elements.inspected.textContent = `${stepIndex} / ${total}`;
  elements.result.textContent = resultText;
  elements.narration.textContent = narration;

  elements.prevBtn.disabled = stepIndex <= 0;
  elements.nextBtn.disabled = stepIndex >= total;
  elements.resetBtn.disabled = stepIndex === 0;

  elements.arrayCells.innerHTML = "";
  arr.forEach((value, idx) => {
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
    v.textContent = String(value);

    const i = document.createElement("span");
    i.className = "cell-index";
    i.textContent = `[${idx}]`;

    cell.append(ptrs, v, i);
    elements.arrayCells.appendChild(cell);
  });

  elements.traceLog.innerHTML = "";
  if (stepIndex === 0) {
    const li = document.createElement("li");
    li.textContent = "No steps executed yet. Press Next Step or Replay to begin.";
    elements.traceLog.appendChild(li);
  } else {
    for (let k = 0; k < stepIndex; k += 1) {
      const s = trace[k];
      const li = document.createElement("li");
      if (s.found) {
        li.textContent = `Step ${s.step}: low=${s.low}, high=${s.high}, mid=${s.mid} (arr[${s.mid}]=${s.midValue} === ${target}) → Return ${s.mid}.`;
      } else if (s.comparison === "less") {
        li.textContent = `Step ${s.step}: low=${s.low}, high=${s.high}, mid=${s.mid} (arr[${s.mid}]=${s.midValue} < ${target}) → Update low = ${s.nextLow}.`;
      } else {
        li.textContent = `Step ${s.step}: low=${s.low}, high=${s.high}, mid=${s.mid} (arr[${s.mid}]=${s.midValue} > ${target}) → Update high = ${s.nextHigh}.`;
      }
      elements.traceLog.appendChild(li);
    }
  }
}

elements.prevBtn.addEventListener("click", () => {
  stopReplay();
  if (stepIndex > 0) {
    stepIndex -= 1;
    renderVisualizer();
  }
});

elements.nextBtn.addEventListener("click", () => {
  stopReplay();
  if (stepIndex < trace.length) {
    stepIndex += 1;
    renderVisualizer();
  }
});

elements.resetBtn.addEventListener("click", () => {
  stopReplay();
  stepIndex = 0;
  renderVisualizer();
});

elements.replayBtn.addEventListener("click", () => {
  stopReplay();
  stepIndex = 0;
  renderVisualizer();
  replayTimer = setInterval(() => {
    if (stepIndex < trace.length) {
      stepIndex += 1;
      renderVisualizer();
    } else {
      stopReplay();
    }
  }, 900);
});

elements.customForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  elements.customError.hidden = true;
  try {
    const res = await fetch("/api/challenge/custom", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        arrayInput: elements.customArray.value,
        targetInput: elements.customTarget.value,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      elements.customError.hidden = false;
      elements.customError.textContent = data.error || "Invalid custom input.";
      return;
    }
    selectChallenge(data.practiceProblem);
  } catch {
    elements.customError.hidden = false;
    elements.customError.textContent = "Unable to validate custom array.";
  }
});

fetch("/api/challenge")
  .then((r) => r.json())
  .then((data) => {
    challenges = data.challenges || [];
    selectChallenge(data.practiceProblem);
  })
  .catch(() => {
    elements.narration.textContent = "Unable to load challenges from server.";
  });
