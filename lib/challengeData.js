export const MAX_TURNS = 3;
export const MAX_HINTS = 2;
export const MAX_CLARIFICATIONS = 1;

export const UNDERSTANDING_LABELS = {
  DEMONSTRATED: "Demonstrated Understanding",
  DEVELOPING: "Developing",
  GETTING_STARTED: "Getting Started",
};

export const CONCEPT_CARD = {
  title: "Binary Search",
  summary:
    "Binary Search finds a target value in a sorted array by repeatedly checking the middle element and eliminating half of the remaining search space each step.",
  complexity: "O(log n) time · O(1) iterative space",
  steps: [
    "Start with two pointers: low = 0 and high = arr.length - 1.",
    "While low <= high, compute mid = Math.floor((low + high) / 2).",
    "Compare arr[mid] with target:",
    "If arr[mid] === target, return mid.",
    "If arr[mid] < target, discard the left half by setting low = mid + 1.",
    "If arr[mid] > target, discard the right half by setting high = mid - 1.",
  ],
  pitfall:
    "Binary Search only works on sorted data, and forgetting +1 / -1 when updating low or high can cause an infinite loop.",
};

/**
 * Computes a deterministic Binary Search trace for any sorted array and target.
 */
export function computeBinarySearchTrace(array, target) {
  const steps = [];
  let low = 0;
  let high = array.length - 1;
  let foundIndex = -1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const midValue = array[mid];
    let comparison = "equal";
    let nextLow = low;
    let nextHigh = high;
    let actionText = "";

    if (midValue === target) {
      comparison = "equal";
      foundIndex = mid;
      actionText = `Target found — return index ${mid}.`;
    } else if (midValue < target) {
      comparison = "less";
      nextLow = mid + 1;
      actionText = `Since ${target} is greater than ${midValue}, update low = ${nextLow}.`;
    } else {
      comparison = "greater";
      nextHigh = mid - 1;
      actionText = `Since ${target} is smaller than ${midValue}, update high = ${nextHigh}.`;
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
      actionText,
      text: `Step ${steps.length + 1}: low = ${low}, high = ${high} -> mid = floor((${low} + ${high}) / 2) = ${mid}, array[${mid}] = ${midValue}. ${actionText}`,
    });

    if (foundIndex !== -1) {
      break;
    }
    low = nextLow;
    high = nextHigh;
  }

  const found = foundIndex !== -1;
  const inspectedList = steps
    .map((s) => `index ${s.mid} (${s.midValue})`)
    .join(", ");

  const summary = found
    ? `Binary Search inspects ${steps.length} middle element${
        steps.length === 1 ? "" : "s"
      }—${inspectedList}—and returns index ${foundIndex}.`
    : `Binary Search inspects ${steps.length} middle element${
        steps.length === 1 ? "" : "s"
      } (${inspectedList}) until low (${low}) > high (${high}), confirming target ${target} is not in the array (return -1).`;

  return {
    found,
    returnedIndex: foundIndex,
    inspectedCount: steps.length,
    steps,
    traceSteps: steps.map((s) => s.text),
    summary,
  };
}

function buildChallenge({ id, mode, difficulty, badge, title, array, target, description }) {
  const trace = computeBinarySearchTrace(array, target);
  const initialHigh = array.length - 1;
  const prompt =
    description ||
    `Trace Binary Search on the sorted array [${array.join(
      ", "
    )}] (initial low = 0, high = ${initialHigh}) to find target = ${target}. Explain which middle indices and values are inspected at each step, how low and high update, and what final index is returned${
      trace.found ? "" : " (-1 if absent)"
    }.`;

  return {
    id,
    mode,
    difficulty,
    badge,
    title,
    array,
    target,
    found: trace.found,
    expectedIndex: trace.returnedIndex,
    inspectedCount: trace.inspectedCount,
    prompt,
    referenceSolution: {
      returnedIndex: trace.returnedIndex,
      inspectedCount: trace.inspectedCount,
      found: trace.found,
      traceSteps: trace.traceSteps,
      summary: trace.summary,
    },
  };
}

const OFFICIAL_ARRAY = [3, 8, 12, 17, 23, 31, 38, 42, 56];
const OFFICIAL_TARGET = 31;

export const OFFICIAL_CHALLENGE = {
  ...buildChallenge({
    id: "official",
    mode: "official",
    difficulty: "Official",
    badge: "Hackathon Challenge",
    title: "Trace Binary Search on a Sorted Array",
    array: OFFICIAL_ARRAY,
    target: OFFICIAL_TARGET,
    description:
      "Trace Binary Search on the sorted array [3, 8, 12, 17, 23, 31, 38, 42, 56] (initial low = 0, high = 8) to find target = 31. Explain which middle indices and values are inspected at each step, how low and high update, and what final index is returned.",
  }),
  referenceSolution: {
    returnedIndex: 5,
    inspectedCount: 3,
    found: true,
    traceSteps: [
      "Step 1: low = 0, high = 8 -> mid = floor((0 + 8) / 2) = 4, array[4] = 23. Since 31 is greater than 23, update low = 5.",
      "Step 2: low = 5, high = 8 -> mid = floor((5 + 8) / 2) = 6, array[6] = 38. Since 31 is smaller than 38, update high = 5.",
      "Step 3: low = 5, high = 5 -> mid = floor((5 + 5) / 2) = 5, array[5] = 31. Target found — return index 5.",
    ],
    summary:
      "Binary Search inspects 3 middle elements—index 4 (23), index 6 (38), and index 5 (31)—narrowing [low, high] from [0, 8] to [5, 8] to [5, 5], and returns index 5.",
  },
};

