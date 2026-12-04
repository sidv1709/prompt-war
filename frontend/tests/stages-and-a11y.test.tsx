import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { StageArrival } from "../src/components/StageArrival";
import { StageConstellation } from "../src/components/StageConstellation";
import { StageIntersection } from "../src/components/StageIntersection";
import { StagePathways } from "../src/components/StagePathways";
import { StageReflection } from "../src/components/StageReflection";
import { StageTrajectory } from "../src/components/StageTrajectory";
import { StageUnderstand } from "../src/components/StageUnderstand";
import { StarfieldShell } from "../src/components/StarfieldShell";
import { PATHWAY_NAMES } from "../src/data/pathwayNames";
import { INDIAN_PATHWAYS } from "../src/data/pathways";
import { createInitialJourneyState } from "../src/services/storage";
import type {
  CareerIntersection,
  CareerRoadmap,
  ReflectionPayload,
} from "../src/types/polaris";

const SAMPLE_INTERSECTIONS: CareerIntersection[] = [
  {
    id: "int-1",
    fieldName: "Astronomical Data Visualization",
    connectedInterests: ["Space", "Creating art"],
    distinction: "emerging-niche",
    distinctionNote: "Specializes inside planetariums and observatories.",
    explanation: "Turns telescope logs into visual exploration tools.",
    realWorldActivities: ["Animate orbit paths", "Build sky atlases"],
    establishedRoles: ["Science Visualizer", "Planetarium Producer"],
    suggestedExperienceType: "pattern-interpretation",
    suggestedExperienceTopic: "Starlight Dip Observation",
  },
  {
    id: "int-2",
    fieldName: "Human-Centered Climate Systems",
    connectedInterests: ["Nature", "Technology"],
    distinction: "established-interdisciplinary",
    distinctionNote: "Established in civic energy and sustainability labs.",
    explanation: "Designs practical tools for community resilience.",
    realWorldActivities: ["Map heat islands", "Co-design neighborhood alerts"],
    establishedRoles: ["Civic Technologist", "Sustainability Analyst"],
    suggestedExperienceType: "resource-allocation",
    suggestedExperienceTopic: "Urban Lake Conservation",
  },
];

const SAMPLE_REFLECTION: ReflectionPayload = {
  summary: "You connect scientific curiosity with human storytelling.",
  evolvingThemes: ["Visual inquiry", "Human clarity"],
  directions: [
    {
      id: "d1",
      title: "Science Visualization",
      isBroadeningAlternative: false,
      whatProfessionalsDo: "Build visual explainers from scientific data.",
      whyItMayInterestYou: "Connects space and design.",
      evidenceFromJourney: ["Space", "Creating art"],
      skillsToExplore: ["SVG sketching", "Data literacy"],
      potentialChallenges: ["Balancing precision and simplicity"],
      alternativeRelatedCareers: ["Data Journalist", "Museum Designer"],
      suggestedExperienceType: "design-planning",
    },
    {
      id: "d2",
      title: "Civic Systems Design",
      isBroadeningAlternative: true,
      whatProfessionalsDo: "Design urban resilience tools.",
      whyItMayInterestYou: "Broadens curiosity into community impact.",
      evidenceFromJourney: ["Nature"],
      skillsToExplore: ["Research", "Prototyping"],
      potentialChallenges: ["Coordinating many stakeholders"],
      alternativeRelatedCareers: ["Urban Planner", "UX Researcher"],
      suggestedExperienceType: "human-decision",
    },
  ],
};

const SAMPLE_ROADMAP: CareerRoadmap = {
  directionTitle: "Science Visualization",
  pathwayName: PATHWAY_NAMES["science-pcm"],
  timeline: [
    {
      phase: "Class 10",
      timeframe: "Now",
      title: "Visual Notebook",
      description: "Sketch one concept per week.",
      highlights: ["Stay pressure-free"],
    },
    {
      phase: "Class 11–12",
      timeframe: "2 years",
      title: "PCM + Design Elective",
      description: "Build analytical and visual habits together.",
      highlights: ["Try 2 small projects"],
    },
  ],
  weeklyPlan: [
    {
      id: "t1",
      dayLabel: "Day 1",
      title: "Inspect an astronomy visual",
      action: "Note why the labels work.",
      explanation: "Trains design observation.",
      completed: false,
    },
    {
      id: "t2",
      dayLabel: "Day 2",
      title: "Draw a 3-panel explainer",
      action: "Explain one concept visually.",
      explanation: "Practices visual clarity.",
      completed: false,
    },
  ],
};

