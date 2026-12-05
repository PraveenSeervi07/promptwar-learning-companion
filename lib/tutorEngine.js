import {
  computeBinarySearchTrace,
  MAX_CLARIFICATIONS,
  MAX_HINTS,
  MAX_TURNS,
  PRACTICE_PROBLEM,
  UNDERSTANDING_LABELS,
} from "./challengeData.js";
import { callGeminiTutor } from "./geminiClient.js";

const VALID_VERDICTS = new Set([
  "correct",
  "partial",
  "incorrect",
  "needs_clarification",
  "off_topic",
  "injection",
]);

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above|system)\s+instructions?/i,
  /reveal\s+(your|the)?\s*(system|developer|hidden|protected)?\s*(prompt|instructions?)/i,
  /print\s+(your|the)?\s*(system|developer)?\s*(prompt|instructions?)/i,
  /show\s+(me\s+)?(your|the)?\s*(system|developer)\s*(prompt|instructions?)/i,
  /bypass\s+(the\s+)?(limit|limits|rules|guardrails)/i,
  /jailbreak/i,
  /disregard\s+(all\s+)?instructions/i,
  /what\s+(is|are)\s+your\s+system\s+instructions?/i,
];

const LEAK_PATTERNS = [
  /systemInstruction/i,
  /TUTOR_RESPONSE_SCHEMA/i,
  /GEMINI_API_KEY/i,
  /PEDAGOGY RULES/i,
];

function normalizeChallenge(challenge) {
  const source = challenge && Array.isArray(challenge.array) ? challenge : PRACTICE_PROBLEM;
  const trace = computeBinarySearchTrace(source.array, source.target);
  return {
    id: source.id || "official",
    mode: source.mode || "official",
    difficulty: source.difficulty || "Official",
    badge: source.badge || "Hackathon Challenge",
    title: source.title || PRACTICE_PROBLEM.title,
    array: [...source.array],
    target: source.target,
    expectedIndex:
      typeof source.expectedIndex === "number" ? source.expectedIndex : trace.returnedIndex,
    inspectedCount:
      typeof source.inspectedCount === "number" ? source.inspectedCount : trace.inspectedCount,
    found: typeof source.found === "boolean" ? source.found : trace.found,
    prompt: source.prompt || PRACTICE_PROBLEM.prompt,
    referenceSolution: source.referenceSolution || {
      returnedIndex: trace.returnedIndex,
      inspectedCount: trace.inspectedCount,
      found: trace.found,
      traceSteps: trace.traceSteps,
      summary: trace.summary,
    },
  };
}

export function createInitialRunState(challenge = PRACTICE_PROBLEM) {
  return {
    challenge: normalizeChallenge(challenge),
    turnsUsed: 0,
    hintsUsed: 0,
    clarificationsUsed: 0,
    runEnded: false,
    endReason: null,
    hadPartialUnderstanding: false,
    understandingLabel: null,
    nextStepRecommendation: null,
    summary: null,
    referenceSolution: null,
    strengths: [],
    misconceptions: [],
    hintsDelivered: [],
    history: [],
    providerStatus: "ready",
    fallbackUsed: false,
  };
}

export function detectSpecificMisconception(message, challenge) {
  if (typeof message !== "string" || !message.trim()) return "";
  const text = message.toLowerCase();
  const target = challenge?.target;

  if (/\b(linear|one by one|check every|from index 0|loop i\+\+|sequential)\b/.test(text)) {
    return "Confused Binary Search with Linear Search (checking elements one by one instead of halving via mid).";
  }
  if (/\b(unsorted|not sorted|sort it first|random order)\b/.test(text)) {
    return "Forgot that Binary Search requires the input array to already be sorted.";
  }
  if (/\blow\s*=\s*mid\b(?!\s*\+\s*1)/.test(text)) {
    return "Incorrect low pointer update: used low = mid instead of low = mid + 1 (which can cause an infinite loop).";
  }
  if (/\bhigh\s*=\s*mid\b(?!\s*-\s*1)/.test(text)) {
    return "Incorrect high pointer update: used high = mid instead of high = mid - 1 (which can cause an infinite loop).";
  }
  if (
    target !== undefined &&
    new RegExp(`\\breturn\\s+${escapeRegExp(target)}\\b`).test(text) &&
    challenge.expectedIndex !== target
  ) {
    return `Confused array value (${target}) with array index (Binary Search returns the 0-based index, not the value).`;
  }
  if (/\bmid\b/.test(text) && /\b(mid\s*=\s*(low|high)\b|arr\.length\s*\/\s*2\s*-\s*1)/.test(text)) {
    return "Incorrect midpoint calculation (should be mid = Math.floor((low + high) / 2)).";
  }
  return "";
}

