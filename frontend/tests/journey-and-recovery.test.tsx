import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";
import { abortAllAIRequests, clearAICache } from "../src/services/api";
import {
  clearSavedJourney,
  createInitialJourneyState,
  loadSavedJourney,
  saveJourney,
} from "../src/services/storage";

function mockJsonResponse(body: unknown, ok = true, status = 200) {
  return Promise.resolve({
    ok,
    status,
    json: async () => body,
  });
}

function createApiRouterMock(options?: { failRoadmapOnce?: boolean }) {
  let roadmapFailures = options?.failRoadmapOnce ? 1 : 0;

  return vi.fn((url: string, init?: RequestInit) => {
    const body = init?.body ? JSON.parse(String(init.body)) : {};

    if (url.endsWith("/api/ai/interests")) {
      const round = body.roundNumber === 3 ? 3 : 2;
      return mockJsonResponse({
        source: "ai",
        model: "gemini-3.5-flash-lite",
        data:
          round === 2
            ? {
                promptLabel: "Round 2 · Hands-on Sparks",
                options: [
                  "Visualizing orbital mechanics with interactive code",
                  "Sketching diagram zines",
                  "Testing solar batteries",
                  "Interviewing astronomers",
                  "Mapping climate patterns",
                  "Building tactile models",
                ],
              }
            : {
                promptLabel: "Round 3 · Ways of Working",
                options: [
                  "Turning complex science clear",
                  "Prototyping ideas rapidly",
                  "Collaborating with researchers",
                  "Exploring open-ended puzzles",
                  "Making learning visual",
                  "Balancing real constraints",
                ],
              },
      });
    }

    if (url.endsWith("/api/ai/intersections")) {
      return mockJsonResponse({
        source: "ai",
        data: [
          {
            id: "int-space-viz",
            fieldName: "Astrophysics Visualization",
            connectedInterests: ["Space", "Creating art"],
            distinction: "emerging-niche",
            distinctionNote: "Emerging bridge between astronomy and interactive graphics.",
            explanation: "Turn telescope telemetry into visual stories.",
            realWorldActivities: ["Animate planetary flybys", "Design mission dashboards"],
            establishedRoles: ["Science Visualizer", "Planetarium Producer"],
            suggestedExperienceType: "human-decision",
            suggestedExperienceTopic: "Space Exhibit Trade-off",
          },
          {
            id: "int-edtech",
            fieldName: "Interactive Learning Design",
            connectedInterests: ["Technology", "Creating art"],
            distinction: "established-interdisciplinary",
            distinctionNote: "Well-established in digital education studios.",
            explanation: "Design hands-on simulations for curious learners.",
            realWorldActivities: ["Prototype labs", "Test student usability"],
            establishedRoles: ["Learning Experience Designer", "Simulation Engineer"],
            suggestedExperienceType: "design-planning",
            suggestedExperienceTopic: "Space Lab",
          },
        ],
      });
    }

    if (url.endsWith("/api/ai/experience")) {
      return mockJsonResponse({
        source: "ai",
        data: {
          id: "exp-journey-1",
          type: "human-decision",
          title: "Planetarium Show Trade-off",
          subtitle: "Balance clarity and wonder",
          goal: "Choose how to frame complex space data for Class 10 visitors.",
          context: "Time is limited to 12 minutes.",
          humanDecision: {
            dilemma: "How should the exhibit present live exoplanet telemetry?",
            stakeholders: ["Students", "Curators", "Astronomers"],
            options: [
              {
                id: "opt-visual",
                label: "Interactive light-curve slider visitors can scrub",
                tradeoff: "Shows fewer stars deeply instead of many slides",
                insight: "Sparks active questioning over passive watching.",
              },
              {
                id: "opt-lecture",
                label: "Text-heavy wall panels with equations",
                tradeoff: "Thorough definitions but low engagement",
                insight: "Fits reference readers more than first-time visitors.",
              },
            ],
          },
        },
      });
    }

    if (url.endsWith("/api/ai/reflection")) {
      return mockJsonResponse({
        source: "ai",
        data: {
          summary: "You light up when turning abstract space ideas into visual experiences.",
          evolvingThemes: ["Visual synthesis", "Space curiosity", "Human clarity"],
          directions: [
            {
              id: "dir-1",
              title: "Scientific Visualization & Space Media",
              isBroadeningAlternative: false,
              whatProfessionalsDo: "Transform real mission datasets into visual narratives.",
              whyItMayInterestYou: "Connects Space and Creating art directly.",
              evidenceFromJourney: ["Space", "Planetarium Show Trade-off"],
              skillsToExplore: ["3D storytelling", "Data literacy"],
              potentialChallenges: ["Balancing scientific accuracy with simplicity"],
              alternativeRelatedCareers: ["Data Journalist", "Museum Designer"],
              suggestedExperienceType: "design-planning",
            },
            {
              id: "dir-2",
              title: "Simulation Software Engineering",
              isBroadeningAlternative: false,
              whatProfessionalsDo: "Build interactive physics and educational sandboxes.",
              whyItMayInterestYou: "Applies technology to hands-on discovery.",
              evidenceFromJourney: ["Technology"],
              skillsToExplore: ["Creative coding", "Systems modeling"],
              potentialChallenges: ["Debugging edge math cases"],
              alternativeRelatedCareers: ["Graphics Programmer", "Tooling Engineer"],
              suggestedExperienceType: "logic-puzzle",
            },
            {
              id: "dir-3",
              title: "Environmental Cartography",
              isBroadeningAlternative: true,
              whatProfessionalsDo: "Map climate and satellite earth imagery for cities.",
              whyItMayInterestYou: "Broadens space visualization into Earth stewardship.",
              evidenceFromJourney: ["Space"],
              skillsToExplore: ["GIS mapping", "Visual hierarchy"],
              potentialChallenges: ["Field verification"],
              alternativeRelatedCareers: ["Climate Analyst", "Urban Planner"],
              suggestedExperienceType: "pattern-interpretation",
            },
          ],
        },
      });
    }

    if (url.endsWith("/api/ai/roadmap")) {
      if (roadmapFailures > 0) {
        roadmapFailures -= 1;
        return mockJsonResponse(
          { error: "Temporary roadmap service disruption." },
          false,
          502
        );
      }
      const completedTitles: string[] = Array.isArray(body.completedTaskTitles)
        ? body.completedTaskTitles
        : [];
      const isRevision = Boolean(body.revisionNote);
      return mockJsonResponse({
        source: "ai",
        data: {
          directionTitle: body.targetDirection ?? "Scientific Visualization & Space Media",
          pathwayName: body.selectedPathway ?? "Science (PCM — Physics, Chemistry, Mathematics)",
          changeSummary: isRevision
            ? `Refined around your note: ${body.revisionNote}`
            : undefined,
          timeline: [
            {
              phase: "Class 10",
              timeframe: "Now",
              title: "Visual Notebook",
              description: "Sketch one space phenomenon weekly.",
              highlights: ["Keep pressure low"],
            },
            {
              phase: "Class 11–12",
              timeframe: "Next 2 years",
              title: "PCM + Design Habits",
              description: "Pair quantitative physics with sketching.",
              highlights: ["Explore small coding graphics"],
            },
            {
              phase: "After 12th",
              timeframe: "Year 3+",
              title: "Interdisciplinary Media & CS",
              description: "Evaluate communication design or computing degrees.",
              highlights: ["Compare actual syllabi"],
            },
          ],
          weeklyPlan: [
            {
              id: "d1",
              dayLabel: "Day 1",
              title: "Collect 3 cosmic visuals",
              action: "Save 3 observatory graphics you admire.",
              explanation: "Builds your visual taste.",
              completed: completedTitles.includes("Collect 3 cosmic visuals"),
            },
            {
              id: "d2",
              dayLabel: "Day 2",
              title: "Redraw one orbit diagram",
              action: "Explain it in 3 labels.",
              explanation: "Practices clarity.",
              completed: completedTitles.includes("Redraw one orbit diagram"),
            },
            {
              id: "d3",
              dayLabel: "Day 3",
              title: "Watch a visualizer breakdown",
              action: "Note one tool they mention.",
              explanation: "Demystifies workflow.",
              completed: completedTitles.includes("Watch a visualizer breakdown"),
            },
            {
              id: "d4",
              dayLabel: "Day 4",
              title: "Draft a 4-frame story",
              action: "Storyboard how a telescope works.",
              explanation: "Connects narrative and science.",
              completed: completedTitles.includes("Draft a 4-frame story"),
            },
            {
              id: "d5",
              dayLabel: "Day 5",
              title: "Try a tiny color study",
              action: "Compare dark vs light labels.",
              explanation: "Sharpens readability.",
              completed: completedTitles.includes("Try a tiny color study"),
            },
          ],
        },
      });
    }

    return mockJsonResponse({ error: "Not mocked" }, false, 404);
  });
}

