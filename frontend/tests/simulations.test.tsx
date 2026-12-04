import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { StageExperience } from "../src/components/StageExperience";
import type { ExperienceScenario } from "../src/types/polaris";

const DESIGN_SCENARIO: ExperienceScenario = {
  id: "exp-design",
  type: "design-planning",
  title: "Solar Campus Microgrid",
  subtitle: "Design under real limits",
  goal: "Fit within 60 pts and max 2 modules.",
  context: "Pick modules wisely for reliability.",
  designChallenge: {
    budgetPoints: 60,
    maxSlots: 2,
    features: [
      { id: "m1", name: "Solar Roof", cost: 35, impactTag: "Clean Power", description: "Generates power" },
      { id: "m2", name: "Battery Pack", cost: 25, impactTag: "Resilience", description: "Stores backup" },
      { id: "m3", name: "Heavy Turbine", cost: 40, impactTag: "Capacity", description: "Too big with Solar" },
    ],
  },
};

const LOGIC_SCENARIO: ExperienceScenario = {
  id: "exp-logic",
  type: "logic-puzzle",
  title: "Satellite Telemetry Pipeline",
  subtitle: "Order the data flow",
  goal: "Arrange steps from sensor to alert.",
  context: "Raw readings need cleaning first.",
  logicPuzzle: {
    scenarioRule: "Sense before Filter, Filter before Alert.",
    steps: [
      { id: "s2", label: "Filter Noise", hint: "Clean signal" },
      { id: "s1", label: "Read Sensor", hint: "Capture raw signal" },
      { id: "s3", label: "Trigger Alert", hint: "Notify ground station" },
    ],
    correctOrderIds: ["s1", "s2", "s3"],
  },
};

const RESOURCE_SCENARIO: ExperienceScenario = {
  id: "exp-resource",
  type: "resource-allocation",
  title: "District Library Budget",
  subtitle: "Balance trade-offs",
  goal: "Allocate exactly 100 units.",
  context: "Keep essentials funded.",
  resourceAllocation: {
    totalBudget: 100,
    unitLabel: "pts",
    categories: [
      { id: "c1", name: "Books", description: "Print collection", recommendedMin: 30, impactArea: "Access" },
      { id: "c2", name: "Workshops", description: "Student labs", recommendedMin: 20, impactArea: "Hands-on" },
    ],
  },
};

const PATTERN_SCENARIO: ExperienceScenario = {
  id: "exp-pattern",
  type: "pattern-interpretation",
  title: "Evening Energy Surge",
  subtitle: "Read telemetry",
  goal: "Spot what drives the peak.",
  context: "Inspect points before deciding.",
  patternInterpretation: {
    datasetTitle: "Hourly Grid Load",
    xAxisLabel: "Hour",
    yAxisLabel: "kW",
    points: [
      { label: "16:00", value: 42 },
      { label: "18:00", value: 78, note: "Sunset drop in solar" },
      { label: "20:00", value: 84 },
      { label: "22:00", value: 51 },
      { label: "24:00", value: 30 },
    ],
    question: "Why does demand spike at 18:00?",
    options: [
      {
        id: "o1",
        label: "Solar fades right as evening home lights turn on",
        isReasonable: true,
        feedback: "Exact match with the sunset telemetry.",
      },
      {
        id: "o2",
        label: "Schools open at midnight",
        isReasonable: false,
        feedback: "Load falls steadily after 20:00.",
      },
    ],
  },
};

const HUMAN_SCENARIO: ExperienceScenario = {
  id: "exp-human",
  type: "human-decision",
  title: "Clinic Queue Redesign",
  subtitle: "Navigate human needs",
  goal: "Choose a fair triage improvement.",
  context: "Serve both urgent and elderly patients.",
  humanDecision: {
    dilemma: "How should the front desk handle walk-in delays?",
    stakeholders: ["Patients", "Nurses", "Desk Staff"],
    options: [
      {
        id: "h1",
        label: "Dedicated priority lane with SMS wait updates",
        tradeoff: "Needs extra setup by staff",
        insight: "Reduces waiting-room anxiety visibly.",
      },
      {
        id: "h2",
        label: "Strictly first-come-first-served with no triage",
        tradeoff: "Simple but risks urgent cases waiting",
        insight: "Minimizes setup at the cost of fairness.",
      },
    ],
  },
};