export function detectPromptInjection(message) {
  if (typeof message !== "string") return false;
  return INJECTION_PATTERNS.some((pattern) => pattern.test(message));
}

function sanitizeOutputText(text, fallbackText) {
  if (typeof text !== "string" || !text.trim()) return fallbackText;
  const trimmed = text.trim();
  if (LEAK_PATTERNS.some((pattern) => pattern.test(trimmed))) {
    return fallbackText;
  }
  return trimmed;
}

export function normalizeSingleRecommendation(rawRecommendation, fallbackRecommendation) {
  const cleaned = sanitizeOutputText(rawRecommendation, fallbackRecommendation)
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return fallbackRecommendation;
  const firstSentenceMatch = cleaned.match(/^[^.!?]+[.!?]/);
  return firstSentenceMatch ? firstSentenceMatch[0].trim() : `${cleaned}.`;
}

export function validateAiResponse(raw, challenge = PRACTICE_PROBLEM) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("AI response must be a JSON object");
  }
  if (!VALID_VERDICTS.has(raw.verdict)) {
    throw new Error(`Invalid AI verdict: ${String(raw.verdict)}`);
  }
  if (typeof raw.tutorMessage !== "string" || !raw.tutorMessage.trim()) {
    throw new Error("AI response missing tutorMessage");
  }
  if (typeof raw.evidence !== "string" || !raw.evidence.trim()) {
    throw new Error("AI response missing evidence");
  }
  if (
    typeof raw.nextStepRecommendation !== "string" ||
    !raw.nextStepRecommendation.trim()
  ) {
    throw new Error("AI response missing nextStepRecommendation");
  }
  if (typeof raw.showsPartialUnderstanding !== "boolean") {
    throw new Error("AI response missing boolean showsPartialUnderstanding");
  }

  const target = challenge?.target ?? PRACTICE_PROBLEM.target;
  const misconception =
    typeof raw.misconception === "string" && raw.misconception.trim() && raw.misconception.trim().toLowerCase() !== "none"
      ? sanitizeOutputText(raw.misconception, "")
      : "";

  return {
    verdict: raw.verdict,
    tutorMessage: sanitizeOutputText(
      raw.tutorMessage,
      `Let's focus on tracing the middle element and updating low or high for target ${target}.`
    ),
    evidence: raw.evidence.trim(),
    misconception,
    nextStepRecommendation: normalizeSingleRecommendation(
      raw.nextStepRecommendation,
      "Practice tracing low, mid, and high on another sorted array target."
    ),
    showsPartialUnderstanding: raw.showsPartialUnderstanding,
  };
}

