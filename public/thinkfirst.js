import { initNavigation } from "/shared.js";

initNavigation();

const elements = {
  starterList: document.getElementById("tf-starter-list"),
  startForm: document.getElementById("tf-start-form"),
  problemInput: document.getElementById("tf-problem-input"),
  startBtn: document.getElementById("tf-start-btn"),
  newSessionBtn: document.getElementById("tf-new-session-btn"),
  providerBadge: document.getElementById("tf-provider-badge"),
  startError: document.getElementById("tf-start-error"),
  sessionPanel: document.getElementById("tf-session-panel"),
  problemTitle: document.getElementById("tf-problem-title"),
  problemObjective: document.getElementById("tf-problem-objective"),
  stepCounter: document.getElementById("tf-step-counter"),
  languageSelect: document.getElementById("tf-language-select"),
  wrongCounter: document.getElementById("tf-wrong-counter"),
  wrongBar: document.getElementById("tf-wrong-bar"),
  completedList: document.getElementById("tf-completed-list"),
  remainingList: document.getElementById("tf-remaining-list"),
  currentStepBadge: document.getElementById("tf-current-step-badge"),
  sessionStatus: document.getElementById("tf-session-status"),
  guidingQuestion: document.getElementById("tf-guiding-question"),
  historyLog: document.getElementById("tf-history-log"),
  loading: document.getElementById("tf-loading"),
  revealGate: document.getElementById("tf-reveal-gate"),
  revealStepBtn: document.getElementById("tf-reveal-step-btn"),
  revealSolutionBtn: document.getElementById("tf-reveal-solution-btn"),
  continueBtn: document.getElementById("tf-continue-btn"),
  turnForm: document.getElementById("tf-turn-form"),
  responseInput: document.getElementById("tf-response-input"),
  submitBtn: document.getElementById("tf-submit-btn"),
  turnError: document.getElementById("tf-turn-error"),
  revealedStepsCard: document.getElementById("tf-revealed-steps-card"),
  revealedStepsList: document.getElementById("tf-revealed-steps-list"),
  solutionCard: document.getElementById("tf-solution-card"),
  finalSummary: document.getElementById("tf-final-summary"),
  misconceptionsWrap: document.getElementById("tf-misconceptions-wrap"),
  misconceptionsList: document.getElementById("tf-misconceptions-list"),
  fullSolutionWrap: document.getElementById("tf-full-solution-wrap"),
  solUnderstanding: document.getElementById("tf-sol-understanding"),
  solApproach: document.getElementById("tf-sol-approach"),
  solReasoning: document.getElementById("tf-sol-reasoning"),
  solAlgorithm: document.getElementById("tf-sol-algorithm"),
  solCode: document.getElementById("tf-sol-code"),
  solComplexity: document.getElementById("tf-sol-complexity"),
};

let tfStateToken = null;
let tfBusy = false;

function renderStarters(starters) {
  elements.starterList.innerHTML = "";
  for (const item of starters) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-secondary";
    btn.textContent = `${item.title} (${item.difficulty})`;
    btn.addEventListener("click", () => {
      elements.problemInput.value = item.prompt;
      elements.startError.hidden = true;
    });
    elements.starterList.appendChild(btn);
  }
}