// Backward-compatible exports for the official default challenge
export const PRACTICE_PROBLEM = {
  id: OFFICIAL_CHALLENGE.id,
  mode: OFFICIAL_CHALLENGE.mode,
  difficulty: OFFICIAL_CHALLENGE.difficulty,
  badge: OFFICIAL_CHALLENGE.badge,
  title: OFFICIAL_CHALLENGE.title,
  array: OFFICIAL_CHALLENGE.array,
  target: OFFICIAL_CHALLENGE.target,
  expectedIndex: OFFICIAL_CHALLENGE.expectedIndex,
  inspectedCount: OFFICIAL_CHALLENGE.inspectedCount,
  found: OFFICIAL_CHALLENGE.found,
  prompt: OFFICIAL_CHALLENGE.prompt,
  referenceSolution: OFFICIAL_CHALLENGE.referenceSolution,
};

export const REFERENCE_SOLUTION = OFFICIAL_CHALLENGE.referenceSolution;

export const CHALLENGE_LIBRARY = [
  OFFICIAL_CHALLENGE,
  buildChallenge({
    id: "practice-beginner",
    mode: "practice",
    difficulty: "Beginner",
    badge: "Practice · Beginner",
    title: "Right-Half Narrowing (7 Elements)",
    array: [2, 5, 9, 14, 20, 27, 33],
    target: 27,
  }),
  buildChallenge({
    id: "practice-intermediate",
    mode: "practice",
    difficulty: "Intermediate",
    badge: "Practice · Intermediate",
    title: "Alternating Halves (11 Elements)",
    array: [4, 11, 16, 22, 29, 35, 41, 48, 55, 63, 70],
    target: 16,
  }),
  buildChallenge({
    id: "practice-advanced",
    mode: "practice",
    difficulty: "Advanced",
    badge: "Practice · Advanced (Absent Target)",
    title: "Missing Target & Loop Termination",
    array: [-12, -3, 4, 10, 18, 25, 34, 49, 61, 77],
    target: 20,
  }),
];

export function getChallengeById(id) {
  return CHALLENGE_LIBRARY.find((c) => c.id === id) || null;
}

export function toPublicChallenge(challenge) {
  return {
    id: challenge.id,
    mode: challenge.mode,
    difficulty: challenge.difficulty,
    badge: challenge.badge,
    title: challenge.title,
    array: challenge.array,
    target: challenge.target,
    prompt: challenge.prompt,
  };
}

/**
 * Validates and builds a custom Binary Search challenge.
 * Requires 2-20 strictly ascending unique numeric values and a valid numeric target.
 */
export function validateAndBuildCustomChallenge(rawArrayInput, rawTargetInput) {
  let parsedArray;

  if (Array.isArray(rawArrayInput)) {
    parsedArray = rawArrayInput;
  } else if (typeof rawArrayInput === "string") {
    const cleaned = rawArrayInput.trim().replace(/^\[|\]$/g, "").trim();
    if (!cleaned) {
      return { ok: false, error: "Enter at least 2 sorted numbers separated by commas." };
    }
    const tokens = cleaned.split(/[\s,]+/).filter(Boolean);
    parsedArray = tokens.map((token) => Number(token));
    if (tokens.some((token, idx) => !/^[-+]?\d+(\.\d+)?$/.test(token) || !Number.isFinite(parsedArray[idx]))) {
      return {
        ok: false,
        error: "Array must contain only valid numeric values (e.g., 2, 7, 11, 19, 25).",
      };
    }
  } else {
    return { ok: false, error: "Array input must be a comma-separated list or array of numbers." };
  }

  if (parsedArray.length < 2 || parsedArray.length > 20) {
    return {
      ok: false,
      error: "Custom array must contain between 2 and 20 elements.",
    };
  }

  for (let i = 0; i < parsedArray.length; i += 1) {
    if (typeof parsedArray[i] !== "number" || !Number.isFinite(parsedArray[i])) {
      return { ok: false, error: "All array elements must be finite numbers." };
    }
    if (i > 0 && parsedArray[i] <= parsedArray[i - 1]) {
      return {
        ok: false,
        error:
          parsedArray[i] === parsedArray[i - 1]
            ? "Array values must be unique and strictly ascending (no duplicates)."
            : "Array must be sorted in strictly ascending order.",
      };
    }
  }

  const targetStr =
    typeof rawTargetInput === "number"
      ? String(rawTargetInput)
      : typeof rawTargetInput === "string"
        ? rawTargetInput.trim()
        : "";
  if (!targetStr || !/^[-+]?\d+(\.\d+)?$/.test(targetStr)) {
    return { ok: false, error: "Target must be a valid number." };
  }
  const target = Number(targetStr);
  if (!Number.isFinite(target)) {
    return { ok: false, error: "Target must be a finite number." };
  }

  const challenge = buildChallenge({
    id: "custom",
    mode: "custom",
    difficulty: "Custom",
    badge: "Custom Challenge",
    title: `Custom Binary Search (Target: ${target})`,
    array: parsedArray,
    target,
  });

  return { ok: true, challenge };
}
