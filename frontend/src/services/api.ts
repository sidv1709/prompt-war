import type {
  AIResponseEnvelope,
  CareerIntersection,
  CareerRoadmap,
  ExperienceScenario,
  ExperienceType,
  PolarisJourneyState,
  ReflectionPayload,
  UncertaintyAction,
} from "../types/polaris";

function resolveApiBase(): string {
  const configured = (
    import.meta.env.VITE_API_BASE_URL as string | undefined
  )
    ?.trim()
    .replace(/\/$/, "");
  if (!configured) {
    return "";
  }
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(configured)) {
    return "";
  }
  return configured;
}

const API_BASE = resolveApiBase();

const inFlightRequests = new Map<string, Promise<unknown>>();

export function buildStudentContext(
  state: PolarisJourneyState,
  overrides: Record<string, unknown> = {}
): Record<string, unknown> {
  const selectedInterests = Array.from(
    new Set([
      ...state.rounds[1].selected,
      ...state.rounds[2].selected,
      ...state.rounds[3].selected,
    ])
  );

  const uncertaintyHistory: UncertaintyAction[] = [
    state.rounds[1].uncertaintyAction,
    state.rounds[2].uncertaintyAction,
    state.rounds[3].uncertaintyAction,
  ].filter((u): u is UncertaintyAction => Boolean(u));

  return {
    startingState: state.startingState ?? "not-explored",
    optionalInterest: state.optionalInterest.trim() || undefined,
    selectedInterests,
    uncertaintyHistory,
    exploredIntersections: state.intersections.map((i) => i.fieldName),
    experienceFeedback: state.experiencesCompleted.map((exp) => ({
      title: exp.title,
      type: exp.type,
      enjoyed: exp.enjoyed,
      learnMore: exp.learnMore,
      challengingInGoodWay: exp.challengingInGoodWay,
      interestedAspect: exp.interestedAspect,
      demonstratedSkills: exp.demonstratedSkills,
    })),
    targetDirection: state.preferredDirectionTitle,
    selectedPathway: state.selectedPathwayId,
    completedTaskTitles: state.roadmap?.weeklyPlan
      .filter((t) => t.completed)
      .map((t) => t.title),
    ...overrides,
  };
}

async function postAI<T>(
  endpoint: string,
  payload: Record<string, unknown>,
  dedupeKey: string
): Promise<AIResponseEnvelope<T>> {
  const existing = inFlightRequests.get(dedupeKey);
  if (existing) {
    return existing as Promise<AIResponseEnvelope<T>>;
  }

  const url = `${API_BASE}/api/ai/${endpoint}`;
  const reqPromise = (async () => {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const message =
        data && typeof data.error === "string"
          ? data.error
          : `Request failed with status ${response.status}`;
      throw new Error(message);
    }
    return data as AIResponseEnvelope<T>;
  })();

  inFlightRequests.set(dedupeKey, reqPromise);
  try {
    return await reqPromise;
  } finally {
    inFlightRequests.delete(dedupeKey);
  }
}

export function fetchNextInterests(
  state: PolarisJourneyState,
  roundNumber: 2 | 3
): Promise<AIResponseEnvelope<{ promptLabel: string; options: string[] }>> {
  return postAI(
    "interests",
    buildStudentContext(state, { roundNumber }),
    `interests-${roundNumber}`
  );
}

export function fetchIntersections(
  state: PolarisJourneyState
): Promise<AIResponseEnvelope<CareerIntersection[]>> {
  return postAI(
    "intersections",
    buildStudentContext(state),
    "intersections"
  );
}

export function fetchExperienceScenario(
  state: PolarisJourneyState,
  experienceType?: ExperienceType,
  topicHint?: string
): Promise<AIResponseEnvelope<ExperienceScenario>> {
  const topicKey = topicHint?.trim().toLowerCase() || "default";
  return postAI(
    "experience",
    buildStudentContext(state, { experienceType, topicHint }),
    `experience-${experienceType ?? "default"}-${topicKey}`
  );
}

export function fetchReflection(
  state: PolarisJourneyState
): Promise<AIResponseEnvelope<ReflectionPayload>> {
  return postAI("reflection", buildStudentContext(state), "reflection");
}

export function fetchRoadmap(
  state: PolarisJourneyState,
  targetDirection?: string,
  selectedPathway?: string,
  revisionNote?: string
): Promise<AIResponseEnvelope<CareerRoadmap>> {
  return postAI(
    "roadmap",
    buildStudentContext(state, {
      targetDirection,
      selectedPathway,
      revisionNote,
    }),
    `roadmap-${targetDirection ?? "default"}`
  );
}