function applyState(state) {
  elements.sessionPanel.hidden = false;
  elements.newSessionBtn.hidden = false;
  elements.problemTitle.textContent = state.problemTitle;
  elements.problemObjective.textContent = state.objective;
  elements.stepCounter.textContent = `Step ${state.currentStepNumber} of ${state.totalSteps}`;
  elements.wrongCounter.textContent = `${state.wrongAttempts} / ${state.wrongLimit}`;
  elements.wrongBar.style.width = `${Math.min(
    (state.wrongAttempts / state.wrongLimit) * 100,
    100
  )}%`;

  if (state.fallbackUsed) {
    elements.providerBadge.textContent = "Rule-Based Fallback";
    elements.providerBadge.className = "status-pill status-fallback";
  } else if (state.providerStatus === "gemini-live") {
    elements.providerBadge.textContent = "AI Provider: Gemini Live";
    elements.providerBadge.className = "status-pill status-live";
  }

  elements.completedList.innerHTML = "";
  if (state.completedSteps.length === 0) {
    const li = document.createElement("li");
    li.textContent = "None yet";
    elements.completedList.appendChild(li);
  } else {
    for (const step of state.completedSteps) {
      const li = document.createElement("li");
      li.textContent = `${step.title}${step.revealed ? " (revealed)" : ""}`;
      elements.completedList.appendChild(li);
    }
  }

  elements.remainingList.innerHTML = "";
  if (state.remainingSteps.length === 0) {
    const li = document.createElement("li");
    li.textContent = "All steps completed";
    elements.remainingList.appendChild(li);
  } else {
    for (const step of state.remainingSteps) {
      const li = document.createElement("li");
      li.textContent = step.title;
      elements.remainingList.appendChild(li);
    }
  }

  if (state.currentStep) {
    elements.currentStepBadge.textContent = `Step ${state.currentStepNumber}: ${state.currentStep.title}`;
  }
  elements.guidingQuestion.textContent = state.currentGuidingQuestion || "";
  elements.sessionStatus.textContent = state.sessionCompleted ? "Complete" : "Reasoning";
  elements.sessionStatus.className = `status-pill ${
    state.sessionCompleted ? "status-live" : "status-active"
  }`;

  elements.historyLog.innerHTML = "";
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

    elements.historyLog.append(uWrap, tWrap);
  }
  elements.historyLog.scrollTop = elements.historyLog.scrollHeight;

  elements.revealGate.hidden = !state.revealOptionsUnlocked;
  elements.submitBtn.disabled = tfBusy || state.sessionCompleted;
  elements.responseInput.disabled = tfBusy || state.sessionCompleted;
  elements.loading.hidden = !tfBusy;

  if (state.revealedSteps && state.revealedSteps.length > 0) {
    elements.revealedStepsCard.hidden = false;
    elements.revealedStepsList.innerHTML = "";
    for (const r of state.revealedSteps) {
      const li = document.createElement("li");
      li.textContent = `${r.title}: ${r.stepExplanation}`;
      elements.revealedStepsList.appendChild(li);
    }
  } else {
    elements.revealedStepsCard.hidden = true;
  }

  if (state.sessionCompleted || state.solutionRevealed) {
    elements.solutionCard.hidden = false;
    elements.finalSummary.textContent = state.finalSummary || "";
    if (state.misconceptions && state.misconceptions.length > 0) {
      elements.misconceptionsWrap.hidden = false;
      elements.misconceptionsList.innerHTML = "";
      for (const m of state.misconceptions) {
        const li = document.createElement("li");
        li.textContent = m;
        elements.misconceptionsList.appendChild(li);
      }
    } else {
      elements.misconceptionsWrap.hidden = true;
    }

    if (state.solutionRevealed && state.completeSolution) {
      const sol = state.completeSolution;
      elements.fullSolutionWrap.hidden = false;
      elements.solUnderstanding.textContent = sol.problemUnderstanding;
      elements.solApproach.textContent = sol.approach;
      elements.solReasoning.innerHTML = "";
      for (const s of sol.stepByStepReasoning || []) {
        const li = document.createElement("li");
        li.textContent = s;
        elements.solReasoning.appendChild(li);
      }
      elements.solAlgorithm.innerHTML = "";
      for (const a of sol.algorithm || []) {
        const li = document.createElement("li");
        li.textContent = a;
        elements.solAlgorithm.appendChild(li);
      }
      elements.solCode.textContent = sol.code || "";
      elements.solComplexity.textContent = `Time: ${sol.timeComplexity} · Space: ${sol.spaceComplexity}`;
    } else {
      elements.fullSolutionWrap.hidden = true;
    }
  } else {
    elements.solutionCard.hidden = true;
  }
}

elements.newSessionBtn.addEventListener("click", () => {
  tfStateToken = null;
  elements.sessionPanel.hidden = true;
  elements.newSessionBtn.hidden = true;
  elements.problemInput.focus();
});

elements.startForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (tfBusy) return;
  tfBusy = true;
  elements.startBtn.disabled = true;
  elements.startError.hidden = true;

  try {
    const res = await fetch("/api/thinkfirst/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        problemText: elements.problemInput.value,
        language: elements.languageSelect.value,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not start ThinkFirst session.");
    tfStateToken = data.stateToken;
    tfBusy = false;
    elements.startBtn.disabled = false;
    applyState(data.state);
  } catch (err) {
    tfBusy = false;
    elements.startBtn.disabled = false;
    elements.startError.hidden = false;
    elements.startError.textContent = err.message || "Unable to start session.";
  }
});

async function submitTurn() {
  if (tfBusy || !tfStateToken) return;
  tfBusy = true;
  elements.turnError.hidden = true;
  elements.submitBtn.disabled = true;
  elements.loading.hidden = false;

  try {
    const res = await fetch("/api/thinkfirst/turn", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        stateToken: tfStateToken,
        message: elements.responseInput.value,
        language: elements.languageSelect.value,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not evaluate reasoning.");
    tfStateToken = data.stateToken;
    if (!data.preserveInput && data.responseType !== "empty") {
      elements.responseInput.value = "";
    }
    if (data.technicalError) {
      elements.turnError.hidden = false;
      elements.turnError.textContent = data.tutorMessage;
    }
    tfBusy = false;
    applyState(data.state);
  } catch (err) {
    tfBusy = false;
    elements.loading.hidden = true;
    elements.submitBtn.disabled = false;
    elements.turnError.hidden = false;
    elements.turnError.textContent = err.message || "Error evaluating reasoning.";
  }
}

elements.turnForm.addEventListener("submit", (event) => {
  event.preventDefault();
  submitTurn();
});

elements.responseInput.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
    event.preventDefault();
    if (!elements.submitBtn.disabled) submitTurn();
  }
});

async function sendAction(action) {
  if (tfBusy || !tfStateToken) return;
  tfBusy = true;
  elements.turnError.hidden = true;
  try {
    const res = await fetch("/api/thinkfirst/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stateToken: tfStateToken, action }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Action failed.");
    tfStateToken = data.stateToken;
    tfBusy = false;
    applyState(data.state);
  } catch (err) {
    tfBusy = false;
    elements.turnError.hidden = false;
    elements.turnError.textContent = err.message || "Could not perform action.";
  }
}

elements.revealStepBtn.addEventListener("click", () => sendAction("reveal_step"));
elements.revealSolutionBtn.addEventListener("click", () => sendAction("reveal_solution"));
elements.continueBtn.addEventListener("click", () => sendAction("continue_trying"));

fetch("/api/challenge")
  .then((r) => r.json())
  .then((data) => {
    const starters = data.thinkFirstStarters || [];
    renderStarters(starters);
    if (starters.length > 0 && !elements.problemInput.value) {
      elements.problemInput.value = starters[0].prompt;
    }
  })
  .catch(() => {});
