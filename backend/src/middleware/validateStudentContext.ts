import type { NextFunction, Request, Response } from "express";
import { assertNoPii, isAIServiceError } from "../services";
import {
  EXPERIENCE_TYPES as EXPERIENCE_TYPE_LIST,
  STARTING_STATE_IDS,
  UNCERTAINTY_ACTIONS as UNCERTAINTY_ACTION_LIST,
  type ExperienceType,
  type StartingStateId,
  type StudentContextPayload,
  type UncertaintyAction,
} from "../types/polaris.types";

const STARTING_STATES = new Set<StartingStateId>(STARTING_STATE_IDS);
const UNCERTAINTY_ACTIONS = new Set<UncertaintyAction>(UNCERTAINTY_ACTION_LIST);
const EXPERIENCE_TYPES = new Set<ExperienceType>(EXPERIENCE_TYPE_LIST);

function sanitizeStringArray(input: unknown, maxItems: number, maxLen = 80): string[] {
  if (!Array.isArray(input)) {
    return [];
  }
  return input
    .filter((item): item is string => typeof item === "string")
    .map((s) => s.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

export function parseStudentContext(body: unknown): StudentContextPayload {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new Error("Request body must be a JSON object.");
  }

  const raw = body as Record<string, unknown>;
  const startingState =
    typeof raw.startingState === "string" &&
    STARTING_STATES.has(raw.startingState as StartingStateId)
      ? (raw.startingState as StartingStateId)
      : "not-explored";

  const optionalInterest =
    typeof raw.optionalInterest === "string"
      ? raw.optionalInterest.trim().slice(0, 120)
      : undefined;

  if (optionalInterest) {
    assertNoPii(optionalInterest, "Optional interest");
  }

  const selectedInterests = sanitizeStringArray(raw.selectedInterests, 24);
  for (const item of selectedInterests) {
    assertNoPii(item, "Selected interest");
  }

  const uncertaintyHistory = Array.isArray(raw.uncertaintyHistory)
    ? raw.uncertaintyHistory.filter(
        (u): u is UncertaintyAction =>
          typeof u === "string" && UNCERTAINTY_ACTIONS.has(u as UncertaintyAction)
      )
    : [];

  const roundNumber =
    raw.roundNumber === 2 || raw.roundNumber === 3 ? raw.roundNumber : undefined;

  const exploredIntersections = sanitizeStringArray(raw.exploredIntersections, 6);
  for (const item of exploredIntersections) {
    assertNoPii(item, "Explored intersection");
  }
  const completedTaskTitles = sanitizeStringArray(raw.completedTaskTitles, 10, 100);
  for (const title of completedTaskTitles) {
    assertNoPii(title, "Completed task title");
  }

  const targetDirection =
    typeof raw.targetDirection === "string"
      ? raw.targetDirection.trim().slice(0, 120)
      : undefined;
  if (targetDirection) {
    assertNoPii(targetDirection, "Target direction");
  }
  const selectedPathway =
    typeof raw.selectedPathway === "string"
      ? raw.selectedPathway.trim().slice(0, 120)
      : undefined;
  if (selectedPathway) {
    assertNoPii(selectedPathway, "Selected pathway");
  }
  const revisionNote =
    typeof raw.revisionNote === "string"
      ? raw.revisionNote.trim().slice(0, 200)
      : undefined;

  if (revisionNote) {
    assertNoPii(revisionNote, "Revision note");
  }

  const experienceFeedback = Array.isArray(raw.experienceFeedback)
    ? raw.experienceFeedback
        .slice(0, 6)
        .filter((f): f is Record<string, unknown> => typeof f === "object" && f !== null)
        .map((f) => {
          const title =
            typeof f.title === "string" ? f.title.trim().slice(0, 120) : "Experience";
          const interestedAspect =
            typeof f.interestedAspect === "string"
              ? f.interestedAspect.trim().slice(0, 160)
              : undefined;
          assertNoPii(title, "Experience title");
          if (interestedAspect) {
            assertNoPii(interestedAspect, "Interested aspect");
          }
          return {
            title,
            type:
              typeof f.type === "string" && EXPERIENCE_TYPES.has(f.type as ExperienceType)
                ? (f.type as ExperienceType)
                : "design-planning",
            enjoyed: typeof f.enjoyed === "string" ? f.enjoyed.slice(0, 20) : "not-sure",
            learnMore:
              typeof f.learnMore === "string" ? f.learnMore.slice(0, 20) : "not-sure",
            challengingInGoodWay:
              typeof f.challengingInGoodWay === "string"
                ? f.challengingInGoodWay.slice(0, 20)
                : "not-sure",
            interestedAspect,
            demonstratedSkills: sanitizeStringArray(f.demonstratedSkills, 6),
          };
        })
    : undefined;

  return {
    startingState,
    optionalInterest,
    selectedInterests,
    uncertaintyHistory,
    roundNumber,
    exploredIntersections,
    experienceFeedback,
    targetDirection,
    selectedPathway,
    completedTaskTitles,
    revisionNote,
  };
}

export function validateAIRequest(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    res.locals.studentContext = parseStudentContext(req.body);
    next();
  } catch (err) {
    if (isAIServiceError(err)) {
      res.status(err.statusCode).json({ error: err.message, code: err.code });
      return;
    }
    res.status(400).json({
      error: err instanceof Error ? err.message : "Invalid request payload.",
    });
  }
}
