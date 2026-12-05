import { initNavigation } from "/shared.js";

initNavigation();

const elements = {
  officialList: document.getElementById("official-challenge-list"),
  practiceList: document.getElementById("practice-challenge-list"),
  customForm: document.getElementById("custom-challenge-form"),
  customArrayInput: document.getElementById("custom-array-input"),
  customTargetInput: document.getElementById("custom-target-input"),
  customError: document.getElementById("custom-error"),

  challengeModeBadge: document.getElementById("challenge-mode-badge"),
  challengeDifficultyBadge: document.getElementById("challenge-difficulty-badge"),
  practiceTitle: document.getElementById("practice-title"),
  practicePrompt: document.getElementById("practice-prompt"),
  practiceTarget: document.getElementById("practice-target"),
  practiceBounds: document.getElementById("practice-bounds"),
  practiceArrayMeta: document.getElementById("practice-array-meta"),
  practiceArrayCells: document.getElementById("practice-array-cells"),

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
};

let stateToken = null;
let isBusy = false;
let challengesCatalog = [];
let activeChallenge = null;

function renderArrayReference(array, target, revealFound = false) {
  elements.practiceArrayCells.innerHTML = "";
  elements.practiceArrayMeta.textContent = `${array.length} elements · 0-indexed`;
  array.forEach((value, idx) => {
    const cell = document.createElement("div");
    cell.className = "array-cell is-candidate";
    cell.setAttribute("role", "listitem");
    if (revealFound && value === target) {
      cell.classList.add("is-found");
    }

    const ptrs = document.createElement("div");
    ptrs.className = "cell-pointers";
    if (idx === 0) {
      const t = document.createElement("span");
      t.className = "ptr-tag ptr-low";
      t.textContent = "L";
      ptrs.appendChild(t);
    }
    if (idx === array.length - 1) {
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
    elements.practiceArrayCells.appendChild(cell);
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
    btn.addEventListener("click", () => startFreshRun({ challengeId: ch.id }));

    if (ch.mode === "official") {
      elements.officialList.appendChild(btn);
    } else {
      elements.practiceList.appendChild(btn);
    }
  }
}

function setActiveChallenge(challenge) {
  activeChallenge = challenge;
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
  renderArrayReference(challenge.array, challenge.target, false);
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

  if (activeChallenge) {
    renderArrayReference(activeChallenge.array, activeChallenge.target, state.runEnded);
  }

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
    challengesCatalog = data.challenges || [];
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

  try {
    const res = await fetch("/api/run/new", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not start new run.");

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
    if (!res.ok) throw new Error(data.error || "Request failed.");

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
    if (data.fallbackUsed) label += " (Rule-Based Fallback)";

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
    if (!elements.submitBtn.disabled) sendTutorAction("submit", elements.learnerInput.value);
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
  try {
    const res = await fetch("/api/challenge/custom", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        arrayInput: elements.customArrayInput.value,
        targetInput: elements.customTargetInput.value,
      }),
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

initChallenge();