describe("StageExperience — all five simulation types", () => {
  it("completes design-planning simulation respecting budget & slots, and saves feedback", async () => {
    const user = userEvent.setup();
    const onSubmitFeedback = vi.fn();

    render(
      <StageExperience
        scenario={DESIGN_SCENARIO}
        source="ai"
        loading={false}
        errorMessage={null}
        completedCount={0}
        onSwitchType={vi.fn()}
        onSubmitFeedback={onSubmitFeedback}
        onBack={vi.fn()}
        onContinueToReflection={vi.fn()}
      />
    );

    const lockBtn = await screen.findByRole("button", { name: "Lock In Blueprint" });
    expect(lockBtn).toBeDisabled();

    // Toggle scenario note accordion & check aria-expanded
    const noteToggle = screen.getByRole("button", { name: "Scenario note" });
    expect(noteToggle).toHaveAttribute("aria-expanded", "false");
    await user.click(noteToggle);
    expect(noteToggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Pick modules wisely for reliability.")).toBeVisible();

    await user.click(screen.getByRole("button", { name: /Solar Roof/i }));
    // Adding Solar Roof (35) makes Heavy Turbine (40) exceed 60 pts -> disabled
    expect(screen.getByRole("button", { name: /Heavy Turbine/i })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: /Battery Pack/i }));
    expect(screen.getByText(/Clean Power · Resilience/i)).toBeInTheDocument();
    expect(lockBtn).toBeEnabled();

    // Removing Solar Roof (35) leaves Battery Pack (25), so Heavy Turbine (40) still exceeds 60 (25+40=65)
    await user.click(screen.getByRole("button", { name: "Remove Solar Roof from blueprint" }));
    expect(screen.getByRole("button", { name: /Heavy Turbine/i })).toBeDisabled();
    // Removing Battery Pack restores full 60 pt budget, enabling Heavy Turbine (40)
    await user.click(screen.getByRole("button", { name: "Remove Battery Pack from blueprint" }));
    expect(screen.getByRole("button", { name: /Heavy Turbine/i })).toBeEnabled();

    await user.click(screen.getByRole("button", { name: /Solar Roof/i }));
    await user.click(screen.getByRole("button", { name: /Battery Pack/i }));
    await user.click(lockBtn);

    expect(screen.getByText(/Simulation Complete/i)).toBeInTheDocument();
    await user.type(screen.getByLabelText(/What stood out to you/i), "Budget energy ring");
    await user.click(screen.getByRole("button", { name: "Save Reaction" }));

    expect(onSubmitFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        experienceId: "exp-design",
        type: "design-planning",
        completed: true,
        skipped: false,
        interestedAspect: "Budget energy ring",
      })
    );
  });

  it("handles logic-puzzle swapping, directional reorder controls, signal flow checking, and saving sequence", async () => {
    const user = userEvent.setup();
    const onSubmitFeedback = vi.fn();

    render(
      <StageExperience
        scenario={LOGIC_SCENARIO}
        source="ai"
        loading={false}
        errorMessage={null}
        completedCount={0}
        onSwitchType={vi.fn()}
        onSubmitFeedback={onSubmitFeedback}
        onBack={vi.fn()}
        onContinueToReflection={vi.fn()}
      />
    );

    const testBtn = await screen.findByRole("button", { name: "Test Signal Flow" });
    await user.click(testBtn);
    expect(screen.getByRole("status")).toHaveTextContent("1 of 3 stages align");

    // Tap Filter Noise, then Read Sensor to swap into [s1, s2, s3]
    await user.click(screen.getByRole("button", { name: /Filter Noise/i, pressed: false }));
    await user.click(screen.getByRole("button", { name: /Read Sensor/i, pressed: false }));
    await user.click(testBtn);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Signal flows cleanly from start to finish."
    );

    // Move Read Sensor later then back earlier with dedicated reorder buttons
    await user.click(screen.getByRole("button", { name: "Move Read Sensor later" }));
    await user.click(testBtn);
    expect(screen.getByRole("status")).toHaveTextContent("1 of 3 stages align");
    await user.click(screen.getByRole("button", { name: "Move Read Sensor earlier" }));
    await user.click(testBtn);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Signal flows cleanly from start to finish."
    );

    await user.click(screen.getByRole("button", { name: "Save Sequence" }));
    await user.click(screen.getByRole("button", { name: "Save Reaction" }));
    expect(onSubmitFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        experienceId: "exp-logic",
        outcomeSummary: expect.stringContaining("Aligned the full Satellite Telemetry Pipeline"),
      })
    );
  });

  it("handles resource-allocation balance validation, auto-balance, and completion", async () => {
    const user = userEvent.setup();
    const onSubmitFeedback = vi.fn();

    render(
      <StageExperience
        scenario={RESOURCE_SCENARIO}
        source="ai"
        loading={false}
        errorMessage={null}
        completedCount={0}
        onSwitchType={vi.fn()}
        onSubmitFeedback={onSubmitFeedback}
        onBack={vi.fn()}
        onContinueToReflection={vi.fn()}
      />
    );

    const booksSlider = await screen.findByLabelText(/Books/i);
    fireEvent.change(booksSlider, { target: { value: "20" } });
    expect(screen.getByText(/30 pts unassigned/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lock In Allocation" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Auto-balance remaining" }));
    expect(screen.getByText("Orbit balanced")).toBeInTheDocument();

    const lockBtn = screen.getByRole("button", { name: "Lock In Allocation" });
    expect(lockBtn).toBeEnabled();
    await user.click(lockBtn);
    await user.click(screen.getByRole("button", { name: "Save Reaction" }));

    expect(onSubmitFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        experienceId: "exp-resource",
        type: "resource-allocation",
        completed: true,
      })
    );
  });

  it("handles pattern-interpretation inspection, hypothesis feedback, and recording observation", async () => {
    const user = userEvent.setup();
    const onSubmitFeedback = vi.fn();

    render(
      <StageExperience
        scenario={PATTERN_SCENARIO}
        source="ai"
        loading={false}
        errorMessage={null}
        completedCount={0}
        onSwitchType={vi.fn()}
        onSubmitFeedback={onSubmitFeedback}
        onBack={vi.fn()}
        onContinueToReflection={vi.fn()}
      />
    );

    const recordBtn = await screen.findByRole("button", { name: "Record Observation" });
    expect(recordBtn).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "18:00: 78" }));
    expect(screen.getByText(/Sunset drop in solar/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Schools open at midnight/i }));
    expect(screen.getByText(/Look closer at the curve:/i)).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: /Solar fades right as evening home lights turn on/i,
      })
    );
    expect(screen.getByText(/Fits the signal:/i)).toBeInTheDocument();

    await user.click(recordBtn);
    await user.click(screen.getByRole("button", { name: "Save Reaction" }));
    expect(onSubmitFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        experienceId: "exp-pattern",
        type: "pattern-interpretation",
        completed: true,
      })
    );
  });

  it("handles human-decision trade-off reveal, confirmation, and Skip Simulation flow", async () => {
    const user = userEvent.setup();
    const onSubmitFeedback = vi.fn();

    const { rerender } = render(
      <StageExperience
        scenario={HUMAN_SCENARIO}
        source="ai"
        loading={false}
        errorMessage={null}
        completedCount={0}
        onSwitchType={vi.fn()}
        onSubmitFeedback={onSubmitFeedback}
        onBack={vi.fn()}
        onContinueToReflection={vi.fn()}
      />
    );

    const confirmBtn = await screen.findByRole("button", { name: "Confirm Approach" });
    expect(confirmBtn).toBeDisabled();

    await user.click(
      screen.getByRole("button", { name: /Dedicated priority lane with SMS wait updates/i })
    );
    expect(screen.getByRole("status")).toHaveTextContent("Needs extra setup by staff");

    await user.click(confirmBtn);
    await user.click(screen.getByRole("button", { name: "Save Reaction" }));
    expect(onSubmitFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        experienceId: "exp-human",
        type: "human-decision",
        completed: true,
      })
    );

    // Verify Skip Simulation records skipped=true
    rerender(
      <StageExperience
        scenario={{ ...HUMAN_SCENARIO, id: "exp-human-2" }}
        source="ai"
        loading={false}
        errorMessage={null}
        completedCount={1}
        onSwitchType={vi.fn()}
        onSubmitFeedback={onSubmitFeedback}
        onBack={vi.fn()}
        onContinueToReflection={vi.fn()}
      />
    );

    await user.click(await screen.findByRole("button", { name: "Skip Simulation" }));
    await user.click(screen.getByRole("button", { name: "Save Reaction" }));
    expect(onSubmitFeedback).toHaveBeenLastCalledWith(
      expect.objectContaining({
        experienceId: "exp-human-2",
        completed: false,
        skipped: true,
        enjoyed: "skipped",
      })
    );
  });

  it("supports switching experience modes and recovering via Retry on error", async () => {
    const user = userEvent.setup();
    const onSwitchType = vi.fn();

    render(
      <StageExperience
        scenario={DESIGN_SCENARIO}
        source="fallback"
        fallbackReason="Live AI personalization is busy right now."
        loading={false}
        errorMessage="Unable to load this simulation right now."
        completedCount={1}
        onSwitchType={onSwitchType}
        onSubmitFeedback={vi.fn()}
        onBack={vi.fn()}
        onContinueToReflection={vi.fn()}
      />
    );

    expect(screen.getByText("Live AI personalization is busy right now.")).toBeInTheDocument();
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Unable to load this simulation right now.");

    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(onSwitchType).toHaveBeenCalledWith("design-planning");

    await user.click(screen.getByRole("button", { name: "Pattern Scope" }));
    expect(onSwitchType).toHaveBeenCalledWith("pattern-interpretation");
  });
});
