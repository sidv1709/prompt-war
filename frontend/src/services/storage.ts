import type { JourneyStage, PolarisJourneyState } from "../types/polaris";

const STORAGE_KEY = "polaris_journey_v1";

export const INITIAL_ROUND_1_INTERESTS: string[] = [
  "Space",
  "Technology",
  "Creating art",
  "Understanding people",
  "Helping others",
  "Nature",
  "Building things",
  "Music",
  "Business",
  "Solving mysteries",
  "Storytelling",
  "Biology",
  "Design",
  "Mathematics",
  "Social issues",
  "Experimenting",
];

export const STAGE_ORDER: JourneyStage[] = [
  "arrival",
  "understand",
  "constellation",
  "intersection",
  "experience",
  "reflection",
  "pathways",
  "trajectory",
];

export function createInitialJourneyState(): PolarisJourneyState {
  return {
    version: 1,
    currentStage: "arrival",
    highestStageIndex: 0,
    optionalInterest: "",
    constellationRound: 1,
    rounds: {
      1: {
        round: 1,
        promptLabel: "Tap anything that sparks even a little curiosity.",
        options: INITIAL_ROUND_1_INTERESTS,
        selected: [],
      },
      2: {
        round: 2,
        promptLabel: "Explore specific activities shaped by your curiosity.",
        options: [],
        selected: [],
      },
      3: {
        round: 3,
        promptLabel: "What kind of work or impact feels motivating?",
        options: [],
        selected: [],
      },
    },
    intersections: [],
    experiencesCompleted: [],
    comparedPathwayIds: ["science-pcm", "humanities"],
    sidebarUnlocked: false,
    stale: {},
    updatedAt: new Date().toISOString(),
  };
}

export function loadSavedJourney(): PolarisJourneyState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<PolarisJourneyState>;
    if (
      !parsed ||
      parsed.version !== 1 ||
      typeof parsed.currentStage !== "string" ||
      !STAGE_ORDER.includes(parsed.currentStage as JourneyStage) ||
      !parsed.rounds ||
      !parsed.rounds[1]
    ) {
      return null;
    }

    const base = createInitialJourneyState();
    return {
      ...base,
      ...parsed,
      rounds: {
        1: { ...base.rounds[1], ...parsed.rounds[1] },
        2: { ...base.rounds[2], ...(parsed.rounds[2] ?? {}) },
        3: { ...base.rounds[3], ...(parsed.rounds[3] ?? {}) },
      },
      experiencesCompleted: Array.isArray(parsed.experiencesCompleted)
        ? parsed.experiencesCompleted
        : [],
      intersections: Array.isArray(parsed.intersections)
        ? parsed.intersections
        : [],
      comparedPathwayIds:
        Array.isArray(parsed.comparedPathwayIds) &&
        parsed.comparedPathwayIds.length === 2
          ? [parsed.comparedPathwayIds[0], parsed.comparedPathwayIds[1]]
          : base.comparedPathwayIds,
      sidebarUnlocked: Boolean(parsed.sidebarUnlocked ?? parsed.roadmap),
      stale: parsed.stale && typeof parsed.stale === "object" ? parsed.stale : {},
    };
  } catch {
    return null;
  }
}

let lastSavedBody = "";

export function saveJourney(state: PolarisJourneyState): void {
  try {
    const { updatedAt: _ignored, ...comparable } = state;
    const comparableJson = JSON.stringify(comparable);
    if (comparableJson === lastSavedBody) {
      return;
    }
    const payload: PolarisJourneyState = {
      ...state,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    lastSavedBody = comparableJson;
  } catch {
    // Gracefully ignore storage quota / privacy mode errors
  }
}

export function clearSavedJourney(): void {
  lastSavedBody = "";
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage unavailability
  }
}