describe("Polaris end-to-end journey, sidebar unlock, persistence, reset & error recovery", () => {
  beforeEach(() => {
    window.localStorage.clear();
    clearSavedJourney();
    clearAICache();
    abortAllAIRequests();
    vi.restoreAllMocks();
  });

  it("walks full student journey, enforces sidebar visibility only after trajectory creation, persists progress, recovers errors, and resets cleanly", async () => {
    const user = userEvent.setup();
    const fetchMock = createApiRouterMock({ failRoadmapOnce: true });
    vi.stubGlobal("fetch", fetchMock);

    const { unmount } = render(<App />);

    // Arrival screen — no sidebar or top stepper
    expect(screen.getByRole("heading", { name: "POLARIS" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Journey navigation")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Begin Exploring" }));

    // Step 1: Understand — sidebar still hidden
    const continueBtn = await screen.findByRole("button", { name: "Continue" });
    expect(screen.queryByLabelText("Journey navigation")).toBeNull();
    expect(continueBtn).toBeDisabled();
    await user.click(
      screen.getByRole("button", { name: /Curious about many different things/i })
    );
    await user.type(
      screen.getByLabelText(/Anything specific already on your mind/i),
      "telescopes"
    );
    expect(continueBtn).toBeEnabled();
    await user.click(continueBtn);

    // Step 2: Constellation Round 1 — select stars + custom spark
    await screen.findByRole("button", { name: "Space" });
    expect(screen.queryByLabelText("Journey navigation")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Space" }));
    await user.click(screen.getByRole("button", { name: "Creating art" }));
    await user.type(screen.getByLabelText("Add your own curiosity spark"), "Astro sketching");
    await user.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByText("3 connected")).toBeInTheDocument();

    // Round 1 -> Round 2 (AI call)
    await user.click(screen.getByRole("button", { name: "Next Constellation" }));
    await screen.findByText(/Round 2 · Hands-on Sparks/i);

    // Verify hover tooltip on condensed Round 2 node appears & clears on mouse leave
    const condensedStar = screen.getByRole("button", {
      name: "Visualizing orbital mechanics with interactive code",
    });
    await user.hover(condensedStar);
    expect(condensedStar).toHaveAttribute("aria-describedby");
    await user.unhover(condensedStar);
    expect(condensedStar).not.toHaveAttribute("aria-describedby");

    await user.click(condensedStar);
    // Round 2 -> Round 3
    await user.click(screen.getByRole("button", { name: "Next Constellation" }));
    await screen.findByText(/Round 3 · Ways of Working/i);
    await user.click(
      screen.getByRole("button", { name: "Turning complex science clear" })
    );

    // Round 3 -> Intersections
    await user.click(screen.getByRole("button", { name: "Reveal Intersections" }));
    await screen.findByRole("heading", { name: "Astrophysics Visualization" });
    expect(screen.queryByLabelText("Journey navigation")).toBeNull();

    // Explore in Detail accordion toggles aria-expanded
    const exploreIntBtn = screen.getByRole("button", { name: "Explore in Detail" });
    expect(exploreIntBtn).toHaveAttribute("aria-expanded", "false");
    await user.click(exploreIntBtn);
    expect(screen.getByRole("button", { name: "Hide Details" })).toHaveAttribute(
      "aria-expanded",
      "true"
    );

    // Experience This -> launches specific career simulation
    await user.click(screen.getByRole("button", { name: "Experience This" }));
    await screen.findByRole("heading", { name: "Planetarium Show Trade-off" });

    await user.click(
      await screen.findByRole("button", { name: /Interactive light-curve slider/i })
    );
    await user.click(screen.getByRole("button", { name: "Confirm Approach" }));
    await user.click(screen.getByRole("button", { name: "See Your Reflection" }));

    // Reflection stage — includes broadening horizon
    await screen.findByText(
      /You light up when turning abstract space ideas into visual experiences/i
    );
    expect(screen.getByText("Broadening horizon")).toBeInTheDocument();
    expect(screen.queryByLabelText("Journey navigation")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Compare Indian Pathways" }));

    // Pathways stage — sidebar STILL hidden until Build My Trajectory succeeds
    await screen.findByRole("tab", { name: "Compare Two Routes" });
    expect(screen.queryByLabelText("Journey navigation")).toBeNull();
    await user.click(screen.getByRole("tab", { name: "Compare Two Routes" }));
    await user.click(screen.getByRole("button", { name: "Swap Route A and Route B" }));
    expect(screen.getByLabelText("Route A")).toHaveValue("humanities");

    // First attempt to Build My Trajectory triggers simulated 502 error; Retry recovers & unlocks sidebar
    await user.click(screen.getByRole("button", { name: "Build My Trajectory" }));
    const alertBanner = await screen.findByRole("alert");
    expect(alertBanner).toHaveTextContent("Temporary roadmap service disruption.");
    expect(screen.queryByLabelText("Journey navigation")).toBeNull();

    await user.click(within(alertBanner).getByRole("button", { name: "Retry" }));
    await screen.findByRole("heading", { name: "7-Day Curiosity Sprint" });

    // Persistent left sidebar is now unlocked & visible!
    const sidebar = screen.getByLabelText("Journey navigation");
    expect(sidebar).toBeInTheDocument();
    expect(
      within(sidebar).getByRole("button", { name: /Trajectory/i })
    ).toHaveAttribute("aria-current", "step");
    expect(within(sidebar).getByRole("button", { name: /Edit Constellation/i })).toBeInTheDocument();

    // Toggle first task in 7-day sprint -> 1/5 completed
    expect(screen.getByText("0/5 completed")).toBeInTheDocument();
    await user.click(screen.getByText("Collect 3 cosmic visuals"));
    expect(screen.getByText("1/5 completed")).toBeInTheDocument();

    // Revise Trajectory preserves checked task & renders changeSummary
    await user.type(
      screen.getByLabelText("Roadmap adjustment note"),
      "Focus on sketching"
    );
    await user.click(screen.getByRole("button", { name: "Update Trajectory" }));
    await screen.findByText(/Refined around your note: Focus on sketching/i);
    expect(screen.getByText("1/5 completed")).toBeInTheDocument();

    // Verify localStorage persistence across full unmount & remount
    await waitFor(() => {
      expect(window.localStorage.getItem("polaris_journey_v1")).toContain(
        "Refined around your note"
      );
    });
    unmount();

    render(<App />);
    await user.click(screen.getByRole("button", { name: "Continue Journey" }));
    expect(
      await screen.findByRole("heading", { name: "7-Day Curiosity Sprint" })
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Journey navigation")).toBeInTheDocument();

    // Navigate between completed stages via sidebar -> Reflection, then back to Pathways showing stale warning after Round 1 edit
    await user.click(
      within(screen.getByLabelText("Journey navigation")).getByRole("button", {
        name: /Reflection/i,
      })
    );
    await screen.findByText(/The pattern emerging around you/i);
    expect(
      within(screen.getByLabelText("Journey navigation")).getByRole("button", {
        name: /Reflection/i,
      })
    ).toHaveAttribute("aria-current", "step");

    // Edit Constellation from sidebar -> toggling Round 1 marks Reflection stale
    await user.click(
      within(screen.getByLabelText("Journey navigation")).getByRole("button", {
        name: /Edit Constellation/i,
      })
    );
    await screen.findByText(/Round 3 · Ways of Working/i);
    await user.click(screen.getByRole("button", { name: /○ Round 1/i }));
    await user.click(screen.getByRole("button", { name: "Technology" }));

    // Cancellation on Reset Journey keeps progress and closes via Cancel or Escape
    await user.click(
      within(screen.getByLabelText("Journey navigation")).getByRole("button", {
        name: /Reset Journey/i,
      })
    );
    const cancelDialog = screen.getByRole("dialog");
    expect(cancelDialog).toHaveAttribute("aria-modal", "true");
    await user.click(within(cancelDialog).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByLabelText("Journey navigation")).toBeInTheDocument();

    // Escape closes reset confirmation dialog without clearing progress
    await user.click(
      within(screen.getByLabelText("Journey navigation")).getByRole("button", {
        name: /Reset Journey/i,
      })
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByLabelText("Journey navigation")).toBeInTheDocument();

    // Confirmed Reset Journey restores Arrival and clears storage + sidebar
    await user.click(
      within(screen.getByLabelText("Journey navigation")).getByRole("button", {
        name: /Reset Journey/i,
      })
    );
    const confirmDialog = screen.getByRole("dialog");
    await user.click(within(confirmDialog).getByRole("button", { name: "Reset Journey" }));

    expect(
      await screen.findByRole("button", { name: "Begin Exploring" })
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Journey navigation")).toBeNull();
    expect(window.localStorage.getItem("polaris_journey_v1")).toBeNull();
  }, 15000);

  it("isolates Demo Mode so localStorage saved progress is never overwritten and Exit Sample restores saved state", async () => {
    const user = userEvent.setup();
    const saved = createInitialJourneyState();
    saved.currentStage = "understand";
    saved.highestStageIndex = 1;
    saved.startingState = "curious-many";
    saved.optionalInterest = "robotics and origami";
    saveJourney(saved);

    render(<App />);

    // Saved progress exists, so Arrival shows Continue Journey & Start Fresh
    expect(screen.getByRole("button", { name: "Continue Journey" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Explore a Sample Journey" }));

    // Demo mode dynamically loads Reflection and exposes Exit Sample + Trajectory navigation
    await screen.findByText("The pattern emerging around you");
    await user.click(screen.getByRole("button", { name: "Trajectory" }));
    await screen.findByRole("heading", { name: "7-Day Curiosity Sprint" });

    // Interact inside Demo mode (toggle a task)
    const demoTask = screen.getAllByRole("checkbox")[0];
    await user.click(demoTask);

    // Saved student localStorage must remain untouched!
    const storedAfterDemoInteract = loadSavedJourney();
    expect(storedAfterDemoInteract?.optionalInterest).toBe("robotics and origami");
    expect(storedAfterDemoInteract?.currentStage).toBe("understand");

    // Exiting Demo mode restores student's saved journey cleanly
    await user.click(screen.getByRole("button", { name: "Exit Sample" }));
    const mindInput = await screen.findByLabelText(/Anything specific already on your mind/i);
    expect(mindInput).toHaveValue("robotics and origami");
  });

  it("prevents stale AI responses from overwriting newer student constellation selections", async () => {
    const user = userEvent.setup();
    let resolveStaleRound2!: (res: unknown) => void;
    const fetchMock = vi.fn((_url: string, _init?: RequestInit) => {
      return new Promise((resolve) => {
        resolveStaleRound2 = resolve;
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);
    await user.click(screen.getByRole("button", { name: "Begin Exploring" }));
    await user.click(await screen.findByRole("button", { name: /No idea yet/i }));
    await user.click(screen.getByRole("button", { name: "Continue" }));

    await screen.findByRole("button", { name: "Space" });
    // Trigger an AI call via uncertainty action (which loads Round 2)
    await user.click(screen.getByRole("button", { name: "Surprise me." }));
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Before the Round 2 response resolves, navigate Back to Understand
    // (unmounting/leaving or toggling an interest invalidates the in-flight slot)
    await user.click(screen.getByRole("button", { name: "Back" }));
    await screen.findByLabelText(/Anything specific already on your mind/i);

    // Now resolve the obsolete Round 2 promise AFTER the user moved back/edited
    resolveStaleRound2({
      ok: true,
      status: 200,
      json: async () => ({
        source: "ai",
        data: {
          promptLabel: "STALE ROUND 2 SHOULD NOT OVERWRITE",
          options: ["A", "B", "C", "D", "E", "F"],
        },
      }),
    });

    // Wait a tick and verify Round 2 was NOT forced over Understand or stale state
    await waitFor(() => {
      expect(screen.queryByText("STALE ROUND 2 SHOULD NOT OVERWRITE")).toBeNull();
    });
  });
});
