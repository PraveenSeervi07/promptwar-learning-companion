const elements = {
  officialList: document.getElementById("official-challenge-list"),
  practiceList: document.getElementById("practice-challenge-list"),
  customForm: document.getElementById("custom-challenge-form"),
  customArrayInput: document.getElementById("custom-array-input"),
  customTargetInput: document.getElementById("custom-target-input"),
  customBuildBtn: document.getElementById("custom-build-btn"),
  customError: document.getElementById("custom-error"),

  conceptSummary: document.getElementById("concept-summary"),
  conceptComplexity: document.getElementById("concept-complexity"),
  conceptSteps: document.getElementById("concept-steps"),
  conceptPitfall: document.getElementById("concept-pitfall"),

  challengeModeBadge: document.getElementById("challenge-mode-badge"),
  challengeDifficultyBadge: document.getElementById("challenge-difficulty-badge"),
  practiceTitle: document.getElementById("practice-title"),
  practicePrompt: document.getElementById("practice-prompt"),
  practiceTarget: document.getElementById("practice-target"),
  practiceBounds: document.getElementById("practice-bounds"),

  vizNarration: document.getElementById("viz-step-narration"),
  vizLow: document.getElementById("viz-low"),
  vizMid: document.getElementById("viz-mid"),
  vizHigh: document.getElementById("viz-high"),
  vizComparison: document.getElementById("viz-comparison"),
  vizRange: document.getElementById("viz-range"),
  vizEliminated: document.getElementById("viz-eliminated"),
  vizInspected: document.getElementById("viz-inspected"),
  vizResult: document.getElementById("viz-result"),
  vizPrevBtn: document.getElementById("viz-prev-btn"),
  vizNextBtn: document.getElementById("viz-next-btn"),
  vizReplayBtn: document.getElementById("viz-replay-btn"),
  vizResetBtn: document.getElementById("viz-reset-btn"),
  arrayCells: document.getElementById("array-cells"),

  turnsCounter: document.getElementById("turns-counter"),
  hintsCounter: document.getElementById("hints-counter"),
  clarificationsCounter: document.getElementById("clarifications-counter"),
  turnsBar: document.getElementById("turns-bar"),
  hintsBar: document.getElementById("hints-bar"),
  clarificationsBar: document.getElementById("clarifications-bar"),
  runStatusPill: document.getElementById("run-status-pill"),
  providerBadge: document.getElementById("provider-badge"),
  conversationLog: document.getElementById("conversation-log"),
  loadingIndicator: document.getElementById("loading-indicator"),
  learnerForm: document.getElementById("learner-form"),
  learnerInput: document.getElementById("learner-input"),
  charCounter: document.getElementById("char-counter"),
  submitBtn: document.getElementById("submit-btn"),
  askDoubtBtn: document.getElementById("ask-doubt-btn"),
  requestHintBtn: document.getElementById("request-hint-btn"),
  showSolutionBtn: document.getElementById("show-solution-btn"),
  languageSelect: document.getElementById("language-select"),
  newRunBtn: document.getElementById("new-run-btn"),
  formError: document.getElementById("form-error"),

  assessmentCard: document.getElementById("assessment-card"),
  understandingBadge: document.getElementById("understanding-badge"),
  assessmentSummary: document.getElementById("assessment-summary"),
  strengthsBlock: document.getElementById("strengths-block"),
  strengthsList: document.getElementById("strengths-list"),
  misconceptionsBlock: document.getElementById("misconceptions-block"),
  misconceptionsList: document.getElementById("misconceptions-list"),
  hintsUsedBlock: document.getElementById("hints-used-block"),
  hintsUsedList: document.getElementById("hints-used-list"),
  assessmentRecommendation: document.getElementById("assessment-recommendation"),
  solutionBlock: document.getElementById("solution-block"),
  solutionHeading: document.getElementById("solution-heading"),
  solutionSteps: document.getElementById("solution-steps"),

  enterThinkFirstBtn: document.getElementById("enter-thinkfirst-btn"),
  tutorWorkspace: document.getElementById("tutor-workspace"),
  thinkFirstWorkspace: document.getElementById("thinkfirst-workspace"),
  tfStarterList: document.getElementById("tf-starter-list"),
  tfStartForm: document.getElementById("tf-start-form"),
  tfProblemInput: document.getElementById("tf-problem-input"),
  tfStartBtn: document.getElementById("tf-start-btn"),
  tfNewSessionBtn: document.getElementById("tf-new-session-btn"),
  tfProviderBadge: document.getElementById("tf-provider-badge"),
  tfStartError: document.getElementById("tf-start-error"),
  tfSessionPanel: document.getElementById("tf-session-panel"),
  tfProblemTitle: document.getElementById("tf-problem-title"),
  tfProblemObjective: document.getElementById("tf-problem-objective"),
  tfStepCounter: document.getElementById("tf-step-counter"),
  tfLanguageSelect: document.getElementById("tf-language-select"),
  tfWrongCounter: document.getElementById("tf-wrong-counter"),
  tfWrongBar: document.getElementById("tf-wrong-bar"),
  tfCompletedList: document.getElementById("tf-completed-list"),
  tfRemainingList: document.getElementById("tf-remaining-list"),
  tfCurrentStepBadge: document.getElementById("tf-current-step-badge"),
  tfSessionStatus: document.getElementById("tf-session-status"),
  tfGuidingQuestion: document.getElementById("tf-guiding-question"),
  tfHistoryLog: document.getElementById("tf-history-log"),
  tfLoading: document.getElementById("tf-loading"),
  tfRevealGate: document.getElementById("tf-reveal-gate"),
  tfRevealStepBtn: document.getElementById("tf-reveal-step-btn"),
  tfRevealSolutionBtn: document.getElementById("tf-reveal-solution-btn"),
  tfContinueBtn: document.getElementById("tf-continue-btn"),
  tfTurnForm: document.getElementById("tf-turn-form"),
  tfResponseInput: document.getElementById("tf-response-input"),
  tfSubmitBtn: document.getElementById("tf-submit-btn"),
  tfTurnError: document.getElementById("tf-turn-error"),
  tfRevealedStepsCard: document.getElementById("tf-revealed-steps-card"),
  tfRevealedStepsList: document.getElementById("tf-revealed-steps-list"),
  tfSolutionCard: document.getElementById("tf-solution-card"),
  tfFinalSummary: document.getElementById("tf-final-summary"),
  tfMisconceptionsWrap: document.getElementById("tf-misconceptions-wrap"),
  tfMisconceptionsList: document.getElementById("tf-misconceptions-list"),
  tfFullSolutionWrap: document.getElementById("tf-full-solution-wrap"),
  tfSolUnderstanding: document.getElementById("tf-sol-understanding"),
  tfSolApproach: document.getElementById("tf-sol-approach"),
  tfSolReasoning: document.getElementById("tf-sol-reasoning"),
  tfSolAlgorithm: document.getElementById("tf-sol-algorithm"),
  tfSolCode: document.getElementById("tf-sol-code"),
  tfSolComplexity: document.getElementById("tf-sol-complexity"),
};

