export const STARTING_STATE_IDS = [
  "no-idea",
  "curious-many",
  "unsure-idea",
  "pushed-direction",
  "not-explored",
] as const;

export type StartingStateId = (typeof STARTING_STATE_IDS)[number];

export const UNCERTAINTY_ACTIONS = [
  "not-sure",
  "nothing-interests",
  "surprise-me",
  "explore-different",
] as const;

export type UncertaintyAction = (typeof UNCERTAINTY_ACTIONS)[number];

export const EXPERIENCE_TYPES = [
  "design-planning",
  "logic-puzzle",
  "resource-allocation",
  "pattern-interpretation",
  "human-decision",
] as const;

export type ExperienceType = (typeof EXPERIENCE_TYPES)[number];

export type AISource = "ai" | "fallback";

export interface DiscoveryRound {
  round: 1 | 2 | 3;
  promptLabel: string;
  options: string[];
  selected: string[];
  uncertaintyAction?: UncertaintyAction;
}

export interface CareerIntersection {
  id: string;
  fieldName: string;
  connectedInterests: string[];
  distinction: "emerging-niche" | "established-interdisciplinary";
  distinctionNote: string;
  explanation: string;
  realWorldActivities: string[];
  establishedRoles: string[];
  suggestedExperienceType: ExperienceType;
  suggestedExperienceTopic: string;
}

export interface ExperienceScenario {
  id: string;
  type: ExperienceType;
  title: string;
  subtitle: string;
  goal: string;
  context: string;
  // Type-specific structured payloads:
  designChallenge?: {
    budgetPoints: number;
    maxSlots: number;
    features: Array<{
      id: string;
      name: string;
      cost: number;
      impactTag: string;
      description: string;
    }>;
  };
  logicPuzzle?: {
    scenarioRule: string;
    steps: Array<{ id: string; label: string; hint: string }>;
    correctOrderIds: string[];
  };
  resourceAllocation?: {
    totalBudget: number;
    unitLabel: string;
    categories: Array<{
      id: string;
      name: string;
      description: string;
      recommendedMin: number;
      impactArea: string;
    }>;
  };
  patternInterpretation?: {
    datasetTitle: string;
    xAxisLabel: string;
    yAxisLabel: string;
    points: Array<{ label: string; value: number; note?: string }>;
    question: string;
    options: Array<{ id: string; label: string; isReasonable: boolean; feedback: string }>;
  };
  humanDecision?: {
    dilemma: string;
    stakeholders: string[];
    options: Array<{
      id: string;
      label: string;
      tradeoff: string;
      insight: string;
    }>;
  };
}

export interface ExperienceFeedback {
  experienceId: string;
  type: ExperienceType;
  title: string;
  completed: boolean;
  skipped: boolean;
  demonstratedSkills: string[];
  enjoyed: "yes" | "no" | "not-sure" | "skipped";
  learnMore: "yes" | "no" | "not-sure" | "skipped";
  challengingInGoodWay: "yes" | "no" | "not-sure" | "skipped";
  interestedAspect?: string;
  outcomeSummary: string;
}

export interface CareerDirection {
  id: string;
  title: string;
  isBroadeningAlternative: boolean;
  whatProfessionalsDo: string;
  whyItMayInterestYou: string;
  evidenceFromJourney: string[];
  skillsToExplore: string[];
  potentialChallenges: string[];
  alternativeRelatedCareers: string[];
  suggestedExperienceType: ExperienceType;
}

export interface ReflectionPayload {
  summary: string;
  evolvingThemes: string[];
  directions: CareerDirection[];
}

export interface RoadmapStageItem {
  phase: string;
  timeframe: string;
  title: string;
  description: string;
  highlights: string[];
}

export interface WeeklyActionTask {
  id: string;
  dayLabel: string;
  title: string;
  action: string;
  explanation: string;
  completed: boolean;
}

export interface CareerRoadmap {
  directionTitle: string;
  pathwayName: string;
  timeline: RoadmapStageItem[];
  weeklyPlan: WeeklyActionTask[];
  changeSummary?: string;
}

export interface StudentContextPayload {
  startingState: StartingStateId;
  optionalInterest?: string;
  selectedInterests: string[];
  uncertaintyHistory: UncertaintyAction[];
  roundNumber?: 2 | 3;
  exploredIntersections?: string[];
  experienceFeedback?: Array<{
    title: string;
    type: ExperienceType;
    enjoyed: string;
    learnMore: string;
    challengingInGoodWay: string;
    interestedAspect?: string;
    demonstratedSkills: string[];
  }>;
  targetDirection?: string;
  selectedPathway?: string;
  completedTaskTitles?: string[];
  revisionNote?: string;
}

export interface AIResponseEnvelope<T> {
  source: AISource;
  model?: string;
  fallbackReason?: string;
  data: T;
}
