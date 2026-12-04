export type JourneyStage =
  | "arrival"
  | "understand"
  | "constellation"
  | "intersection"
  | "experience"
  | "reflection"
  | "pathways"
  | "trajectory";

export type StartingStateId =
  | "no-idea"
  | "curious-many"
  | "unsure-idea"
  | "pushed-direction"
  | "not-explored";

export type UncertaintyAction =
  | "not-sure"
  | "nothing-interests"
  | "surprise-me"
  | "explore-different";

export type ExperienceType =
  | "design-planning"
  | "logic-puzzle"
  | "resource-allocation"
  | "pattern-interpretation"
  | "human-decision";

export type AISource = "ai" | "fallback" | "demo";

export interface DiscoveryRound {
  round: 1 | 2 | 3;
  promptLabel: string;
  options: string[];
  selected: string[];
  uncertaintyAction?: UncertaintyAction;
  source?: AISource;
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
    options: Array<{
      id: string;
      label: string;
      isReasonable: boolean;
      feedback: string;
    }>;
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

export interface PathwayOption {
  id: string;
  name: string;
  category: "Academic Stream" | "Vocational & Technical";
  summary: string;
  typicalSubjects: string[];
  relatedCareers: string[];
  generalRequirements: string;
  advantages: string[];
  tradeoffs: string[];
  alternativeRoutes: string[];
}

export interface PolarisJourneyState {
  version: 1;
  currentStage: JourneyStage;
  highestStageIndex: number;
  startingState?: StartingStateId;
  optionalInterest: string;
  constellationRound: 1 | 2 | 3;
  rounds: Record<1 | 2 | 3, DiscoveryRound>;
  intersections: CareerIntersection[];
  intersectionsSource?: AISource;
  selectedIntersectionId?: string;
  currentExperience?: ExperienceScenario;
  experienceSource?: AISource;
  experiencesCompleted: ExperienceFeedback[];
  reflection?: ReflectionPayload;
  reflectionSource?: AISource;
  preferredDirectionTitle?: string;
  selectedPathwayId?: string;
  comparedPathwayIds: [string, string];
  roadmap?: CareerRoadmap;
  roadmapSource?: AISource;
  sidebarUnlocked?: boolean;
  stale?: {
    round2?: boolean;
    round3?: boolean;
    intersections?: boolean;
    reflection?: boolean;
    roadmap?: boolean;
  };
  updatedAt: string;
}

export interface AIResponseEnvelope<T> {
  source: "ai" | "fallback";
  model?: string;
  fallbackReason?: string;
  data: T;
}