let stateToken = null;
let isBusy = false;
let challengesCatalog = [];
let activeChallenge = null;
let vizTrace = [];
let vizStepIndex = 0; // 0 = initial state before any middle inspection; 1..vizTrace.length = after step k
let replayTimer = null;
let tfStateToken = null;
let tfBusy = false;

function computeDeterministicTrace(array, target) {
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

function stopReplay() {
  if (replayTimer) {
    clearInterval(replayTimer);
    replayTimer = null;
  }
}

function renderVisualizer() {
  if (!activeChallenge) return;
  const arr = activeChallenge.array;
  const target = activeChallenge.target;
  const totalSteps = vizTrace.length;

  let low = 0;
  let high = arr.length - 1;
  let mid = null;
  let comparisonText = "Not started";
  let resultText = "In Progress";
  let narration = `Initial state: low = 0, high = ${high}. Click Next Step to inspect the first midpoint.`;
  let foundIndex = null;

  if (vizStepIndex > 0 && totalSteps > 0) {
    const step = vizTrace[vizStepIndex - 1];
    low = step.low;
    high = step.high;
    mid = step.mid;

    if (step.found) {
      foundIndex = step.mid;
      comparisonText = `arr[${step.mid}] (${step.midValue}) === ${target}`;
      resultText = `Found at index ${step.mid}`;
      narration = `Step ${step.step} of ${totalSteps}: mid = ${step.mid}, array[${step.mid}] = ${step.midValue} matches target ${target}. Return index ${step.mid}.`;
    } else if (step.comparison === "less") {
      comparisonText = `arr[${step.mid}] (${step.midValue}) < ${target}`;
      const isLast = vizStepIndex === totalSteps;
      if (isLast && step.nextLow > step.nextHigh) {
        resultText = "Not Found (-1)";
        narration = `Step ${step.step} of ${totalSteps}: arr[${step.mid}] = ${step.midValue} < ${target}, so low becomes ${step.nextLow} (> high ${step.nextHigh}). Target not found (-1).`;
      } else {
        narration = `Step ${step.step} of ${totalSteps}: mid = ${step.mid}, array[${step.mid}] = ${step.midValue} < ${target}. Next low = ${step.nextLow}, high stays ${step.high}.`;
      }
    } else {
      comparisonText = `arr[${step.mid}] (${step.midValue}) > ${target}`;
      const isLast = vizStepIndex === totalSteps;
      if (isLast && step.nextLow > step.nextHigh) {
        resultText = "Not Found (-1)";
        narration = `Step ${step.step} of ${totalSteps}: arr[${step.mid}] = ${step.midValue} > ${target}, so high becomes ${step.nextHigh} (< low ${step.nextLow}). Target not found (-1).`;
      } else {
        narration = `Step ${step.step} of ${totalSteps}: mid = ${step.mid}, array[${step.mid}] = ${step.midValue} > ${target}. Next high = ${step.nextHigh}, low stays ${step.low}.`;
      }
    }
  }

  elements.vizLow.textContent = String(low);
  elements.vizMid.textContent = mid === null ? "—" : String(mid);
  elements.vizHigh.textContent = String(high);
  elements.vizComparison.textContent = comparisonText;
  elements.vizRange.textContent = `[${low}, ${high}]`;
  const remainingCount = Math.max(0, high - low + 1);
  const eliminatedCount = Math.max(0, arr.length - remainingCount);
  elements.vizEliminated.textContent = `${eliminatedCount} of ${arr.length}`;
  elements.vizInspected.textContent = `${vizStepIndex} / ${totalSteps}`;
  elements.vizResult.textContent = resultText;
  elements.vizNarration.textContent = narration;

  elements.vizPrevBtn.disabled = vizStepIndex <= 0;
  elements.vizNextBtn.disabled = vizStepIndex >= totalSteps;
  elements.vizResetBtn.disabled = vizStepIndex === 0;
  elements.vizReplayBtn.disabled = totalSteps === 0;

  elements.arrayCells.innerHTML = "";
  arr.forEach((value, idx) => {
    const cell = document.createElement("div");
    cell.className = "array-cell";
    cell.setAttribute("role", "listitem");

    const inRange = idx >= low && idx <= high;
    if (inRange) {
      cell.classList.add("is-candidate");
    } else {
      cell.classList.add("is-eliminated");
    }
    if (mid === idx) {
      cell.classList.add("is-mid");
    }
    if (foundIndex === idx) {
      cell.classList.add("is-found");
    }

    const pointers = document.createElement("div");
    pointers.className = "cell-pointers";
    if (idx === low) {
      const tag = document.createElement("span");
      tag.className = "ptr-tag ptr-low";
      tag.textContent = "L";
      pointers.appendChild(tag);
    }
    if (idx === mid) {
      const tag = document.createElement("span");
      tag.className = "ptr-tag ptr-mid";
      tag.textContent = "M";
      pointers.appendChild(tag);
    }
    if (idx === high) {
      const tag = document.createElement("span");
      tag.className = "ptr-tag ptr-high";
      tag.textContent = "H";
      pointers.appendChild(tag);
    }

    const valSpan = document.createElement("span");
    valSpan.className = "cell-value";
    valSpan.textContent = String(value);

    const idxSpan = document.createElement("span");
    idxSpan.className = "cell-index";
    idxSpan.textContent = `[${idx}]`;

    cell.append(pointers, valSpan, idxSpan);
    elements.arrayCells.appendChild(cell);
  });
}

function renderChallengeLibrary() {
  elements.officialList.innerHTML = "";
  elements.practiceList.innerHTML = "";

  for (const ch of challengesCatalog) {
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
    btn.addEventListener("click", () => selectChallengeById(ch.id));

    if (ch.mode === "official") {
      elements.officialList.appendChild(btn);
    } else {
      elements.practiceList.appendChild(btn);
    }
  }
}

function setActiveChallenge(challenge) {
  stopReplay();
  activeChallenge = challenge;
  vizTrace = computeDeterministicTrace(challenge.array, challenge.target);
  vizStepIndex = 0;

  elements.practiceTitle.textContent = challenge.title;
  elements.practicePrompt.textContent = challenge.prompt;
  elements.practiceTarget.textContent = `Target: ${challenge.target}`;
  elements.practiceBounds.textContent = `low = 0, high = ${challenge.array.length - 1}`;
  elements.challengeModeBadge.textContent =
    challenge.mode === "official"
      ? "Hackathon Challenge"
      : challenge.mode === "custom"
        ? "Custom Challenge"
        : "Practice Mode";
  elements.challengeModeBadge.className = `mode-badge ${
    challenge.mode === "official" ? "mode-official" : "mode-practice"
  }`;
  elements.challengeDifficultyBadge.textContent = challenge.difficulty;

  renderChallengeLibrary();
  renderVisualizer();
}

function appendMessage(role, label, text) {
  const wrapper = document.createElement("div");
  wrapper.className = `msg ${role === "learner" ? "msg-learner" : "msg-tutor"}`;

  const meta = document.createElement("div");
  meta.className = "msg-meta";
  meta.textContent = label;

  const p = document.createElement("p");
  p.textContent = text;

  wrapper.append(meta, p);
  elements.conversationLog.appendChild(wrapper);
  elements.conversationLog.scrollTop = elements.conversationLog.scrollHeight;
}

function resetConversationLog() {
  if (!activeChallenge) return;
  elements.conversationLog.innerHTML = "";
  appendMessage(
    "tutor",
    "AI Companion",
    `Walk me through how Binary Search checks for target ${activeChallenge.target} in [${activeChallenge.array.join(
      ", "
    )}] (starting with low = 0 and high = ${Math.max(
      activeChallenge.array.length - 1,
      0
    )}). Which middle index do you inspect first, and how do low and high update?`
  );
}

function updateCharCounter() {
  elements.charCounter.textContent = `${elements.learnerInput.value.length} / 2000`;
}

function renderFeedbackList(container, listEl, items) {
  listEl.innerHTML = "";
  if (!Array.isArray(items) || items.length === 0) {
    container.hidden = true;
    return;
  }
  container.hidden = false;
  for (const item of items) {
    const li = document.createElement("li");
    li.textContent = item;
    listEl.appendChild(li);
  }
}

function applyRunState(state) {
  elements.turnsCounter.textContent = `${state.turnsUsed} / ${state.maxTurns}`;
  elements.hintsCounter.textContent = `${state.hintsUsed} / ${state.maxHints}`;
  elements.clarificationsCounter.textContent = `${state.clarificationsUsed} / ${state.maxClarifications}`;

  elements.turnsBar.style.width = `${(state.turnsUsed / state.maxTurns) * 100}%`;
  elements.hintsBar.style.width = `${(state.hintsUsed / state.maxHints) * 100}%`;
  elements.clarificationsBar.style.width = `${
    (state.clarificationsUsed / state.maxClarifications) * 100
  }%`;

  if (state.fallbackUsed) {
    elements.providerBadge.textContent = "Rule-Based Fallback (AI Unavailable)";
    elements.providerBadge.className = "status-pill status-fallback";
  } else if (state.providerStatus === "gemini-live") {
    elements.providerBadge.textContent = "AI Provider: Gemini Live";
    elements.providerBadge.className = "status-pill status-live";
  } else {
    elements.providerBadge.textContent = "AI Provider: Ready";
    elements.providerBadge.className = "status-pill status-neutral";
  }

  elements.runStatusPill.textContent = state.runEnded ? "Run Complete" : "In Progress";
  elements.runStatusPill.className = `status-pill ${
    state.runEnded ? "status-live" : "status-active"
  }`;

  elements.submitBtn.disabled = isBusy || state.runEnded;
  elements.askDoubtBtn.disabled = isBusy || state.runEnded;
  elements.requestHintBtn.disabled = isBusy || state.runEnded;
  elements.showSolutionBtn.disabled = isBusy || state.runEnded;
  elements.learnerInput.disabled = isBusy || state.runEnded;
  elements.loadingIndicator.hidden = !isBusy;

  if (state.runEnded) {
    elements.assessmentCard.hidden = false;
    elements.understandingBadge.textContent = state.understandingLabel || "";
    elements.understandingBadge.className = "understanding-badge";
    if (state.understandingLabel === "Demonstrated Understanding") {
      elements.understandingBadge.classList.add("badge-demonstrated");
    } else if (state.understandingLabel === "Developing") {
      elements.understandingBadge.classList.add("badge-developing");
    } else {
      elements.understandingBadge.classList.add("badge-started");
    }

    elements.assessmentSummary.textContent = state.summary || "";
    elements.assessmentRecommendation.textContent =
      state.nextStepRecommendation || "";

    renderFeedbackList(elements.strengthsBlock, elements.strengthsList, state.strengths);
    renderFeedbackList(
      elements.misconceptionsBlock,
      elements.misconceptionsList,
      state.misconceptions
    );
    renderFeedbackList(
      elements.hintsUsedBlock,
      elements.hintsUsedList,
      state.hintsDelivered
    );

    if (state.referenceSolution && Array.isArray(state.referenceSolution.traceSteps)) {
      elements.solutionBlock.hidden = false;
      elements.solutionHeading.textContent = `Reference Solution (${state.referenceSolution.inspectedCount} inspected middle element${
        state.referenceSolution.inspectedCount === 1 ? "" : "s"
      })`;
      elements.solutionSteps.innerHTML = "";
      for (const step of state.referenceSolution.traceSteps) {
        const li = document.createElement("li");
        li.textContent = step;
        elements.solutionSteps.appendChild(li);
      }
    } else {
      elements.solutionBlock.hidden = true;
      elements.solutionSteps.innerHTML = "";
    }
  } else {
    elements.assessmentCard.hidden = true;
    elements.solutionBlock.hidden = true;
    elements.solutionSteps.innerHTML = "";
  }
}

function setError(message) {
  elements.formError.hidden = !message;
  elements.formError.textContent = message || "";
}

function setCustomError(message) {
  elements.customError.hidden = !message;
  elements.customError.textContent = message || "";
}

async function initChallenge() {
  try {
    const res = await fetch("/api/challenge");
    if (!res.ok) throw new Error("Failed to load challenge.");
    const data = await res.json();

    elements.conceptSummary.textContent = data.conceptCard.summary;
    elements.conceptComplexity.textContent = data.conceptCard.complexity;
    elements.conceptPitfall.textContent = data.conceptCard.pitfall;
    elements.conceptSteps.innerHTML = "";
    for (const step of data.conceptCard.steps) {
      const li = document.createElement("li");
      li.textContent = step;
      elements.conceptSteps.appendChild(li);
    }

    challengesCatalog = data.challenges || [];
    renderThinkFirstStarters(data.thinkFirstStarters || []);
    stateToken = data.stateToken;
    setActiveChallenge(data.practiceProblem);
    resetConversationLog();
    updateCharCounter();
    applyRunState(data.state);
  } catch (err) {
    setError(err.message || "Unable to load challenge.");
  }
}

async function startFreshRun(payload) {
  if (isBusy) return;
  isBusy = true;
  setError("");
  setCustomError("");
  applyRunState({
    turnsUsed: 0,
    maxTurns: 3,
    hintsUsed: 0,
    maxHints: 2,
    clarificationsUsed: 0,
    maxClarifications: 1,
    runEnded: false,
    providerStatus: "ready",
    fallbackUsed: false,
  });

  try {
    const res = await fetch("/api/run/new", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Could not start new run.");
    }

    stateToken = data.stateToken;
    elements.learnerInput.value = "";
    updateCharCounter();
    setActiveChallenge(data.practiceProblem);
    resetConversationLog();
    isBusy = false;
    applyRunState(data.state);
  } catch (err) {
    isBusy = false;
    setError(err.message || "Could not start new run.");
  }
}

async function selectChallengeById(challengeId) {
  setAppMode("binary-search");
  await startFreshRun({ challengeId });
}

async function sendTutorAction(action, message = "") {
  if (isBusy || !stateToken) return;
  isBusy = true;
  setError("");
  elements.submitBtn.disabled = true;
  elements.askDoubtBtn.disabled = true;
  elements.requestHintBtn.disabled = true;
  elements.showSolutionBtn.disabled = true;
  elements.loadingIndicator.hidden = false;

  if (action === "submit" || action === "ask_doubt") {
    const prefix = action === "ask_doubt" ? "You (Doubt)" : "You";
    appendMessage("learner", prefix, message.trim() ? message : "(empty response)");
  } else if (action === "request_hint") {
    appendMessage("learner", "You", "(Requested a progressive hint)");
  }

  try {
    const language = elements.languageSelect ? elements.languageSelect.value : "english";
    const res = await fetch("/api/tutor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stateToken, action, message, language }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Request failed.");
    }

    stateToken = data.stateToken;
    let label = "AI Companion";
    if (data.responseType === "hint" && data.hintLevel) {
      label = `AI Companion · Hint ${data.hintLevel}`;
    } else if (data.responseType === "clarification") {
      label = "AI Companion · Clarification";
    } else if (data.responseType === "summary") {
      label = "AI Companion · Summary";
    } else if (data.responseType === "solution") {
      label = "AI Companion · Solution Revealed";
    }
    if (data.fallbackUsed) {
      label += " (Rule-Based Fallback)";
    }

    appendMessage("tutor", label, data.tutorMessage);
    if (action === "submit" || action === "ask_doubt") {
      elements.learnerInput.value = "";
      updateCharCounter();
    }
    isBusy = false;
    applyRunState(data.state);
  } catch (err) {
    isBusy = false;
    elements.loadingIndicator.hidden = true;
    setError(err.message || "Unable to reach the tutor server.");
    elements.submitBtn.disabled = false;
    elements.askDoubtBtn.disabled = false;
    elements.requestHintBtn.disabled = false;
    elements.showSolutionBtn.disabled = false;
  }
}

