import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import {
  CHALLENGE_LIBRARY,
  CONCEPT_CARD,
  getChallengeById,
  MAX_CLARIFICATIONS,
  MAX_HINTS,
  MAX_TURNS,
  OFFICIAL_CHALLENGE,
  toPublicChallenge,
  validateAndBuildCustomChallenge,
} from "./lib/challengeData.js";
import { loadEnvFile } from "./lib/env.js";
import { callGeminiTutor } from "./lib/geminiClient.js";
import { signRunState, verifyRunState } from "./lib/stateToken.js";
import {
  processThinkFirstAction,
  processThinkFirstTurn,
  startThinkFirstSession,
  THINKFIRST_STARTER_PROBLEMS,
} from "./lib/thinkFirstEngine.js";
import { createInitialRunState, processTutorAction } from "./lib/tutorEngine.js";

loadEnvFile();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp({
  aiProvider = callGeminiTutor,
  thinkFirstAiProvider,
} = {}) {
  const app = express();

  app.disable("x-powered-by");
  app.use(express.json({ limit: "32kb" }));

  // Basic security headers
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    next();
  });

  app.use(express.static(path.join(__dirname, "public")));

  const pageRoutes = [
    ["/learn", "learn.html"],
    ["/visualizer", "visualizer.html"],
    ["/thinkfirst", "thinkfirst.html"],
    ["/practice", "practice.html"],
  ];
  for (const [route, file] of pageRoutes) {
    app.get(route, (req, res) => {
      res.sendFile(path.join(__dirname, "public", file));
    });
  }

  app.get("/api/health", (req, res) => {
    res.json({
      ok: true,
      providerConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.get("/api/challenge", (req, res) => {
    const requestedId =
      typeof req.query?.challengeId === "string" ? req.query.challengeId : "official";
    const challenge = getChallengeById(requestedId) || OFFICIAL_CHALLENGE;
    const initialState = createInitialRunState(challenge);

    res.json({
      conceptCard: CONCEPT_CARD,
      practiceProblem: toPublicChallenge(challenge),
      challenges: CHALLENGE_LIBRARY.map(toPublicChallenge),
      thinkFirstStarters: THINKFIRST_STARTER_PROBLEMS,
      limits: {
        maxTurns: MAX_TURNS,
        maxHints: MAX_HINTS,
        maxClarifications: MAX_CLARIFICATIONS,
      },
      stateToken: signRunState(initialState),
      state: publicState(initialState),
    });
  });

  app.post("/api/run/new", (req, res) => {
    const body = req.body || {};
    let challenge = OFFICIAL_CHALLENGE;

    if (body.customArray !== undefined || body.customTarget !== undefined) {
      const built = validateAndBuildCustomChallenge(body.customArray, body.customTarget);
      if (!built.ok) {
        return res.status(400).json({ error: built.error });
      }
      challenge = built.challenge;
    } else if (typeof body.challengeId === "string" && body.challengeId.trim()) {
      const found = getChallengeById(body.challengeId.trim());
      if (!found) {
        return res.status(400).json({ error: "Unknown challenge ID." });
      }
      challenge = found;
    }

    const initialState = createInitialRunState(challenge);
    return res.json({
      practiceProblem: toPublicChallenge(challenge),
      stateToken: signRunState(initialState),
      state: publicState(initialState),
    });
  });

  app.post("/api/challenge/custom", (req, res) => {
    const { arrayInput, targetInput, array, target } = req.body || {};
    const rawArray = array !== undefined ? array : arrayInput;
    const rawTarget = target !== undefined ? target : targetInput;

    const built = validateAndBuildCustomChallenge(rawArray, rawTarget);
    if (!built.ok) {
      return res.status(400).json({ error: built.error });
    }

    const initialState = createInitialRunState(built.challenge);
    return res.json({
      practiceProblem: toPublicChallenge(built.challenge),
      stateToken: signRunState(initialState),
      state: publicState(initialState),
    });
  });

  app.post("/api/tutor", async (req, res) => {
    try {
      const {
        stateToken,
        action = "submit",
        message = "",
        language = "english",
      } = req.body || {};

      const validActions = new Set(["submit", "show_solution", "request_hint", "ask_doubt"]);
      if (!validActions.has(action)) {
        return res.status(400).json({ error: "Invalid action." });
      }
      const normalizedLanguage = language === "hinglish" ? "hinglish" : "english";
      if (typeof message !== "string" && (action === "submit" || action === "ask_doubt")) {
        return res.status(400).json({ error: "Message must be a string." });
      }
      if (typeof message === "string" && message.length > 2000) {
        return res
          .status(400)
          .json({ error: "Message exceeds 2000 character limit." });
      }

      let currentState;
      try {
        currentState = verifyRunState(stateToken);
      } catch {
        return res.status(400).json({ error: "Invalid or expired run state." });
      }

      const result = await processTutorAction({
        state: currentState,
        action,
        learnerMessage: message,
        language: normalizedLanguage,
        aiProvider,
      });

      return res.json({
        stateToken: signRunState(result.state),
        state: publicState(result.state),
        responseType: result.responseType,
        tutorMessage: result.tutorMessage,
        hintLevel: result.hintLevel,
        fallbackUsed: result.fallbackUsed,
      });
    } catch {
      return res
        .status(500)
        .json({ error: "Unexpected server error while processing your turn." });
    }
  });

  app.post("/api/thinkfirst/start", async (req, res) => {
    try {
      const { problemText = "", language = "english" } = req.body || {};
      const normalizedLanguage = language === "hinglish" ? "hinglish" : "english";
      const result = await startThinkFirstSession({
        problemText,
        language: normalizedLanguage,
        ...(thinkFirstAiProvider ? { aiProvider: thinkFirstAiProvider } : {}),
      });
      return res.json({
        stateToken: signRunState(result.state),
        state: result.publicState,
      });
    } catch (err) {
      return res.status(400).json({
        error: err?.message || "Could not start ThinkFirst session.",
      });
    }
  });

  app.post("/api/thinkfirst/turn", async (req, res) => {
    try {
      const { stateToken, message = "", language = "english" } = req.body || {};
      if (typeof message !== "string") {
        return res.status(400).json({ error: "Message must be a string." });
      }
      if (message.length > 2000) {
        return res
          .status(400)
          .json({ error: "Message exceeds 2000 character limit." });
      }

      let currentState;
      try {
        currentState = verifyRunState(stateToken);
      } catch {
        return res.status(400).json({ error: "Invalid or expired ThinkFirst session." });
      }

      if (!currentState || currentState.mode !== "thinkfirst") {
        return res.status(400).json({ error: "Invalid ThinkFirst session state." });
      }

      const normalizedLanguage = language === "hinglish" ? "hinglish" : "english";
      const result = await processThinkFirstTurn({
        state: currentState,
        learnerMessage: message,
        language: normalizedLanguage,
        ...(thinkFirstAiProvider ? { aiProvider: thinkFirstAiProvider } : {}),
      });

      return res.json({
        stateToken: signRunState(result.state),
        state: result.publicState,
        responseType: result.responseType,
        tutorMessage: result.tutorMessage,
        technicalError: result.technicalError,
        preserveInput: result.preserveInput,
        fallbackUsed: result.fallbackUsed,
      });
    } catch {
      return res
        .status(500)
        .json({ error: "Unexpected server error in ThinkFirst turn." });
    }
  });

  app.post("/api/thinkfirst/action", (req, res) => {
    try {
      const { stateToken, action } = req.body || {};
      if (!["reveal_step", "reveal_solution", "continue_trying"].includes(action)) {
        return res.status(400).json({ error: "Invalid ThinkFirst action." });
      }

      let currentState;
      try {
        currentState = verifyRunState(stateToken);
      } catch {
        return res.status(400).json({ error: "Invalid or expired ThinkFirst session." });
      }

      const result = processThinkFirstAction({
        state: currentState,
        action,
      });

      return res.json({
        stateToken: signRunState(result.state),
        state: result.publicState,
        tutorMessage: result.tutorMessage,
      });
    } catch (err) {
      const status = err?.statusCode === 403 ? 403 : 400;
      return res.status(status).json({
        error: err?.message || "Could not process ThinkFirst action.",
      });
    }
  });

  return app;
}

function publicState(state) {
  return {
    challenge: state.challenge ? toPublicChallenge(state.challenge) : null,
    turnsUsed: state.turnsUsed,
    maxTurns: MAX_TURNS,
    hintsUsed: state.hintsUsed,
    maxHints: MAX_HINTS,
    clarificationsUsed: state.clarificationsUsed,
    maxClarifications: MAX_CLARIFICATIONS,
    runEnded: state.runEnded,
    endReason: state.endReason,
    understandingLabel: state.understandingLabel,
    nextStepRecommendation: state.nextStepRecommendation,
    summary: state.summary,
    referenceSolution: state.referenceSolution,
    strengths: state.strengths || [],
    misconceptions: state.misconceptions || [],
    hintsDelivered: state.hintsDelivered || [],
    history: state.history,
    providerStatus: state.providerStatus,
    fallbackUsed: state.fallbackUsed,
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const port = Number(process.env.PORT) || 3000;
  const app = createApp();
  app.listen(port, () => {
    console.log(`PromptWars AI Learning Companion running at http://localhost:${port}`);
  });
}

export default createApp();
