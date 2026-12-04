import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { AIServiceError, aiService } from "../src/services";

describe("Express API routes integration", () => {
  const app = createApp();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("GET /api/health returns ok status", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  it("GET /api/ai/status returns runtime configuration without leaking secrets", async () => {
    process.env.GEMINI_API_KEY = "AIzaSecretValueNeverExpose";
    process.env.GEMINI_MODEL = "gemini-3.5-flash-lite";

    const res = await request(app).get("/api/ai/status");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      configured: true,
      model: "gemini-3.5-flash-lite",
    });
    expect(JSON.stringify(res.body)).not.toContain("AIzaSecretValueNeverExpose");
  });

  it("POST /api/ai/interests rejects PII with 400", async () => {
    const res = await request(app).post("/api/ai/interests").send({
      startingState: "no-idea",
      optionalInterest: "contact me at student@example.com",
      selectedInterests: ["Space"],
      roundNumber: 2,
    });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("INVALID_INPUT");
  });

  it("POST /api/ai/* endpoints return source='ai' when Gemini mock resolves valid payloads", async () => {
    const spy = vi
      .spyOn(aiService, "generateStructuredJson")
      .mockImplementation(async (req) => {
        if (req.prompt.includes("Round 2") || req.prompt.includes("Round 3")) {
          return {
            model: "gemini-3.5-flash-lite",
            data: req.validate({
              promptLabel: "Curated sparks",
              options: ["A", "B", "C", "D", "E", "F"],
            }),
          };
        }
        if (req.prompt.includes("interdisciplinary fields")) {
          return {
            model: "gemini-3.5-flash-lite",
            data: req.validate({
              intersections: [
                {
                  id: "int-1",
                  fieldName: "Eco-Architecture",
                  connectedInterests: ["Design", "Nature"],
                  distinction: "established-interdisciplinary",
                  distinctionNote: "Combines architecture and ecology.",
                  explanation: "Design climate-resilient buildings.",
                  realWorldActivities: ["Draft passive cooling models", "Test materials"],
                  establishedRoles: ["Sustainable Architect", "Urban Planner"],
                  suggestedExperienceType: "design-planning",
                  suggestedExperienceTopic: "Passive Cooling Studio",
                },
                {
                  id: "int-2",
                  fieldName: "Solar Microgrid Telemetry",
                  connectedInterests: ["Technology", "Nature"],
                  distinction: "emerging-niche",
                  distinctionNote: "Growing clean energy specialization.",
                  explanation: "Monitor community clean power.",
                  realWorldActivities: ["Track inverter data", "Balance demand"],
                  establishedRoles: ["Grid Analyst", "Energy Engineer"],
                  suggestedExperienceType: "pattern-interpretation",
                  suggestedExperienceTopic: "Solar Grid Signal",
                },
              ],
            }),
          };
        }
        return {
          model: "gemini-3.5-flash-lite",
          data: req.validate({
            id: "exp-ai-1",
            title: "Studio Mock",
            subtitle: "Design",
            goal: "Balance energy",
            context: "Test",
            designChallenge: {
              budgetPoints: 80,
              maxSlots: 3,
              features: [
                { id: "f1", name: "Solar", cost: 30, impactTag: "Clean", description: "Power" },
                { id: "f2", name: "Glass", cost: 25, impactTag: "Light", description: "Sun" },
                { id: "f3", name: "Roof", cost: 20, impactTag: "Cool", description: "Shade" },
                { id: "f4", name: "Tank", cost: 20, impactTag: "Water", description: "Rain" },
              ],
            },
          }),
        };
      });

    const interestsRes = await request(app).post("/api/ai/interests").send({
      startingState: "curious-many",
      selectedInterests: ["Space", "Design"],
      uncertaintyHistory: [],
      roundNumber: 2,
    });
    expect(interestsRes.status).toBe(200);
    expect(interestsRes.body.source).toBe("ai");
    expect(interestsRes.body.data.options).toHaveLength(6);

    const intersectionsRes = await request(app).post("/api/ai/intersections").send({
      startingState: "curious-many",
      selectedInterests: ["Design", "Nature", "Technology"],
      uncertaintyHistory: [],
    });
    expect(intersectionsRes.status).toBe(200);
    expect(intersectionsRes.body.source).toBe("ai");
    expect(intersectionsRes.body.data[0].fieldName).toBe("Eco-Architecture");

    const experienceRes = await request(app).post("/api/ai/experience").send({
      startingState: "curious-many",
      selectedInterests: ["Design", "Nature"],
      experienceType: "design-planning",
      topicHint: "Passive Cooling Studio",
    });
    expect(experienceRes.status).toBe(200);
    expect(experienceRes.body.source).toBe("ai");
    expect(experienceRes.body.data.title).toBe("Studio Mock");
    expect(spy).toHaveBeenCalledTimes(3);
  });

  it("POST /api/ai/experience falls back gracefully across invalid experienceType or upstream failure", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(aiService, "generateStructuredJson").mockRejectedValue(
      new AIServiceError("INVALID_RESPONSE", "Malformed JSON", 502, true)
    );

    const expRes = await request(app).post("/api/ai/experience").send({
      startingState: "no-idea",
      selectedInterests: [],
      experienceType: "non-existent-type",
    });
    expect(expRes.status).toBe(200);
    expect(expRes.body.source).toBe("fallback");
    expect(expRes.body.data.type).toBe("design-planning");

    const refRes = await request(app).post("/api/ai/reflection").send({
      startingState: "no-idea",
      selectedInterests: ["Space"],
    });
    expect(refRes.status).toBe(200);
    expect(refRes.body.source).toBe("fallback");
    expect(refRes.body.data.directions.length).toBeGreaterThanOrEqual(3);

    const roadRes = await request(app).post("/api/ai/roadmap").send({
      startingState: "no-idea",
      selectedInterests: ["Space"],
      targetDirection: "Astrophysics & Storytelling",
      selectedPathway: "Science (PCM)",
    });
    expect(roadRes.status).toBe(200);
    expect(roadRes.body.source).toBe("fallback");
    expect(roadRes.body.data.weeklyPlan).toHaveLength(7);
  });

  it("returns 404 for unknown /api/* routes", async () => {
    const res = await request(app).get("/api/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body.error).toBe("Not Found");
  });
});