elements.learnerForm.addEventListener("submit", (event) => {
  event.preventDefault();
  sendTutorAction("submit", elements.learnerInput.value);
});

elements.learnerInput.addEventListener("input", updateCharCounter);

elements.learnerInput.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
    event.preventDefault();
    if (!elements.submitBtn.disabled) {
      sendTutorAction("submit", elements.learnerInput.value);
    }
  }
});

elements.askDoubtBtn.addEventListener("click", () => {
  sendTutorAction("ask_doubt", elements.learnerInput.value);
});

elements.requestHintBtn.addEventListener("click", () => {
  sendTutorAction("request_hint", elements.learnerInput.value);
});

elements.showSolutionBtn.addEventListener("click", () => {
  sendTutorAction("show_solution");
});

elements.newRunBtn.addEventListener("click", () => {
  if (!activeChallenge) {
    startFreshRun({ challengeId: "official" });
    return;
  }
  if (activeChallenge.mode === "custom") {
    startFreshRun({
      customArray: activeChallenge.array,
      customTarget: activeChallenge.target,
    });
  } else {
    startFreshRun({ challengeId: activeChallenge.id });
  }
});

elements.customForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (isBusy) return;
  setCustomError("");
  const arrayInput = elements.customArrayInput.value;
  const targetInput = elements.customTargetInput.value;

  try {
    const res = await fetch("/api/challenge/custom", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ arrayInput, targetInput }),
    });
    const data = await res.json();
    if (!res.ok) {
      setCustomError(data.error || "Invalid custom challenge input.");
      return;
    }

    stateToken = data.stateToken;
    elements.learnerInput.value = "";
    updateCharCounter();
    setActiveChallenge(data.practiceProblem);
    resetConversationLog();
    applyRunState(data.state);
  } catch (err) {
    setCustomError(err.message || "Unable to build custom challenge.");
  }
});

