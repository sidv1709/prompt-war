import type {
  AIResponseEnvelope,
  CareerIntersection,
  CareerRoadmap,
  ExperienceFeedback,
  ExperienceScenario,
  ExperienceType,
  PolarisJourneyState,
  ReflectionPayload,
  StartingStateId,
  UncertaintyAction,
} from "../types/polaris";

export interface StudentContextRequest {
  startingState: StartingStateId;
  optionalInterest?: string;
  selectedInterests: string[];
  uncertaintyHistory: UncertaintyAction[];
  roundNumber?: 2 | 3;
  exploredIntersections?: string[];
  experienceFeedback?: Array<{
    title: string;
    type: ExperienceType;
    enjoyed: ExperienceFeedback["enjoyed"];
    learnMore: ExperienceFeedback["learnMore"];
    challengingInGoodWay: ExperienceFeedback["challengingInGoodWay"];
    interestedAspect?: string;
    demonstratedSkills: string[];
  }>;
  experienceType?: ExperienceType;
  topicHint?: string;
  targetDirection?: string;
  selectedPathway?: string;
  completedTaskTitles?: string[];
  revisionNote?: string;
}

export interface AIRequestOptions {
  signal?: AbortSignal;
  forceRefresh?: boolean;
}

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
const MAX_CACHE_ENTRIES = 32;

interface InFlightEntry {
  cacheKey: string;
  controller: AbortController;
  waiters: number;
  promise: Promise<AIResponseEnvelope<unknown>>;
}

const inFlightRequests = new Map<string, InFlightEntry>();
const responseCache = new Map<string, AIResponseEnvelope<unknown>>();

function createAbortError(): Error {
  const err = new Error("Request cancelled.");
  err.name = "AbortError";
  return err;
}

export function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

export function clearAICache(): void {
  responseCache.clear();
}

export function abortAllAIRequests(): void {
  for (const entry of inFlightRequests.values()) {
    entry.controller.abort();
  }
  inFlightRequests.clear();
}

function setCachedResponse(
  cacheKey: string,
  value: AIResponseEnvelope<unknown>
): void {
  if (responseCache.has(cacheKey)) {
    responseCache.delete(cacheKey);
  } else if (responseCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey !== undefined) {
      responseCache.delete(oldestKey);
    }
  }
  responseCache.set(cacheKey, value);
}

