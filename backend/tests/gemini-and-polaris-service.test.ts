import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AIServiceError } from "../src/services/ai.errors";
import { GeminiAIService } from "../src/services/gemini.service";
import { PolarisAIService } from "../src/services/polaris-ai.service";
import type { StudentContextPayload } from "../src/types/polaris.types";

const generateContentMock = vi.fn();
const googleGenAIConstructorCalls: Array<Record<string, unknown>> = [];

vi.mock("@google/genai", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@google/genai")>();
  return {
    ...actual,
    GoogleGenAI: vi.fn(function MockGoogleGenAI(opts: Record<string, unknown>) {
      googleGenAIConstructorCalls.push(opts);
      return {
        models: {
          generateContent: generateContentMock,
        },
      };
    }),
  };
});

const SAMPLE_CTX: StudentContextPayload = {
  startingState: "curious-many",
  optionalInterest: "space telescopes and storytelling",
  selectedInterests: ["Space", "Creating art", "Technology"],
  uncertaintyHistory: [],
  roundNumber: 2,
  exploredIntersections: ["Scientific Visualization"],
  experienceFeedback: [
    {
      title: "Lunar Habitat Layout",
      type: "design-planning",
      enjoyed: "yes",
      learnMore: "yes",
      challengingInGoodWay: "yes",
      demonstratedSkills: ["Constraint balancing"],
    },
  ],
  targetDirection: "Science Communication & Visual Storytelling",
  selectedPathway: "Science with PCM + Design Portfolio",
  completedTaskTitles: ["Find one space photo"],
};