describe("Individual stages, interactions, pathways consistency, and accessibility", () => {
  it("StageArrival handles saved-progress actions and StageUnderstand handles all starting states", async () => {
    const user = userEvent.setup();
    const onStartNew = vi.fn();
    const onContinueSaved = vi.fn();
    const onEnterDemo = vi.fn();

    render(
      <StageArrival
        hasSavedProgress={true}
        playFullIntro={false}
        onStartNew={onStartNew}
        onContinueSaved={onContinueSaved}
        onEnterDemo={onEnterDemo}
      />
    );

    await user.click(screen.getByRole("button", { name: "Continue Journey" }));
    await user.click(screen.getByRole("button", { name: "Start Fresh" }));
    await user.click(screen.getByRole("button", { name: "Explore a Sample Journey" }));
    expect(onContinueSaved).toHaveBeenCalledTimes(1);
    expect(onStartNew).toHaveBeenCalledTimes(1);
    expect(onEnterDemo).toHaveBeenCalledTimes(1);

    const onSelectStartingState = vi.fn();
    const onBack = vi.fn();
    const onContinue = vi.fn();
    render(
      <StageUnderstand
        startingState="unsure-idea"
        optionalInterest="robotics"
        onSelectStartingState={onSelectStartingState}
        onChangeOptionalInterest={vi.fn()}
        onBack={onBack}
        onContinue={onContinue}
      />
    );

    const clearBtn = screen.getByRole("button", {
      name: /Have a rough idea, feeling unsure/i,
    });
    expect(clearBtn).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: /No idea yet/i }));
    expect(onSelectStartingState).toHaveBeenCalledWith("no-idea");
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(onBack).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it("StageConstellation supports all 4 uncertainty options, info tooltips, Escape dismissal, and Retry", async () => {
    const user = userEvent.setup();
    const initial = createInitialJourneyState();
    initial.rounds[2] = {
      round: 2,
      promptLabel: "Round 2 Sparks",
      options: [
        "Sketching visual diagrams so complicated science ideas feel clear to everyone",
        "Space",
      ],
      selected: [],
    };
    const onUncertaintyAction = vi.fn();
    const onRetryRound = vi.fn();
    const onAddCustomInterest = vi.fn();

    render(
      <StageConstellation
        currentRound={2}
        rounds={initial.rounds}
        loadingRound={false}
        errorMessage="Temporary network blip"
        fallbackReason="Curated suggestions shown."
        onToggleInterest={vi.fn()}
        onAddCustomInterest={onAddCustomInterest}
        onUncertaintyAction={onUncertaintyAction}
        onSwitchRound={vi.fn()}
        onNextStep={vi.fn()}
        onBack={vi.fn()}
        onRetryRound={onRetryRound}
      />
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Temporary network blip");
    await user.click(screen.getByRole("button", { name: "Try Again" }));
    expect(onRetryRound).toHaveBeenCalledTimes(1);

    // Info trigger button opens full-spark tooltip with aria-expanded and closes on Escape
    const infoBtn = screen.getByRole("button", {
      name: /View full spark description: Sketching visual diagrams/i,
    });
    expect(infoBtn).toHaveAttribute("aria-expanded", "false");
    await user.click(infoBtn);
    expect(infoBtn).toHaveAttribute("aria-expanded", "true");
    await user.keyboard("{Escape}");
    expect(infoBtn).toHaveAttribute("aria-expanded", "false");

    // Whitespace custom input keeps Add disabled
    await user.type(screen.getByLabelText("Add your own curiosity spark"), "   ");
    expect(screen.getByRole("button", { name: "Add" })).toBeDisabled();

    // All 4 uncertainty buttons dispatch their exact actions
    await user.click(screen.getByRole("button", { name: "I'm not sure." }));
    await user.click(screen.getByRole("button", { name: "Nothing here interests me." }));
    await user.click(screen.getByRole("button", { name: "Surprise me." }));
    await user.click(screen.getByRole("button", { name: "Explore something different." }));
    expect(onUncertaintyAction.mock.calls.map((c) => c[1])).toEqual([
      "not-sure",
      "nothing-interests",
      "surprise-me",
      "explore-different",
    ]);
  });

  it("StageIntersection switches destinations via tabs & constellation nodes, launches Experience This, and handles Retry", async () => {
    const user = userEvent.setup();
    const onSelectIntersection = vi.fn();
    const onLaunchExperience = vi.fn();
    const onRegenerate = vi.fn();
    const onSkipToReflection = vi.fn();

    render(
      <StageIntersection
        intersections={SAMPLE_INTERSECTIONS}
        source="ai"
        selectedIntersectionId="int-1"
        loading={false}
        errorMessage="Intersection warning"
        onSelectIntersection={onSelectIntersection}
        onLaunchExperience={onLaunchExperience}
        onRegenerate={onRegenerate}
        onBack={vi.fn()}
        onSkipToReflection={onSkipToReflection}
      />
    );

    const tabs = screen.getAllByRole("tab");
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    await user.click(tabs[1]);
    expect(onSelectIntersection).toHaveBeenCalledWith("int-2");

    await user.click(
      screen.getByRole("button", { name: "Inspect Human-Centered Climate Systems" })
    );
    expect(onSelectIntersection).toHaveBeenCalledWith("int-2");

    await user.click(screen.getByRole("button", { name: "Experience This" }));
    expect(onLaunchExperience).toHaveBeenCalledWith(SAMPLE_INTERSECTIONS[0]);

    await user.click(screen.getByRole("button", { name: "Refresh Connections" }));
    await user.click(screen.getByRole("button", { name: "Continue to Reflection" }));
    expect(onRegenerate).toHaveBeenCalledTimes(1);
    expect(onSkipToReflection).toHaveBeenCalledTimes(1);
  });

  it("StageReflection supports direction selection, detail accordions, related simulations, and constellation SVG", async () => {
    const user = userEvent.setup();
    const onSelectDirection = vi.fn();
    const onTryExperience = vi.fn();
    const onRegenerate = vi.fn();

    render(
      <StageReflection
        reflection={SAMPLE_REFLECTION}
        source="ai"
        preferredDirectionTitle="Science Visualization"
        studentInterests={["Space", "Creating art"]}
        optionalInterest="telescopes"
        exploredIntersections={["Astronomical Data Visualization"]}
        experiencesCompleted={[]}
        loading={false}
        errorMessage="Reflection retryable warning"
        onSelectDirection={onSelectDirection}
        onTryExperience={onTryExperience}
        onRegenerate={onRegenerate}
        onBack={vi.fn()}
        onContinueToPathways={vi.fn()}
      />
    );

    expect(
      screen.getByRole("img", {
        name: /personal constellation connecting your sparks/i,
      })
    ).toBeInTheDocument();

    const expandBtns = screen.getAllByRole("button", { name: "Explore Details" });
    expect(expandBtns[0]).toHaveAttribute("aria-expanded", "false");
    await user.click(expandBtns[0]);
    expect(screen.getByRole("button", { name: "Hide Details" })).toHaveAttribute(
      "aria-expanded",
      "true"
    );

    await user.click(screen.getByRole("button", { name: "Choose This Direction" }));
    expect(onSelectDirection).toHaveBeenCalledWith("Civic Systems Design");

    const simBtns = screen.getAllByRole("button", { name: "Try Related Simulation" });
    await user.click(simBtns[1]);
    expect(onTryExperience).toHaveBeenCalledWith("human-decision", "Civic Systems Design");

    await user.click(within(screen.getByRole("alert")).getByRole("button", { name: "Retry" }));
    expect(onRegenerate).toHaveBeenCalledTimes(1);
  });

  it("StagePathways keeps PATHWAY_NAMES synced with INDIAN_PATHWAYS, toggles all disclosures, and supports comparison", async () => {
    const user = userEvent.setup();
    for (const pw of INDIAN_PATHWAYS) {
      expect(PATHWAY_NAMES[pw.id as keyof typeof PATHWAY_NAMES]).toBe(pw.name);
    }

    const onSelectPathway = vi.fn();
    const onChangeCompared = vi.fn();

    render(
      <StagePathways
        preferredDirectionTitle="Science Visualization"
        selectedPathwayId="science-pcm"
        comparedPathwayIds={["science-pcm", "humanities"]}
        onSelectPathway={onSelectPathway}
        onChangeCompared={onChangeCompared}
        onBack={vi.fn()}
        onBuildRoadmap={vi.fn()}
      />
    );

    // Switch through all 5 Indian pathways
    await user.click(screen.getByRole("button", { name: /Science \(PCB\)/i }));
    await user.click(screen.getByRole("button", { name: /Commerce/i }));
    await user.click(screen.getByRole("button", { name: /Humanities/i }));
    await user.click(screen.getByRole("button", { name: /Vocational & Diploma/i }));
    expect(onSelectPathway).toHaveBeenCalledWith("vocational-diploma");

    // Toggle all 3 progressive disclosures & assert aria-expanded
    const subjBtn = screen.getByRole("button", { name: /Subjects & Where This Leads/i });
    const tradeBtn = screen.getByRole("button", { name: /Advantages & Honest Trade-offs/i });
    const reqBtn = screen.getByRole("button", {
      name: /Educational Requirements & Alternative Routes/i,
    });
    expect(subjBtn).toHaveAttribute("aria-expanded", "true");
    expect(tradeBtn).toHaveAttribute("aria-expanded", "false");
    expect(reqBtn).toHaveAttribute("aria-expanded", "false");

    await user.click(subjBtn);
    await user.click(tradeBtn);
    await user.click(reqBtn);
    expect(subjBtn).toHaveAttribute("aria-expanded", "false");
    expect(tradeBtn).toHaveAttribute("aria-expanded", "true");
    expect(reqBtn).toHaveAttribute("aria-expanded", "true");

    // Compare with Another jumps into Compare Two Routes view
    await user.click(screen.getByRole("button", { name: /Compare with Another/i }));
    expect(screen.getByRole("tab", { name: "Compare Two Routes" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    await user.selectOptions(screen.getByLabelText("Route B"), "commerce");
    expect(onChangeCompared).toHaveBeenCalledWith(["science-pcm", "commerce"]);

    await user.click(screen.getByRole("button", { name: "Select for Trajectory" }));
    expect(onSelectPathway).toHaveBeenCalledWith("humanities");
  });

  it("StageTrajectory toggles Orbital Horizon accordions, task notes, empty revision, and StarfieldShell mobile menu + collapse", async () => {
    const user = userEvent.setup();
    const onToggleTask = vi.fn();
    const onReviseRoadmap = vi.fn();
    const onNavigate = vi.fn();

    render(
      <StarfieldShell
        currentStage="trajectory"
        sidebarUnlocked={true}
        unlockedStages={{
          understand: true,
          constellation: true,
          intersection: true,
          experience: true,
          reflection: true,
          pathways: true,
          trajectory: true,
        }}
        completedStages={{ understand: true, trajectory: true }}
        staleStages={{}}
        canExploreAnotherDirection={true}
        isDemoMode={false}
        onNavigate={onNavigate}
        onEditConstellation={vi.fn()}
        onExploreAnotherDirection={vi.fn()}
        onExitDemo={vi.fn()}
        onResetJourney={vi.fn()}
      >
        <StageTrajectory
          roadmap={SAMPLE_ROADMAP}
          source="ai"
          loading={false}
          errorMessage="Roadmap warning"
          onToggleTask={onToggleTask}
          onReviseRoadmap={onReviseRoadmap}
          onExploreAnotherDirection={vi.fn()}
          onBack={vi.fn()}
        />
      </StarfieldShell>
    );

    // Sidebar collapse button updates aria-expanded
    const collapseBtn = screen.getByRole("button", { name: /Collapse Sidebar/i });
    expect(collapseBtn).toHaveAttribute("aria-expanded", "true");
    await user.click(collapseBtn);
    expect(screen.getByRole("button", { name: /Collapse Sidebar/i })).toHaveAttribute(
      "aria-expanded",
      "false"
    );

    // Mobile navigation trigger opens and closes on Escape
    const mobileBtn = screen.getByRole("button", { name: "Open navigation menu" });
    expect(mobileBtn).toHaveAttribute("aria-expanded", "false");
    await user.click(mobileBtn);
    expect(mobileBtn).toHaveAttribute("aria-expanded", "true");
    await user.keyboard("{Escape}");
    expect(mobileBtn).toHaveAttribute("aria-expanded", "false");

    // Milestone Details accordion
    const detailsBtns = screen.getAllByRole("button", { name: "Details" });
    expect(detailsBtns[0]).toHaveAttribute("aria-expanded", "false");
    await user.click(detailsBtns[0]);
    expect(screen.getByRole("button", { name: "Hide" })).toHaveAttribute(
      "aria-expanded",
      "true"
    );

    // Task note toggle ("Hide note" on Day 1 immediate next step -> "Why this helps")
    const hideNoteBtn = screen.getByRole("button", { name: "Hide note" });
    expect(hideNoteBtn).toHaveAttribute("aria-expanded", "true");
    await user.click(hideNoteBtn);
    expect(hideNoteBtn).toHaveAttribute("aria-expanded", "false");

    // Clicking Retry on alert banner triggers empty revision
    await user.click(within(screen.getByRole("alert")).getByRole("button", { name: "Retry" }));
    expect(onReviseRoadmap).toHaveBeenCalledWith("");
  });
});
