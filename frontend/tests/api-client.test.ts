import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  abortAllAIRequests,
  buildStudentContext,
  clearAICache,
  fetchExperienceScenario,
  fetchIntersections,
  isAbortError,
} from "../src/services/api";
import { createInitialJourneyState } from "../src/services/storage";

describe("frontend API client caching, deduplication, and cancellation", () => {
  beforeEach(() => {
    clearAICache();
    abortAllAIRequests();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    abortAllAIRequests();
  });

  it("builds sanitized student context across rounds and completed tasks", () => {
    const state = createInitialJourneyState();
    state.startingState = "curious-many";
    state.optionalInterest = "  astrophysics  ";
    state.rounds[1].selected = ["Space", "Design"];
    state.rounds[2].selected = ["Design", "3D modeling"];
    state.rounds[2].uncertaintyAction = "surprise-me";
    state.roadmap = {
      directionTitle: "Space Viz",
      pathwayName: "Science (PCM)",
      timeline: [],
      weeklyPlan: [
        {
          id: "t1",
          dayLabel: "Day 1",
          title: "Pick a mission photo",
          action: "Look closely",
          explanation: "Why",
          completed: true,
        },
        {
          id: "t2",
          dayLabel: "Day 2",
          title: "Sketch diagram",
          action: "Draw",
          explanation: "Why",
          completed: false,
        },
      ],
    };

    const ctx = buildStudentContext(state);
    expect(ctx.startingState).toBe("curious-many");
    expect(ctx.optionalInterest).toBe("astrophysics");
    expect(ctx.selectedInterests).toEqual(["Space", "Design", "3D modeling"]);
    expect(ctx.uncertaintyHistory).toEqual(["surprise-me"]);
    expect(ctx.completedTaskTitles).toEqual(["Pick a mission photo"]);
  });

  it("caches source='ai' responses, skips caching fallbacks, and supports forceRefresh", async () => {
    const state = createInitialJourneyState();
    state.rounds[1].selected = ["Space"];

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          source: "ai",
          model: "gemini-3.5-flash-lite",
          data: [{ id: "c1", fieldName: "Astro Viz" }],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          source: "ai",
          model: "gemini-3.5-flash-lite",
          data: [{ id: "c2", fieldName: "Refreshed Astro" }],
        }),
      });
    vi.stubGlobal("fetch", fetchMock);

    const first = await fetchIntersections(state);
    const second = await fetchIntersections(state);
    expect(first.data[0].fieldName).toBe("Astro Viz");
    expect(second.data[0].fieldName).toBe("Astro Viz");
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const refreshed = await fetchIntersections(state, { forceRefresh: true });
    expect(refreshed.data[0].fieldName).toBe("Refreshed Astro");
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // Fallback responses must NOT be cached
    clearAICache();
    const fallbackFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        source: "fallback",
        data: { id: "fb" },
      }),
    });
    vi.stubGlobal("fetch", fallbackFetch);

    await fetchExperienceScenario(state, "logic-puzzle", "Orbit");
    await fetchExperienceScenario(state, "logic-puzzle", "Orbit");
    expect(fallbackFetch).toHaveBeenCalledTimes(2);
  });

  it("deduplicates concurrent in-flight requests and cancels cleanly with AbortSignal", async () => {
    const state = createInitialJourneyState();
    let resolveFetch!: (val: unknown) => void;
    const fetchMock = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise((resolve, reject) => {
          resolveFetch = resolve;
          init?.signal?.addEventListener("abort", () => {
            const err = new Error("Aborted");
            err.name = "AbortError";
            reject(err);
          });
        })
    );
    vi.stubGlobal("fetch", fetchMock);

    const p1 = fetchIntersections(state);
    const p2 = fetchIntersections(state);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    resolveFetch({
      ok: true,
      json: async () => ({ source: "ai", data: [{ id: "shared" }] }),
    });
    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1).toEqual(r2);

    clearAICache();
    const controller = new AbortController();
    const abortedReq = fetchIntersections(state, { signal: controller.signal });
    controller.abort();
    await expect(abortedReq).rejects.toSatisfy((err) => isAbortError(err));
  });

  it("surfaces server JSON error messages on non-OK HTTP responses", async () => {
    const state = createInitialJourneyState();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({ error: "Prompt must not contain PII." }),
      })
    );

    await expect(fetchIntersections(state)).rejects.toThrow(
      "Prompt must not contain PII."
    );
  });
});