describe("GeminiAIService", () => {
  const origKey = process.env.GEMINI_API_KEY;
  const origModel = process.env.GEMINI_MODEL;

  beforeEach(() => {
    generateContentMock.mockReset();
    googleGenAIConstructorCalls.length = 0;
  });

  afterEach(() => {
    if (origKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = origKey;
    if (origModel === undefined) delete process.env.GEMINI_MODEL;
    else process.env.GEMINI_MODEL = origModel;
  });

  it("reads GEMINI_API_KEY and GEMINI_MODEL dynamically from process.env at runtime", async () => {
    process.env.GEMINI_API_KEY = "";
    process.env.GEMINI_MODEL = "gemini-3.5-flash-lite";
    const service = new GeminiAIService();

    expect(service.getConfigSummary()).toEqual({
      configured: false,
      model: "gemini-3.5-flash-lite",
      timeoutMs: 15000,
    });

    await expect(
      service.generateStructuredJson({
        prompt: "Hello",
        validate: (v) => v,
      })
    ).rejects.toMatchObject({ code: "MISSING_API_KEY", statusCode: 503 });

    process.env.GEMINI_API_KEY = "test-runtime-key";
    process.env.GEMINI_MODEL = "gemini-4-hydrogen";
    expect(service.getConfigSummary()).toMatchObject({
      configured: true,
      model: "gemini-4-hydrogen",
    });

    generateContentMock.mockResolvedValueOnce({
      text: '{"ok":true}',
      usageMetadata: {
        promptTokenCount: 10,
        candidatesTokenCount: 5,
        totalTokenCount: 15,
      },
    });

    const result = await service.generateStructuredJson({
      prompt: "Return ok",
      validate: (v) => v as { ok: boolean },
    });

    expect(result).toEqual({
      data: { ok: true },
      model: "gemini-4-hydrogen",
      usage: { promptTokens: 10, outputTokens: 5, totalTokens: 15 },
    });
    expect(googleGenAIConstructorCalls[0]).toMatchObject({
      apiKey: "test-runtime-key",
    });
    const callArgs = generateContentMock.mock.calls[0][0];
    expect(callArgs.model).toBe("gemini-4-hydrogen");
    expect(callArgs.config.thinkingConfig).toBeDefined();
    expect(callArgs.config.temperature).toBeUndefined();
  });

  it("passes temperature and maxOutputTokens for non-Gemini-4 models", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    process.env.GEMINI_MODEL = "gemini-3.5-flash-lite";
    const service = new GeminiAIService();

    generateContentMock.mockResolvedValueOnce({
      text: '{"ok":true}',
    });

    await service.generateStructuredJson({
      prompt: "Return ok",
      temperature: 0.35,
      maxOutputTokens: 320,
      validate: (v) => v,
    });

    const callArgs = generateContentMock.mock.calls[0][0];
    expect(callArgs.model).toBe("gemini-3.5-flash-lite");
    expect(callArgs.config.temperature).toBe(0.35);
    expect(callArgs.config.maxOutputTokens).toBe(320);
    expect(callArgs.config.thinkingConfig).toBeUndefined();
  });

  it("rejects empty prompts, PII, and dual schema definitions before calling SDK", async () => {
    const service = new GeminiAIService({ apiKey: "key" });

    await expect(
      service.generateStructuredJson({ prompt: "   ", validate: (v) => v })
    ).rejects.toMatchObject({ code: "INVALID_INPUT", statusCode: 400 });

    await expect(
      service.generateStructuredJson({
        prompt: "Email a@b.com",
        validate: (v) => v,
      })
    ).rejects.toMatchObject({ code: "INVALID_INPUT", statusCode: 400 });

    await expect(
      service.generateStructuredJson({
        prompt: "Valid",
        responseSchema: {},
        responseJsonSchema: {},
        validate: (v) => v,
      })
    ).rejects.toMatchObject({ code: "INVALID_INPUT", statusCode: 400 });

    expect(generateContentMock).not.toHaveBeenCalled();
  });

  it("normalizes timeouts when Gemini request exceeds timeoutMs", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    const service = new GeminiAIService({ defaultTimeoutMs: 25 });
    const consoleErr = vi.spyOn(console, "error").mockImplementation(() => {});

    generateContentMock.mockImplementationOnce(
      ({ config }: { config: { abortSignal: AbortSignal } }) =>
        new Promise((_resolve, reject) => {
          config.abortSignal.addEventListener("abort", () => {
            const err = new Error("Aborted");
            err.name = "AbortError";
            reject(err);
          });
        })
    );

    await expect(
      service.generateStructuredJson({ prompt: "Slow request", validate: (v) => v })
    ).rejects.toMatchObject({ code: "TIMEOUT", statusCode: 504 });

    expect(consoleErr).toHaveBeenCalled();
  });
});