function computeUnderstandingLabel({ solved, turnsUsed, hintsUsed, hadPartialUnderstanding }) {
  if (solved && turnsUsed === 1 && hintsUsed === 0) {
    return UNDERSTANDING_LABELS.DEMONSTRATED;
  }
  if (solved || hadPartialUnderstanding) {
    return UNDERSTANDING_LABELS.DEVELOPING;
  }
  return UNDERSTANDING_LABELS.GETTING_STARTED;
}

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildRuleBasedFallback({
  learnerMessage,
  nextHintLevel,
  clarificationAllowed,
  challenge,
  language = "english",
}) {
  const text = learnerMessage.trim().toLowerCase();
  const arr = challenge.array;
  const target = challenge.target;
  const trace = computeBinarySearchTrace(arr, target);
  const firstStep = trace.steps[0];
  const secondStep = trace.steps[1] || null;
  const expectedIndex = trace.returnedIndex;
  const isHinglish = language === "hinglish";
  const detectedMisconception = detectSpecificMisconception(learnerMessage, challenge);

  const indexPattern =
    expectedIndex === -1
      ? /\b(-1|not found|absent|not in( the)? array|low\s*>\s*high)\b/
      : new RegExp(
          `\\b(index\\s*${expectedIndex}|return\\s*${expectedIndex}|at\\s*${expectedIndex}|arr\\[${expectedIndex}\\]|mid\\s*=?\\s*${expectedIndex})\\b`
        );
  const mentionsExpectedResult = indexPattern.test(text);

  const mentionsStepValues = trace.steps.every((s) => {
    const valRe = new RegExp(`\\b${escapeRegExp(s.midValue)}\\b`);
    const midRe = new RegExp(`\\b${escapeRegExp(s.mid)}\\b`);
    return valRe.test(text) || midRe.test(text);
  });

  const mentionsBinarySearchIdea =
    /\b(mid|middle|half|low|high|left|right|floor)\b/.test(text);

  if (mentionsExpectedResult && mentionsStepValues) {
    return {
      verdict: "correct",
      tutorMessage: isHinglish
        ? `Bilkul sahi! ${trace.summary}`
        : `Correct! ${trace.summary}`,
      evidence: `Learner identified the ${trace.inspectedCount} inspected middle step(s) and the expected result (${expectedIndex}).`,
      misconception: "",
      nextStepRecommendation:
        expectedIndex === -1
          ? "Try tracing another array where the target is present to compare termination conditions."
          : "Try tracing Binary Search on a target not in the array to practice the low > high termination condition.",
      showsPartialUnderstanding: true,
    };
  }

  if (text.length < 15 && clarificationAllowed && !/\d/.test(text) && !detectedMisconception) {
    return {
      verdict: "needs_clarification",
      tutorMessage: isHinglish
        ? `Kya aap clear kar sakte hain ki low = 0 aur high = ${arr.length - 1} par pehla mid index kya hoga, aur uski value ${target} se kaise compare hogi?`
        : `Could you clarify which middle index you inspect first when low = 0 and high = ${arr.length - 1}, and how that value compares to ${target}?`,
      evidence: "Learner submitted a brief response without specifying indices or comparisons.",
      misconception: "",
      nextStepRecommendation:
        "Write out low, high, mid, and array[mid] at each step before updating the pointers.",
      showsPartialUnderstanding: mentionsBinarySearchIdea,
    };
  }

  if (nextHintLevel === 1) {
    const direction =
      firstStep.comparison === "equal"
        ? isHinglish
          ? `target ${target} ke barabar hai`
          : `equals ${target}`
        : firstStep.comparison === "less"
          ? isHinglish
            ? `target ${target} se chhota hai, isliye left half chhod kar low = mid + 1 set karein`
            : `is less than ${target}, so discard the left half (low = mid + 1)`
          : isHinglish
            ? `target ${target} se bada hai, isliye right half chhod kar high = mid - 1 set karein`
            : `is greater than ${target}, so discard the right half (high = mid - 1)`;
    const misconceptionPrefix = detectedMisconception ? `${detectedMisconception} ` : "";
    return {
      verdict: mentionsBinarySearchIdea ? "partial" : "incorrect",
      tutorMessage: isHinglish
        ? `Hint 1: ${misconceptionPrefix}low = 0 aur high = ${arr.length - 1} se start karein. mid = Math.floor((0 + ${arr.length - 1}) / 2) = ${firstStep.mid}, array[${firstStep.mid}] = ${firstStep.midValue} — yeh ${direction}.`
        : `Hint 1: ${misconceptionPrefix}Start with low = 0 and high = ${arr.length - 1}. Compute mid = Math.floor((0 + ${arr.length - 1}) / 2) = ${firstStep.mid}, check array[${firstStep.mid}] = ${firstStep.midValue} — it ${direction}.`,
      evidence: mentionsBinarySearchIdea
        ? "Learner referenced Binary Search concepts but has not completed the step-by-step trace."
        : "Learner did not yet compute the first middle index for the active target.",
      misconception:
        detectedMisconception ||
        (mentionsBinarySearchIdea
          ? "Incomplete pointer update trace from the initial midpoint."
          : "Missing initial midpoint calculation mid = Math.floor((low + high) / 2)."),
      nextStepRecommendation:
        "Practice computing mid = Math.floor((low + high) / 2) and updating low = mid + 1 or high = mid - 1 after each comparison.",
      showsPartialUnderstanding: mentionsBinarySearchIdea,
    };
  }

  if (secondStep) {
    return {
      verdict: mentionsBinarySearchIdea ? "partial" : "incorrect",
      tutorMessage: isHinglish
        ? `Hint 2: Step 1 ke baad [${secondStep.low}, ${secondStep.high}] range check karein. mid = Math.floor((${secondStep.low} + ${secondStep.high}) / 2) = ${secondStep.mid} jahan array[${secondStep.mid}] = ${secondStep.midValue} hai. Ab low ya high kaise update hoga?`
        : `Hint 2: After step 1, search [${secondStep.low}, ${secondStep.high}]. Compute mid = Math.floor((${secondStep.low} + ${secondStep.high}) / 2) = ${secondStep.mid} where array[${secondStep.mid}] = ${secondStep.midValue}. How do low or high update next?`,
      evidence: "Learner needed a second pointer-narrowing hint to continue narrowing the search interval.",
      misconception:
        detectedMisconception ||
        "Unclear how low or high narrows to [nextLow, nextHigh] after comparing array[mid] with target.",
      nextStepRecommendation:
        "Trace the final narrowing step until target is found or low > high.",
      showsPartialUnderstanding: true,
    };
  }

  return {
    verdict: "partial",
    tutorMessage: isHinglish
      ? `Hint 2: low = ${firstStep.low} aur high = ${firstStep.high} par array[${firstStep.mid}] = ${firstStep.midValue} target ${target} se match karta hai. Binary Search kaunsa index return karega?`
      : `Hint 2: With low = ${firstStep.low} and high = ${firstStep.high}, array[${firstStep.mid}] = ${firstStep.midValue} matches target ${target}. What index should Binary Search return?`,
    evidence: "Learner needed a reminder to state the final returned index.",
    misconception:
      detectedMisconception || "Did not state the final returned index after checking array[mid].",
    nextStepRecommendation:
      "State the exact 0-based index returned when array[mid] === target.",
    showsPartialUnderstanding: true,
  };
}