export function buildStudentContext(
  state: PolarisJourneyState,
  overrides: Partial<StudentContextRequest> = {}
): StudentContextRequest {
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

function withCallerSignal<T>(
  promise: Promise<T>,
  signal: AbortSignal | undefined,
  onCallerAbort: () => void
): Promise<T> {
  if (!signal) {
    return promise;
  }
  if (signal.aborted) {
    onCallerAbort();
    return Promise.reject(createAbortError());
  }

  return new Promise<T>((resolve, reject) => {
    const handleAbort = () => {
      onCallerAbort();
      reject(createAbortError());
    };
    signal.addEventListener("abort", handleAbort, { once: true });

    promise.then(
      (value) => {
        signal.removeEventListener("abort", handleAbort);
        resolve(value);
      },
      (err) => {
        signal.removeEventListener("abort", handleAbort);
        reject(err);
      }
    );
  });
}

async function postAI<T>(
  endpoint: string,
  payload: StudentContextRequest,
  dedupeKey: string,
  options: AIRequestOptions = {}
): Promise<AIResponseEnvelope<T>> {
  const { signal, forceRefresh = false } = options;

  if (signal?.aborted) {
    throw createAbortError();
  }

  const serializedPayload = JSON.stringify(payload);
  const cacheKey = `${endpoint}::${serializedPayload}`;

  if (forceRefresh) {
    responseCache.delete(cacheKey);
    const prev = inFlightRequests.get(dedupeKey);
    if (prev) {
      prev.controller.abort();
      inFlightRequests.delete(dedupeKey);
    }
  } else {
    const cached = responseCache.get(cacheKey);
    if (cached) {
      // Refresh LRU ordering
      responseCache.delete(cacheKey);
      responseCache.set(cacheKey, cached);
      return cached as AIResponseEnvelope<T>;
    }

    const existing = inFlightRequests.get(dedupeKey);
    if (existing) {
      if (existing.cacheKey === cacheKey) {
        existing.waiters += 1;
        return withCallerSignal(
          existing.promise as Promise<AIResponseEnvelope<T>>,
          signal,
          () => {
            existing.waiters -= 1;
            if (existing.waiters <= 0) {
              existing.controller.abort();
              if (inFlightRequests.get(dedupeKey) === existing) {
                inFlightRequests.delete(dedupeKey);
              }
            }
          }
        );
      }
      // Payload superseded previous in-flight request for this slot
      existing.controller.abort();
      inFlightRequests.delete(dedupeKey);
    }
  }

  const controller = new AbortController();
  const url = `${API_BASE}/api/ai/${endpoint}`;

  const entry: InFlightEntry = {
    cacheKey,
    controller,
    waiters: 1,
    promise: (async () => {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: serializedPayload,
        signal: controller.signal,
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          data && typeof data.error === "string"
            ? data.error
            : `Request failed with status ${response.status}`;
        throw new Error(message);
      }

      const envelope = data as AIResponseEnvelope<unknown>;
      if (envelope.source === "ai") {
        setCachedResponse(cacheKey, envelope);
      }
      return envelope;
    })().finally(() => {
      if (inFlightRequests.get(dedupeKey) === entry) {
        inFlightRequests.delete(dedupeKey);
      }
    }),
  };

  inFlightRequests.set(dedupeKey, entry);

  return withCallerSignal(
    entry.promise as Promise<AIResponseEnvelope<T>>,
    signal,
    () => {
      entry.waiters -= 1;
      if (entry.waiters <= 0) {
        entry.controller.abort();
        if (inFlightRequests.get(dedupeKey) === entry) {
          inFlightRequests.delete(dedupeKey);
        }
      }
    }
  );
}

export function fetchNextInterests(
  state: PolarisJourneyState,
  roundNumber: 2 | 3,
  options?: AIRequestOptions
): Promise<AIResponseEnvelope<{ promptLabel: string; options: string[] }>> {
  return postAI(
    "interests",
    buildStudentContext(state, { roundNumber }),
    `interests-${roundNumber}`,
    options
  );
}

export function fetchIntersections(
  state: PolarisJourneyState,
  options?: AIRequestOptions
): Promise<AIResponseEnvelope<CareerIntersection[]>> {
  return postAI(
    "intersections",
    buildStudentContext(state),
    "intersections",
    options
  );
}

export function fetchExperienceScenario(
  state: PolarisJourneyState,
  experienceType?: ExperienceType,
  topicHint?: string,
  options?: AIRequestOptions
): Promise<AIResponseEnvelope<ExperienceScenario>> {
  const topicKey = topicHint?.trim().toLowerCase() || "default";
  return postAI(
    "experience",
    buildStudentContext(state, { experienceType, topicHint }),
    `experience-${experienceType ?? "default"}-${topicKey}`,
    options
  );
}

export function fetchReflection(
  state: PolarisJourneyState,
  options?: AIRequestOptions
): Promise<AIResponseEnvelope<ReflectionPayload>> {
  return postAI(
    "reflection",
    buildStudentContext(state),
    "reflection",
    options
  );
}

export function fetchRoadmap(
  state: PolarisJourneyState,
  targetDirection?: string,
  selectedPathway?: string,
  revisionNote?: string,
  options?: AIRequestOptions
): Promise<AIResponseEnvelope<CareerRoadmap>> {
  return postAI(
    "roadmap",
    buildStudentContext(state, {
      targetDirection,
      selectedPathway,
      revisionNote,
    }),
    `roadmap-${targetDirection ?? "default"}`,
    options
  );
}