elements.vizPrevBtn.addEventListener("click", () => {
  stopReplay();
  if (vizStepIndex > 0) {
    vizStepIndex -= 1;
    renderVisualizer();
  }
});

elements.vizNextBtn.addEventListener("click", () => {
  stopReplay();
  if (vizStepIndex < vizTrace.length) {
    vizStepIndex += 1;
    renderVisualizer();
  }
});

elements.vizResetBtn.addEventListener("click", () => {
  stopReplay();
  vizStepIndex = 0;
  renderVisualizer();
});

elements.vizReplayBtn.addEventListener("click", () => {
  stopReplay();
  vizStepIndex = 0;
  renderVisualizer();
  replayTimer = setInterval(() => {
    if (vizStepIndex < vizTrace.length) {
      vizStepIndex += 1;
      renderVisualizer();
    } else {
      stopReplay();
    }
  }, 900);
});

/* ---------------- ThinkFirst AI Mode ---------------- */

function setAppMode(mode) {
  const isThinkFirst = mode === "thinkfirst";
  elements.tutorWorkspace.hidden = isThinkFirst;
  elements.thinkFirstWorkspace.hidden = !isThinkFirst;
  elements.enterThinkFirstBtn.classList.toggle("is-active", isThinkFirst);
  if (isThinkFirst) {
    elements.practiceTitle.textContent = "ThinkFirst AI Coach";
    elements.challengeModeBadge.textContent = "ThinkFirst Mode";
    elements.challengeModeBadge.className = "mode-badge mode-official";
    elements.challengeDifficultyBadge.textContent = "Socratic Reasoning";
  } else if (activeChallenge) {
    setActiveChallenge(activeChallenge);
  }
}