describe("PolarisAIService orchestration & fallback resilience", () => {
  it("returns source='ai' when structured Gemini output passes validation across all flows", async () => {
    const mockAi = {
      generateStructuredJson: vi.fn(),
    };
    const svc = new PolarisAIService(mockAi);

    mockAi.generateStructuredJson.mockImplementationOnce(async ({ validate }) => ({
      model: "gemini-3.5-flash-lite",
      data: validate({
        promptLabel: "Round 2 Sparks",
        options: [
          "Build a planet diorama",
          "Write a mini science zine",
          "Sketch mission patches",
          "Measure night sky brightness",
          "Record short audio explainers",
          "Prototype a Mars rover wheel",
        ],
      }),
    }));

    const interestsRes = await svc.generateNextInterests(SAMPLE_CTX);
    expect(interestsRes.source).toBe("ai");
    expect(interestsRes.model).toBe("gemini-3.5-flash-lite");
    expect(interestsRes.data.options).toHaveLength(6);

    // Reflection enforces at least one broadening alternative even if LLM omits it
    mockAi.generateStructuredJson.mockImplementationOnce(async ({ validate }) => ({
      model: "gemini-3.5-flash-lite",
      data: validate({
        summary: "Your sparks blend visual design and space curiosity.",
        evolvingThemes: ["Visual storytelling", "Systems inquiry"],
        directions: [
          {
            id: "d1",
            title: "Science Illustrator",
            isBroadeningAlternative: false,
            whatProfessionalsDo: "Draw scientific concepts.",
            whyItMayInterestYou: "Connects art and space.",
            evidenceFromJourney: ["Space"],
            skillsToExplore: ["Visual design", "Research"],
            potentialChallenges: ["Deadlines"],
            alternativeRelatedCareers: ["Museum designer", "Animator"],
            suggestedExperienceType: "design-planning",
          },
          {
            id: "d2",
            title: "Space Telemetry Journalist",
            isBroadeningAlternative: false,
            whatProfessionalsDo: "Explain mission data.",
            whyItMayInterestYou: "Connects storytelling and technology.",
            evidenceFromJourney: ["Storytelling"],
            skillsToExplore: ["Writing", "Data"],
            potentialChallenges: ["Fact checking"],
            alternativeRelatedCareers: ["Podcast producer", "Editor"],
            suggestedExperienceType: "pattern-interpretation",
          },
          {
            id: "d3",
            title: "Museum Experience Architect",
            isBroadeningAlternative: false,
            whatProfessionalsDo: "Design interactive exhibits.",
            whyItMayInterestYou: "Combines physical building and narrative.",
            evidenceFromJourney: ["Creating art"],
            skillsToExplore: ["Prototyping", "Spatial layout"],
            potentialChallenges: ["Budget limits"],
            alternativeRelatedCareers: ["Exhibition designer", "Curator"],
            suggestedExperienceType: "human-decision",
          },
        ],
      }),
    }));

    const reflectionRes = await svc.generateReflection(SAMPLE_CTX);
    expect(reflectionRes.source).toBe("ai");
    expect(
      reflectionRes.data.directions.some((d) => d.isBroadeningAlternative)
    ).toBe(true);

    // Roadmap preserves completedTaskTitles across updates
    mockAi.generateStructuredJson.mockImplementationOnce(async ({ validate }) => ({
      model: "gemini-3.5-flash-lite",
      data: validate({
        directionTitle: SAMPLE_CTX.targetDirection,
        pathwayName: SAMPLE_CTX.selectedPathway,
        changeSummary: "Adjusted for lighter portfolio pace.",
        timeline: [
          {
            phase: "Class 10",
            timeframe: "Now",
            title: "Mini zine",
            description: "Sketch one science comic.",
            highlights: ["Keep it joyful"],
          },
          {
            phase: "Class 11–12",
            timeframe: "Next 2 years",
            title: "Keep options open",
            description: "Pair core subjects with visual projects.",
            highlights: ["Build 2 portfolio pieces"],
          },
          {
            phase: "After 12th",
            timeframe: "Year 3+",
            title: "Interdisciplinary degrees",
            description: "Compare design and communication routes.",
            highlights: ["Look at real syllabi"],
          },
        ],
        weeklyPlan: [
          {
            id: "d1",
            dayLabel: "Day 1",
            title: "Find one space photo",
            action: "Pick an inspiring image.",
            explanation: "Sparks visual thinking.",
          },
          {
            id: "d2",
            dayLabel: "Day 2",
            title: "Write 3 captions",
            action: "Explain it simply.",
            explanation: "Builds clarity.",
          },
          {
            id: "d3",
            dayLabel: "Day 3",
            title: "Sketch layout",
            action: "Draw boxes.",
            explanation: "Tests visual pacing.",
          },
          {
            id: "d4",
            dayLabel: "Day 4",
            title: "Share with a friend",
            action: "Ask what clicked.",
            explanation: "Teaches feedback.",
          },
          {
            id: "d5",
            dayLabel: "Day 5",
            title: "Reflect lightly",
            action: "Note favorite step.",
            explanation: "Reveals energy.",
          },
        ],
      }),
    }));

    const roadmapRes = await svc.generateRoadmap(SAMPLE_CTX);
    expect(roadmapRes.source).toBe("ai");
    expect(roadmapRes.data.changeSummary).toBe(
      "Adjusted for lighter portfolio pace."
    );
    expect(roadmapRes.data.weeklyPlan[0].completed).toBe(true);
    expect(roadmapRes.data.weeklyPlan[1].completed).toBe(false);
  });

  it("returns source='ai' for intersections and all five experience simulation schemas", async () => {
    const mockAi = {
      generateStructuredJson: vi.fn(),
    };
    const svc = new PolarisAIService(mockAi);

    mockAi.generateStructuredJson.mockImplementationOnce(async ({ validate }) => ({
      model: "gemini-3.5-flash-lite",
      data: validate({
        intersections: [
          {
            id: "i1",
            fieldName: "Eco Telemetry",
            connectedInterests: ["Space", "Nature"],
            distinction: "emerging-niche",
            distinctionNote: "Niche",
            explanation: "Track ecosystems from orbit.",
            realWorldActivities: ["Analyze NDVI", "Map forests"],
            establishedRoles: ["Remote Sensing Analyst", "Geo Developer"],
            suggestedExperienceType: "pattern-interpretation",
            suggestedExperienceTopic: "Forest Cover",
          },
          {
            id: "i2",
            fieldName: "Human-Centered EdTech",
            connectedInterests: ["Technology", "Creating art"],
            distinction: "established-interdisciplinary",
            distinctionNote: "Established",
            explanation: "Design interactive tools.",
            realWorldActivities: ["Prototype interfaces", "Test usability"],
            establishedRoles: ["UX Designer", "Product Engineer"],
            suggestedExperienceType: "design-planning",
            suggestedExperienceTopic: "Student Studio",
          },
        ],
      }),
    }));

    const intRes = await svc.generateIntersections(SAMPLE_CTX);
    expect(intRes.source).toBe("ai");
    expect(intRes.data).toHaveLength(2);

    const expPayloads: Array<{
      type: "design-planning" | "logic-puzzle" | "resource-allocation" | "pattern-interpretation" | "human-decision";
      payload: Record<string, unknown>;
    }> = [
      {
        type: "design-planning",
        payload: {
          id: "dp1",
          title: "Solar Lab",
          subtitle: "Budget",
          goal: "Design",
          context: "Context",
          designChallenge: {
            budgetPoints: 80,
            maxSlots: 3,
            features: [
              { id: "f1", name: "Solar", cost: 25, impactTag: "Clean", description: "Sun" },
              { id: "f2", name: "Battery", cost: 20, impactTag: "Store", description: "Backup" },
              { id: "f3", name: "Sensor", cost: 15, impactTag: "Track", description: "Data" },
              { id: "f4", name: "Shade", cost: 10, impactTag: "Cool", description: "Roof" },
            ],
          },
        },
      },
      {
        type: "logic-puzzle",
        payload: {
          id: "lp1",
          title: "Relay Flow",
          subtitle: "Order",
          goal: "Sequence",
          context: "Context",
          logicPuzzle: {
            scenarioRule: "Clean then alert",
            steps: [
              { id: "s1", label: "Read", hint: "h1" },
              { id: "s2", label: "Filter", hint: "h2" },
              { id: "s3", label: "Send", hint: "h3" },
            ],
            correctOrderIds: ["s1", "s2", "s3"],
          },
        },
      },
      {
        type: "resource-allocation",
        payload: {
          id: "ra1",
          title: "Eco Budget",
          subtitle: "Balance",
          goal: "Allocate",
          context: "Context",
          resourceAllocation: {
            totalBudget: 100,
            unitLabel: "pts",
            categories: [
              { id: "c1", name: "Water", description: "Clean", recommendedMin: 30, impactArea: "Health" },
              { id: "c2", name: "Trees", description: "Shade", recommendedMin: 20, impactArea: "Air" },
              { id: "c3", name: "Sensors", description: "Track", recommendedMin: 15, impactArea: "Data" },
            ],
          },
        },
      },
      {
        type: "pattern-interpretation",
        payload: {
          id: "pi1",
          title: "Light Curve",
          subtitle: "Signals",
          goal: "Spot dip",
          context: "Context",
          patternInterpretation: {
            datasetTitle: "Star Brightness",
            xAxisLabel: "Night",
            yAxisLabel: "Flux",
            points: [
              { label: "N1", value: 100 },
              { label: "N2", value: 94, note: "Dip" },
              { label: "N3", value: 99 },
              { label: "N4", value: 93 },
              { label: "N5", value: 100 },
            ],
            question: "What causes repeating dips?",
            options: [
              { id: "o1", label: "Orbiting planet", isReasonable: true, feedback: "Periodic dip" },
              { id: "o2", label: "Moonlight", isReasonable: false, feedback: "Irregular" },
            ],
          },
        },
      },
      {
        type: "human-decision",
        payload: {
          id: "hd1",
          title: "Library Access",
          subtitle: "People",
          goal: "Fair plan",
          context: "Context",
          humanDecision: {
            dilemma: "How should seats be shared?",
            stakeholders: ["Students", "Librarians"],
            options: [
              { id: "h1", label: "Quiet + Group zones", tradeoff: "Fewer silent seats", insight: "Serves both" },
              { id: "h2", label: "Silent only", tradeoff: "No group work", insight: "One-sided" },
            ],
          },
        },
      },
    ];

    for (const item of expPayloads) {
      mockAi.generateStructuredJson.mockImplementationOnce(async ({ validate }) => ({
        model: "gemini-3.5-flash-lite",
        data: validate(item.payload),
      }));
      const res = await svc.customizeExperience(SAMPLE_CTX, item.type, "Space");
      expect(res.source).toBe("ai");
      expect(res.data.type).toBe(item.type);
    }
  });

  it("validates logic-puzzle correctOrderIds against step ids and falls back on malformed AI schemas", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const mockAi = {
      generateStructuredJson: vi.fn(async ({ validate }) => ({
        model: "gemini-3.5-flash-lite",
        data: validate({
          id: "lp-bad",
          title: "Broken Puzzle",
          subtitle: "Test",
          goal: "Test",
          context: "Test",
          logicPuzzle: {
            scenarioRule: "Must match",
            steps: [
              { id: "s1", label: "A", hint: "h" },
              { id: "s2", label: "B", hint: "h" },
              { id: "s3", label: "C", hint: "h" },
            ],
            correctOrderIds: ["s1", "s2", "s999"],
          },
        }),
      })),
    };

    const svc = new PolarisAIService(mockAi);
    const res = await svc.customizeExperience(SAMPLE_CTX, "logic-puzzle", "Robotics");
    expect(res.source).toBe("fallback");
    expect(res.data.type).toBe("logic-puzzle");
    expect(res.data.logicPuzzle?.steps.length).toBeGreaterThanOrEqual(3);

    // Invalid intersections (< 2 items), invalid resource-allocation, invalid pattern, invalid human-decision, invalid roadmap
    mockAi.generateStructuredJson.mockImplementationOnce(async ({ validate }) => ({
      model: "m",
      data: validate({ intersections: [] }),
    }));
    expect((await svc.generateIntersections(SAMPLE_CTX)).source).toBe("fallback");

    mockAi.generateStructuredJson.mockImplementationOnce(async ({ validate }) => ({
      model: "m",
      data: validate({
        id: "r",
        title: "t",
        subtitle: "s",
        goal: "g",
        context: "c",
        resourceAllocation: { totalBudget: 100, unitLabel: "pts", categories: [] },
      }),
    }));
    expect((await svc.customizeExperience(SAMPLE_CTX, "resource-allocation")).source).toBe("fallback");

    mockAi.generateStructuredJson.mockImplementationOnce(async ({ validate }) => ({
      model: "m",
      data: validate({
        id: "p",
        title: "t",
        subtitle: "s",
        goal: "g",
        context: "c",
        patternInterpretation: { points: [], options: [] },
      }),
    }));
    expect((await svc.customizeExperience(SAMPLE_CTX, "pattern-interpretation")).source).toBe("fallback");

    mockAi.generateStructuredJson.mockImplementationOnce(async ({ validate }) => ({
      model: "m",
      data: validate({
        id: "h",
        title: "t",
        subtitle: "s",
        goal: "g",
        context: "c",
        humanDecision: { dilemma: "d", stakeholders: ["A", "B"], options: [] },
      }),
    }));
    expect((await svc.customizeExperience(SAMPLE_CTX, "human-decision")).source).toBe("fallback");

    mockAi.generateStructuredJson.mockImplementationOnce(async ({ validate }) => ({
      model: "m",
      data: validate({ directionTitle: "x", pathwayName: "y", timeline: [], weeklyPlan: [] }),
    }));
    expect((await svc.generateRoadmap(SAMPLE_CTX)).source).toBe("fallback");
    expect(warnSpy).toHaveBeenCalled();
  });

  it("returns friendly timeout and rate-limit fallback reasons when AI fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const mockAi = {
      generateStructuredJson: vi
        .fn()
        .mockRejectedValueOnce(new AIServiceError("TIMEOUT", "Timed out", 504, true))
        .mockRejectedValueOnce(
          new AIServiceError("RATE_LIMITED", "Rate limited", 429, true)
        ),
    };

    const svc = new PolarisAIService(mockAi);
    const timeoutRes = await svc.generateIntersections(SAMPLE_CTX);
    expect(timeoutRes.source).toBe("fallback");
    expect(timeoutRes.fallbackReason).toContain("took a little too long");
    expect(timeoutRes.data.length).toBeGreaterThanOrEqual(2);

    const rateRes = await svc.generateReflection(SAMPLE_CTX);
    expect(rateRes.source).toBe("fallback");
    expect(rateRes.fallbackReason).toContain("busy right now");
    expect(rateRes.data.directions.some((d) => d.isBroadeningAlternative)).toBe(true);
  });

  it("generates complete personalized fallbacks across sparse and multi-interest profiles", async () => {
    const {
      getFallbackExperience,
      getFallbackInterests,
      getFallbackIntersections,
      getFallbackReflection,
      getFallbackRoadmap,
    } = await import("../src/services/polaris.fallbacks");

    const sparseCtx: StudentContextPayload = {
      startingState: "no-idea",
      selectedInterests: [],
      uncertaintyHistory: ["not-sure"],
      roundNumber: 2,
    };

    expect(getFallbackInterests(2, sparseCtx).options.length).toBeGreaterThanOrEqual(6);
    expect(getFallbackInterests(3, SAMPLE_CTX).options.length).toBeGreaterThanOrEqual(6);

    const bioCtx: StudentContextPayload = {
      startingState: "curious-many",
      selectedInterests: ["Biology", "Music", "Helping people", "Storytelling"],
      uncertaintyHistory: [],
    };
    expect(getFallbackIntersections(bioCtx).length).toBeGreaterThanOrEqual(2);
    expect(getFallbackIntersections(sparseCtx).length).toBeGreaterThanOrEqual(2);

    for (const t of [
      "design-planning",
      "logic-puzzle",
      "resource-allocation",
      "pattern-interpretation",
      "human-decision",
    ] as const) {
      const exp = getFallbackExperience(t, "Solar Lab");
      expect(exp.type).toBe(t);
    }

    const sparseRef = getFallbackReflection(sparseCtx);
    expect(sparseRef.directions.some((d) => d.isBroadeningAlternative)).toBe(true);

    const roadWithDone = getFallbackRoadmap("EdTech", "Humanities / Arts", [
      "Explore a real-world example",
    ]);
    expect(roadWithDone.changeSummary).toContain("Preserved your 1 completed");
    expect(roadWithDone.weeklyPlan[0].completed).toBe(true);
  });
});
