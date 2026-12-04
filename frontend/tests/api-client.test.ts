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

  it("surfaces server JSON error messages and fallback status text on non-OK HTTP responses", async () => {
    const state = createInitialJourneyState();
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce({
          ok: false,
          status: 400,
          json: async () => ({ error: "Prompt must not contain PII." }),
        })
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
          json: async () => {
            throw new Error("not json");
          },
        })
    );

    await expect(fetchIntersections(state)).rejects.toThrow(
      "Prompt must not contain PII."
    );
    await expect(fetchIntersections(state)).rejects.toThrow(
      "Request failed with status 500"
    );
  });

  it("evicts oldest cache entries past 32 items and supersedes obsolete in-flight requests", async () => {
    const fetchMock = vi.fn().mockImplementation(async (_url, init?: RequestInit) => {
      const parsed = JSON.parse(String(init?.body ?? "{}"));
      return {
        ok: true,
        json: async () => ({
          source: "ai",
          data: [{ id: parsed.topicHint ?? "id" }],
        }),
      };
    });
    vi.stubGlobal("fetch", fetchMock);

    // Fill 33 distinct entries so entry 0 is evicted by LRU
    const baseState = createInitialJourneyState();
    for (let i = 0; i < 33; i++) {
      await fetchExperienceScenario(baseState, "design-planning", `Topic ${i}`);
    }
    expect(fetchMock).toHaveBeenCalledTimes(33);

    // Topic 32 is still cached, Topic 0 was evicted -> re-fetches Topic 0
    await fetchExperienceScenario(baseState, "design-planning", "Topic 32");
    expect(fetchMock).toHaveBeenCalledTimes(33);
    await fetchExperienceScenario(baseState, "design-planning", "Topic 0");
    expect(fetchMock).toHaveBeenCalledTimes(34);

    // Superseding in-flight request for the same slot aborts the earlier fetch
    const signals: AbortSignal[] = [];
    let resolveSecond!: (v: unknown) => void;
    vi.stubGlobal(
      "fetch",
      vi.fn((_url: string, init?: RequestInit) => {
        if (init?.signal) signals.push(init.signal);
        if (signals.length === 1) {
          return new Promise((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => {
              const err = new Error("Aborted");
              err.name = "AbortError";
              reject(err);
            });
          });
        }
        return new Promise((resolve) => {
          resolveSecond = resolve;
        });
      })
    );

    const s1 = createInitialJourneyState();
    s1.rounds[1].selected = ["Space"];
    const s2 = createInitialJourneyState();
    s2.rounds[1].selected = ["Music"];

    const req1 = fetchIntersections(s1);
    const req2 = fetchIntersections(s2);
    expect(signals[0].aborted).toBe(true);
    expect(signals[1].aborted).toBe(false);

    resolveSecond({
      ok: true,
      json: async () => ({ source: "ai", data: [{ id: "newest" }] }),
    });
    await expect(req1).rejects.toSatisfy((e) => isAbortError(e));
    expect((await req2).data[0].id).toBe("newest");
  });

  it("keeps shared in-flight request alive until the last waiting caller aborts", async () => {
    const state = createInitialJourneyState();
    let resolveShared!: (v: unknown) => void;
    let underlyingAborted = false;
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_url: string, init?: RequestInit) =>
          new Promise((resolve) => {
            resolveShared = resolve;
            init?.signal?.addEventListener("abort", () => {
              underlyingAborted = true;
            });
          })
      )
    );

    const c1 = new AbortController();
    const c2 = new AbortController();
    const p1 = fetchIntersections(state, { signal: c1.signal });
    const p2 = fetchIntersections(state, { signal: c2.signal });

    c1.abort();
    await expect(p1).rejects.toSatisfy((e) => isAbortError(e));
    expect(underlyingAborted).toBe(false);

    resolveShared({
      ok: true,
      json: async () => ({ source: "ai", data: [{ id: "shared-ok" }] }),
    });
    expect((await p2).data[0].id).toBe("shared-ok");
  });
});