function renderThinkFirstStarters(starters) {
  elements.tfStarterList.innerHTML = "";
  for (const item of starters) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-secondary";
    btn.textContent = `${item.title} (${item.difficulty})`;
    btn.addEventListener("click", () => {
      elements.tfProblemInput.value = item.prompt;
      elements.tfStartError.hidden = true;
    });
    elements.tfStarterList.appendChild(btn);
  }
}

function applyThinkFirstState(state) {
  elements.tfSessionPanel.hidden = false;
  elements.tfNewSessionBtn.hidden = false;
  elements.tfProblemTitle.textContent = state.problemTitle;
  elements.tfProblemObjective.textContent = state.objective;
  elements.tfStepCounter.textContent = `Step ${state.currentStepNumber} of ${state.totalSteps}`;
  elements.tfWrongCounter.textContent = `${state.wrongAttempts} / ${state.wrongLimit}`;
  elements.tfWrongBar.style.width = `${Math.min(
    (state.wrongAttempts / state.wrongLimit) * 100,
    100
  )}%`;

  if (state.fallbackUsed) {
    elements.tfProviderBadge.textContent = "Rule-Based Fallback";
    elements.tfProviderBadge.className = "status-pill status-fallback";
  } else if (state.providerStatus === "gemini-live") {
    elements.tfProviderBadge.textContent = "AI Provider: Gemini Live";
    elements.tfProviderBadge.className = "status-pill status-live";
  }

  elements.tfCompletedList.innerHTML = "";
  if (state.completedSteps.length === 0) {
    const li = document.createElement("li");
    li.textContent = "None yet";
    elements.tfCompletedList.appendChild(li);
  } else {
    for (const step of state.completedSteps) {
      const li = document.createElement("li");
      li.textContent = `${step.title}${step.revealed ? " (revealed)" : ""}`;
      elements.tfCompletedList.appendChild(li);
    }
  }

  elements.tfRemainingList.innerHTML = "";
  if (state.remainingSteps.length === 0) {
    const li = document.createElement("li");
    li.textContent = "All steps completed";
    elements.tfRemainingList.appendChild(li);
  } else {
    for (const step of state.remainingSteps) {
      const li = document.createElement("li");
      li.textContent = step.title;
      elements.tfRemainingList.appendChild(li);
    }
  }

  if (state.currentStep) {
    elements.tfCurrentStepBadge.textContent = `Step ${state.currentStepNumber}: ${state.currentStep.title}`;
  }
  elements.tfGuidingQuestion.textContent = state.currentGuidingQuestion || "";
  elements.tfSessionStatus.textContent = state.sessionCompleted ? "Complete" : "Reasoning";
  elements.tfSessionStatus.className = `status-pill ${
    state.sessionCompleted ? "status-live" : "status-active"
  }`;

  elements.tfHistoryLog.innerHTML = "";
  for (const item of state.history || []) {
    const uWrap = document.createElement("div");
    uWrap.className = "msg msg-learner";
    const uMeta = document.createElement("div");
    uMeta.className = "msg-meta";
    uMeta.textContent = `Step ${item.stepNumber} · You`;
    const uP = document.createElement("p");
    uP.textContent = item.learnerMessage;
    uWrap.append(uMeta, uP);

    const tWrap = document.createElement("div");
    tWrap.className = "msg msg-tutor";
    const tMeta = document.createElement("div");
    tMeta.className = "msg-meta";
    tMeta.textContent = `ThinkFirst AI · ${item.verdict}`;
    const tP = document.createElement("p");
    tP.textContent = item.tutorMessage;
    tWrap.append(tMeta, tP);

    elements.tfHistoryLog.append(uWrap, tWrap);
  }
  elements.tfHistoryLog.scrollTop = elements.tfHistoryLog.scrollHeight;

  elements.tfRevealGate.hidden = !state.revealOptionsUnlocked;
  elements.tfSubmitBtn.disabled = tfBusy || state.sessionCompleted;
  elements.tfResponseInput.disabled = tfBusy || state.sessionCompleted;
  elements.tfLoading.hidden = !tfBusy;

  if (state.revealedSteps && state.revealedSteps.length > 0) {
    elements.tfRevealedStepsCard.hidden = false;
    elements.tfRevealedStepsList.innerHTML = "";
    for (const r of state.revealedSteps) {
      const li = document.createElement("li");
      li.textContent = `${r.title}: ${r.stepExplanation}`;
      elements.tfRevealedStepsList.appendChild(li);
    }
  } else {
    elements.tfRevealedStepsCard.hidden = true;
  }

  if (state.sessionCompleted || state.solutionRevealed) {
    elements.tfSolutionCard.hidden = false;
    elements.tfFinalSummary.textContent = state.finalSummary || "";
    if (state.misconceptions && state.misconceptions.length > 0) {
      elements.tfMisconceptionsWrap.hidden = false;
      elements.tfMisconceptionsList.innerHTML = "";
      for (const m of state.misconceptions) {
        const li = document.createElement("li");
        li.textContent = m;
        elements.tfMisconceptionsList.appendChild(li);
      }
    } else {
      elements.tfMisconceptionsWrap.hidden = true;
    }

    if (state.solutionRevealed && state.completeSolution) {
      const sol = state.completeSolution;
      elements.tfFullSolutionWrap.hidden = false;
      elements.tfSolUnderstanding.textContent = sol.problemUnderstanding;
      elements.tfSolApproach.textContent = sol.approach;
      elements.tfSolReasoning.innerHTML = "";
      for (const s of sol.stepByStepReasoning || []) {
        const li = document.createElement("li");
        li.textContent = s;
        elements.tfSolReasoning.appendChild(li);
      }
      elements.tfSolAlgorithm.innerHTML = "";
      for (const a of sol.algorithm || []) {
        const li = document.createElement("li");
        li.textContent = a;
        elements.tfSolAlgorithm.appendChild(li);
      }
      elements.tfSolCode.textContent = sol.code || "";
      elements.tfSolComplexity.textContent = `Time: ${sol.timeComplexity} · Space: ${sol.spaceComplexity}`;
    } else {
      elements.tfFullSolutionWrap.hidden = true;
    }
  } else {
    elements.tfSolutionCard.hidden = true;
  }
}

