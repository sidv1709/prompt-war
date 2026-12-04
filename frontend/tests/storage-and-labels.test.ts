import { beforeEach, describe, expect, it, vi } from "vitest";
import { computeConstellationLayout } from "../src/components/StageConstellation";
import {
  clearSavedJourney,
  createInitialJourneyState,
  loadSavedJourney,
  saveJourney,
} from "../src/services/storage";
import {
  condenseCareerLabel,
  condenseInterestLabel,
} from "../src/utils/interestLabels";

describe("localStorage journey persistence", () => {
  beforeEach(() => {
    window.localStorage.clear();
    clearSavedJourney();
    vi.restoreAllMocks();
  });

  it("saves, deduplicates unchanged writes, and loads valid journey state", () => {
    const setItemSpy = vi.spyOn(Storage.prototype, "setItem");
    const state = createInitialJourneyState();
    state.currentStage = "constellation";
    state.highestStageIndex = 2;
    state.rounds[1].selected = ["Space", "Design"];

    saveJourney(state);
    expect(setItemSpy).toHaveBeenCalledTimes(1);

    // Changing only updatedAt should skip redundant serialization/write
    saveJourney({ ...state, updatedAt: "2099-01-01T00:00:00.000Z" });
    expect(setItemSpy).toHaveBeenCalledTimes(1);

    // Meaningful mutation triggers another write
    saveJourney({
      ...state,
      rounds: {
        ...state.rounds,
        1: { ...state.rounds[1], selected: ["Space", "Design", "Music"] },
      },
    });
    expect(setItemSpy).toHaveBeenCalledTimes(2);

    const loaded = loadSavedJourney();
    expect(loaded).not.toBeNull();
    expect(loaded?.currentStage).toBe("constellation");
    expect(loaded?.rounds[1].selected).toEqual(["Space", "Design", "Music"]);
  });

  it("recovers null safely from corrupt JSON, wrong version, or invalid stage", () => {
    window.localStorage.setItem("polaris_journey_v1", "{bad json");
    expect(loadSavedJourney()).toBeNull();

    window.localStorage.setItem(
      "polaris_journey_v1",
      JSON.stringify({ version: 2, currentStage: "understand" })
    );
    expect(loadSavedJourney()).toBeNull();

    window.localStorage.setItem(
      "polaris_journey_v1",
      JSON.stringify({
        version: 1,
        currentStage: "invalid-stage",
        rounds: { 1: {} },
      })
    );
    expect(loadSavedJourney()).toBeNull();
  });

  it("derives sidebarUnlocked when roadmap exists and resets deduplication cache on clear", () => {
    const state = createInitialJourneyState();
    state.currentStage = "trajectory";
    state.highestStageIndex = 7;
    state.sidebarUnlocked = undefined;
    state.roadmap = {
      directionTitle: "Bio-Design",
      pathwayName: "Science (PCB)",
      timeline: [],
      weeklyPlan: [],
    };
    saveJourney(state);

    const loaded = loadSavedJourney();
    expect(loaded?.sidebarUnlocked).toBe(true);

    clearSavedJourney();
    expect(loadSavedJourney()).toBeNull();

    // Saving the exact same state again after clear should write to storage
    const setItemSpy = vi.spyOn(Storage.prototype, "setItem");
    saveJourney(state);
    expect(setItemSpy).toHaveBeenCalledTimes(1);
  });
});

describe("interestLabels & constellation layout", () => {
  it("condenses long spark and career titles cleanly without ellipsis", () => {
    expect(condenseInterestLabel("Space")).toBe("Space");

    const condensed = condenseInterestLabel(
      "Sketching visual diagrams so complicated science ideas feel clear to everyone"
    );
    expect(condensed.split(" ").length).toBeLessThanOrEqual(5);
    expect(condensed).not.toContain("...");

    const careerShort = condenseCareerLabel(
      "Human-Centered Climate Technology & Civic Systems Design"
    );
    expect(careerShort.length).toBeLessThanOrEqual(34);
    expect(careerShort).not.toContain("...");
  });

  it("computes collision-free star positions inside sky bounds", () => {
    const options = [
      "Space",
      "Technology",
      "Creating art",
      "Understanding people",
      "Biology",
      "Music",
    ];
    const nodes = computeConstellationLayout(options, 900, 520);
    expect(nodes).toHaveLength(6);

    for (const node of nodes) {
      expect(node.x).toBeGreaterThanOrEqual(node.diameter / 2);
      expect(node.x).toBeLessThanOrEqual(900 - node.diameter / 2);
      expect(node.y).toBeGreaterThanOrEqual(node.diameter / 2);
      expect(node.y).toBeLessThanOrEqual(520 - node.diameter / 2);
    }

    // No pair of circles overlaps
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dist = Math.hypot(
          nodes[i].x - nodes[j].x,
          nodes[i].y - nodes[j].y
        );
        expect(dist).toBeGreaterThan((nodes[i].diameter + nodes[j].diameter) / 2);
      }
    }
  });
});