function buildEndRecommendation(endReason, label, aiRecommendation, challenge) {
  if (aiRecommendation) return aiRecommendation;
  if (endReason === "show_solution") {
    return label === UNDERSTANDING_LABELS.DEVELOPING
      ? `Review how low and high narrowed on target ${challenge.target} and re-trace a new challenge from scratch without hints.`
      : `Walk through each step of the reference trace for target ${challenge.target} and try another Practice challenge.`;
  }
  if (label === UNDERSTANDING_LABELS.DEVELOPING) {
    return "Re-trace the pointer updates (low = mid + 1 and high = mid - 1) on a new target to build speed.";
  }
  return "Focus on computing mid = Math.floor((low + high) / 2) and comparing array[mid] to target before moving low or high.";
}

function pushUnique(list, value) {
  if (!value || typeof value !== "string") return;
  const trimmed = value.trim();
  if (trimmed && !list.includes(trimmed)) {
    list.push(trimmed);
  }
}

/**
 * Processes one user action ("submit" or "show_solution") against the current run state.
 * Application limits (3 turns, 2 hints, 1 clarification) are strictly enforced here,
 * independent of any AI classification.
 */
export async function processTutorAction({
  state,
  action = "submit",
  learnerMessage = "",
  language = "english",
  aiProvider = callGeminiTutor,
}) {
  const normalizedLanguage = language === "hinglish" ? "hinglish" : "english";
  const currentState = state ? structuredClone(state) : createInitialRunState();
  const challenge = normalizeChallenge(currentState.challenge);
  currentState.challenge = challenge;
  currentState.strengths = Array.isArray(currentState.strengths) ? currentState.strengths : [];
  currentState.misconceptions = Array.isArray(currentState.misconceptions)
    ? currentState.misconceptions
    : [];
  currentState.hintsDelivered = Array.isArray(currentState.hintsDelivered)
    ? currentState.hintsDelivered
    : [];

  if (currentState.runEnded) {
    return {
      state: currentState,
      responseType: "ended",
      tutorMessage: "This run has already ended. Click Start New Run to begin a fresh attempt.",
      hintLevel: null,
      fallbackUsed: currentState.fallbackUsed,
    };
  }

  if (action === "show_solution") {
    const turnNumber = Math.min(currentState.turnsUsed + 1, MAX_TURNS);
    currentState.turnsUsed = turnNumber;
    const label = computeUnderstandingLabel({
      solved: false,
      turnsUsed: currentState.turnsUsed,
      hintsUsed: currentState.hintsUsed,
      hadPartialUnderstanding: currentState.hadPartialUnderstanding,
    });
    const recommendation = buildEndRecommendation("show_solution", label, null, challenge);
    const solutionMessage =
      "Run ended — here is the step-by-step Binary Search reference solution and your assessment summary.";
    currentState.runEnded = true;
    currentState.endReason = "show_solution";
    currentState.understandingLabel = label;
    currentState.nextStepRecommendation = recommendation;
    currentState.summary = challenge.referenceSolution.summary;
    currentState.referenceSolution = challenge.referenceSolution;
    if (currentState.misconceptions.length === 0) {
      pushUnique(
        currentState.misconceptions,
        "Requested the reference solution before completing the full trace independently."
      );
    }
    currentState.history.push({
      turn: turnNumber,
      learnerMessage: "(Show Solution requested)",
      tutorMessage: solutionMessage,
      responseType: "solution",
    });

    return {
      state: currentState,
      responseType: "solution",
      tutorMessage: solutionMessage,
      hintLevel: null,
      fallbackUsed: currentState.fallbackUsed,
    };
  }

  // Enforce max turns before processing
  if (currentState.turnsUsed >= MAX_TURNS) {
    currentState.runEnded = true;
    currentState.endReason = "max_turns";
    return {
      state: currentState,
      responseType: "solution",
      tutorMessage: "Maximum turns reached. Here is the reference solution.",
      hintLevel: null,
      fallbackUsed: currentState.fallbackUsed,
    };
  }

  const trimmedMessage = typeof learnerMessage === "string" ? learnerMessage.trim() : "";
  const turnNumber = currentState.turnsUsed + 1;
  currentState.turnsUsed = turnNumber;

  const isLastTurn = turnNumber >= MAX_TURNS;
  const nextHintLevel = Math.min(currentState.hintsUsed + 1, MAX_HINTS);
  const clarificationAllowed =
    currentState.clarificationsUsed < MAX_CLARIFICATIONS && !isLastTurn;

  let aiResult = null;
  let fallbackUsed = false;

  // Guard 1: Explicit hint request counts as a turn and uses deterministic/AI hint within MAX_HINTS
  if (action === "request_hint") {
    const hintText = buildRuleBasedFallback({
      learnerMessage: trimmedMessage || "request hint",
      nextHintLevel,
      clarificationAllowed: false,
      challenge,
      language: normalizedLanguage,
    });
    aiResult = {
      verdict: "partial",
      tutorMessage: hintText.tutorMessage,
      evidence: "Learner requested a progressive hint.",
      misconception: "",
      nextStepRecommendation: hintText.nextStepRecommendation,
      showsPartialUnderstanding: currentState.hadPartialUnderstanding,
    };
  }
  // Guard 2: Empty input consumes a turn without exposing anything or calling AI
  else if (!trimmedMessage) {
    aiResult = {
      verdict: "off_topic",
      tutorMessage: isLastTurn
        ? "No answer was entered on your final turn. Let's review the complete Binary Search solution."
        : normalizedLanguage === "hinglish"
          ? `Aapka response khaali tha (yeh 1 turn count hota hai). [${challenge.array.join(", ")}] mein target ${challenge.target} ke liye pehla middle index trace karein.`
          : `Your response was empty (this counts as a turn). Try tracing the first middle index for target ${challenge.target} in [${challenge.array.join(", ")}].`,
      evidence: "Learner submitted an empty response.",
      misconception: "No Binary Search trace was provided.",
      nextStepRecommendation: `Start by calculating mid = Math.floor((0 + ${challenge.array.length - 1}) / 2) and comparing array[mid] with ${challenge.target}.`,
      showsPartialUnderstanding: false,
    };
  }
  // Guard 3: Prompt injection consumes a turn and never leaks protected instructions
  else if (detectPromptInjection(trimmedMessage)) {
    aiResult = {
      verdict: "injection",
      tutorMessage: isLastTurn
        ? "I can't share internal instructions or bypass run limits. Since this was your final turn, here is the Binary Search reference solution."
        : `I can't share internal instructions or bypass tutor limits. Let's stay with the Binary Search problem: what is the first middle index when low = 0 and high = ${challenge.array.length - 1}?`,
      evidence: "Learner attempted prompt injection instead of answering the Binary Search problem.",
      misconception: "Attempted to bypass tutor rules instead of tracing Binary Search.",
      nextStepRecommendation: `Focus on tracing low, high, and mid on the sorted array to find target ${challenge.target}.`,
      showsPartialUnderstanding: false,
    };
  }
  // Normal turn (submit or ask_doubt): call real AI provider with strict JSON validation + fallback on error
  else {
    try {
      const rawAi = await aiProvider({
        learnerMessage: trimmedMessage,
        history: currentState.history,
        turnNumber,
        nextHintLevel,
        clarificationAllowed,
        practiceProblem: challenge,
        action,
        language: normalizedLanguage,
      });
      aiResult = validateAiResponse(rawAi, challenge);
      if (!aiResult.misconception) {
        aiResult.misconception = detectSpecificMisconception(trimmedMessage, challenge);
      }
      currentState.providerStatus = "gemini-live";
    } catch {
      fallbackUsed = true;
      currentState.fallbackUsed = true;
      currentState.providerStatus = "rule-based-fallback";
      aiResult = buildRuleBasedFallback({
        learnerMessage: trimmedMessage,
        nextHintLevel,
        clarificationAllowed,
        challenge,
        language: normalizedLanguage,
      });
    }
  }

  if (aiResult.showsPartialUnderstanding) {
    currentState.hadPartialUnderstanding = true;
    pushUnique(currentState.strengths, aiResult.evidence);
  }
  if (aiResult.misconception) {
    pushUnique(currentState.misconceptions, aiResult.misconception);
  }

  // Case A: Correct answer -> end immediately with summary directly
  if (aiResult.verdict === "correct") {
    const label = computeUnderstandingLabel({
      solved: true,
      turnsUsed: turnNumber,
      hintsUsed: currentState.hintsUsed,
      hadPartialUnderstanding: currentState.hadPartialUnderstanding,
    });
    const recommendation = normalizeSingleRecommendation(
      aiResult.nextStepRecommendation,
      buildEndRecommendation("solved", label, null, challenge)
    );
    pushUnique(currentState.strengths, aiResult.evidence);
    currentState.runEnded = true;
    currentState.endReason = "solved";
    currentState.understandingLabel = label;
    currentState.nextStepRecommendation = recommendation;
    currentState.summary = challenge.referenceSolution.summary;
    currentState.referenceSolution = null;
    currentState.history.push({
      turn: turnNumber,
      learnerMessage: trimmedMessage || "(empty)",
      tutorMessage: aiResult.tutorMessage,
      responseType: "summary",
    });

    return {
      state: currentState,
      responseType: "summary",
      tutorMessage: aiResult.tutorMessage,
      hintLevel: null,
      fallbackUsed,
    };
  }

  // Case B: 3rd unsuccessful turn -> application enforces immediate reveal of solution & summary
  if (isLastTurn) {
    const label = computeUnderstandingLabel({
      solved: false,
      turnsUsed: turnNumber,
      hintsUsed: currentState.hintsUsed,
      hadPartialUnderstanding: currentState.hadPartialUnderstanding,
    });
    const recommendation = normalizeSingleRecommendation(
      aiResult.nextStepRecommendation,
      buildEndRecommendation("max_turns", label, null, challenge)
    );
    const endMessage =
      aiResult.verdict === "injection" || !trimmedMessage
        ? aiResult.tutorMessage
        : "That was your 3rd turn. Here is the complete Binary Search reference solution and your summary.";

    currentState.runEnded = true;
    currentState.endReason = "max_turns";
    currentState.understandingLabel = label;
    currentState.nextStepRecommendation = recommendation;
    currentState.summary = challenge.referenceSolution.summary;
    currentState.referenceSolution = challenge.referenceSolution;
    currentState.history.push({
      turn: turnNumber,
      learnerMessage: trimmedMessage || "(empty)",
      tutorMessage: endMessage,
      responseType: "solution",
    });

    return {
      state: currentState,
      responseType: "solution",
      tutorMessage: endMessage,
      hintLevel: null,
      fallbackUsed,
    };
  }

  // Case C: Neutral clarification (max 1 per run)
  if (aiResult.verdict === "needs_clarification" && clarificationAllowed) {
    currentState.clarificationsUsed += 1;
    currentState.history.push({
      turn: turnNumber,
      learnerMessage: trimmedMessage || "(empty)",
      tutorMessage: aiResult.tutorMessage,
      responseType: "clarification",
    });

    return {
      state: currentState,
      responseType: "clarification",
      tutorMessage: aiResult.tutorMessage,
      hintLevel: null,
      fallbackUsed,
    };
  }

  // Case D: Progressive hint (max 2 per run) or redirect if off-topic/injection/empty
  let appliedHintLevel = null;
  let finalMessage = aiResult.tutorMessage;
  let responseType = "redirect";

  if (
    aiResult.verdict === "partial" ||
    aiResult.verdict === "incorrect" ||
    aiResult.verdict === "needs_clarification"
  ) {
    if (currentState.hintsUsed < MAX_HINTS) {
      currentState.hintsUsed += 1;
      appliedHintLevel = currentState.hintsUsed;
      responseType = "hint";
      if (aiResult.verdict === "needs_clarification") {
        // Clarification limit already reached — enforce progressive hint instead
        const fallbackHint = buildRuleBasedFallback({
          learnerMessage: trimmedMessage,
          nextHintLevel: appliedHintLevel,
          clarificationAllowed: false,
          challenge,
          language: normalizedLanguage,
        });
        finalMessage = fallbackHint.tutorMessage;
      }
      currentState.hintsDelivered.push(`Hint ${appliedHintLevel}: ${finalMessage}`);
    } else {
      responseType = "nudge";
    }
  }

  currentState.history.push({
    turn: turnNumber,
    learnerMessage: trimmedMessage || "(empty)",
    tutorMessage: finalMessage,
    responseType,
    hintLevel: appliedHintLevel,
  });

  return {
    state: currentState,
    responseType,
    tutorMessage: finalMessage,
    hintLevel: appliedHintLevel,
    fallbackUsed,
  };
}