elements.enterThinkFirstBtn.addEventListener("click", () => {
  setAppMode("thinkfirst");
});

elements.tfNewSessionBtn.addEventListener("click", () => {
  tfStateToken = null;
  elements.tfSessionPanel.hidden = true;
  elements.tfNewSessionBtn.hidden = true;
  elements.tfProblemInput.focus();
});

elements.tfStartForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (tfBusy) return;
  tfBusy = true;
  elements.tfStartBtn.disabled = true;
  elements.tfStartError.hidden = true;

  try {
    const res = await fetch("/api/thinkfirst/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        problemText: elements.tfProblemInput.value,
        language: elements.tfLanguageSelect.value,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Could not start ThinkFirst session.");
    }
    tfStateToken = data.stateToken;
    tfBusy = false;
    elements.tfStartBtn.disabled = false;
    applyThinkFirstState(data.state);
  } catch (err) {
    tfBusy = false;
    elements.tfStartBtn.disabled = false;
    elements.tfStartError.hidden = false;
    elements.tfStartError.textContent = err.message || "Unable to start session.";
  }
});

async function submitThinkFirstTurn() {
  if (tfBusy || !tfStateToken) return;
  tfBusy = true;
  elements.tfTurnError.hidden = true;
  elements.tfSubmitBtn.disabled = true;
  elements.tfLoading.hidden = false;

  try {
    const res = await fetch("/api/thinkfirst/turn", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        stateToken: tfStateToken,
        message: elements.tfResponseInput.value,
        language: elements.tfLanguageSelect.value,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Could not evaluate reasoning.");
    }
    tfStateToken = data.stateToken;
    if (!data.preserveInput && data.responseType !== "empty") {
      elements.tfResponseInput.value = "";
    }
    if (data.technicalError) {
      elements.tfTurnError.hidden = false;
      elements.tfTurnError.textContent = data.tutorMessage;
    }
    tfBusy = false;
    applyThinkFirstState(data.state);
  } catch (err) {
    tfBusy = false;
    elements.tfLoading.hidden = true;
    elements.tfSubmitBtn.disabled = false;
    elements.tfTurnError.hidden = false;
    elements.tfTurnError.textContent = err.message || "Error evaluating reasoning.";
  }
}

elements.tfTurnForm.addEventListener("submit", (event) => {
  event.preventDefault();
  submitThinkFirstTurn();
});

elements.tfResponseInput.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
    event.preventDefault();
    if (!elements.tfSubmitBtn.disabled) {
      submitThinkFirstTurn();
    }
  }
});

async function sendThinkFirstAction(action) {
  if (tfBusy || !tfStateToken) return;
  tfBusy = true;
  elements.tfTurnError.hidden = true;
  try {
    const res = await fetch("/api/thinkfirst/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stateToken: tfStateToken, action }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Action failed.");
    }
    tfStateToken = data.stateToken;
    tfBusy = false;
    applyThinkFirstState(data.state);
  } catch (err) {
    tfBusy = false;
    elements.tfTurnError.hidden = false;
    elements.tfTurnError.textContent = err.message || "Could not perform action.";
  }
}

elements.tfRevealStepBtn.addEventListener("click", () => sendThinkFirstAction("reveal_step"));
elements.tfRevealSolutionBtn.addEventListener("click", () =>
  sendThinkFirstAction("reveal_solution")
);
elements.tfContinueBtn.addEventListener("click", () => sendThinkFirstAction("continue_trying"));

initChallenge();
