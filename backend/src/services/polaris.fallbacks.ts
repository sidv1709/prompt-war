import type {
  CareerIntersection,
  CareerRoadmap,
  ExperienceScenario,
  ExperienceType,
  ReflectionPayload,
  StudentContextPayload,
} from "../types/polaris.types";

export function getFallbackInterests(round: 2 | 3): {
  promptLabel: string;
  options: string[];
} {
  if (round === 2) {
    return {
      promptLabel:
        "Here are specific activities and topics to spark curiosity (curated exploration set):",
      options: [
        "Visualizing space & satellite data",
        "Designing everyday apps & interfaces",
        "Analyzing human behavior & habits",
        "Building simple robots or circuits",
        "Protecting local ecosystems",
        "Writing interactive stories",
        "Turning data into music or visuals",
        "Running a small student project",
        "Solving logic & pattern puzzles",
        "Helping classmates learn new skills",
      ],
    };
  }

  return {
    promptLabel:
      "What kind of work or impact feels motivating right now? (curated exploration set):",
    options: [
      "Making complex ideas easy to understand",
      "Inventing practical tools people use daily",
      "Investigating unsolved questions",
      "Collaborating closely with creative teams",
      "Improving health, community, or environment",
      "Organizing people and resources effectively",
      "Expressing ideas through sound or visuals",
      "Testing hypotheses through experiments",
    ],
  };
}

export function getFallbackIntersections(
  ctx: StudentContextPayload
): CareerIntersection[] {
  const interests =
    ctx.selectedInterests.length > 0
      ? ctx.selectedInterests
      : ["Curiosity", "Technology", "Creativity"];

  return [
    {
      id: "int-ux-psychology",
      fieldName: "Human-Centered Product & Experience Design",
      connectedInterests: interests.slice(0, 2),
      distinction: "established-interdisciplinary",
      distinctionNote:
        "Established interdisciplinary field combining psychology, visual design, and technology.",
      explanation:
        "Explores how people think, feel, and interact with digital tools, turning observations about human behavior into intuitive products.",
      realWorldActivities: [
        "Sketching app flows and testing them with real users",
        "Interviewing people to understand what confuses or delights them",
        "Designing accessible layouts for diverse learners",
      ],
      establishedRoles: [
        "UX Researcher",
        "Product Designer",
        "Interaction Designer",
      ],
      suggestedExperienceType: "design-planning",
      suggestedExperienceTopic: "Community Learning Space & Digital Kiosk",
    },
    {
      id: "int-bioinformatics",
      fieldName: "Computational Biology & Health Data",
      connectedInterests:
        interests.length >= 3
          ? [interests[0], interests[2]]
          : ["Science", "Technology"],
      distinction: "established-interdisciplinary",
      distinctionNote:
        "Well-established scientific and computing discipline used in genomics and healthcare.",
      explanation:
        "Applies programming, statistics, and pattern recognition to biological puzzles such as understanding ecosystems, genetics, or public health.",
      realWorldActivities: [
        "Spotting patterns in biological or environmental datasets",
        "Using code to model how populations or cells behave",
        "Collaborating with biologists to test research hypotheses",
      ],
      establishedRoles: [
        "Bioinformatics Analyst",
        "Health Data Scientist",
        "Computational Biologist",
      ],
      suggestedExperienceType: "pattern-interpretation",
      suggestedExperienceTopic: "Simulated Exoplanet & Ecological Signal Analysis",
    },
    {
      id: "int-sonification",
      fieldName: "Scientific Storytelling & Data Sonification",
      connectedInterests: interests.slice(0, 3),
      distinction: "emerging-niche",
      distinctionNote:
        "Emerging niche specialization often practiced inside science communication, media labs, or research outreach rather than as a standalone job title.",
      explanation:
        "Translates complex scientific measurements—like space telescope readings or climate trends—into sound, interactive visuals, or stories anyone can feel.",
      realWorldActivities: [
        "Mapping real sensor readings to musical tones or animations",
        "Building interactive explainers for museums or digital media",
        "Collaborating with scientists to communicate discoveries clearly",
      ],
      establishedRoles: [
        "Science Communicator",
        "Creative Technologist",
        "Data Visualization Designer",
      ],
      suggestedExperienceType: "resource-allocation",
      suggestedExperienceTopic: "Interactive Science Exhibition Budget",
    },
  ];
}

export function getFallbackExperience(
  type: ExperienceType,
  topic?: string
): ExperienceScenario {
  switch (type) {
    case "design-planning":
      return {
        id: "exp-design-library",
        type: "design-planning",
        title: topic || "Design a Neighborhood Discovery Library",
        subtitle: "Design & Planning Challenge",
        goal: "Select up to 4 features within 100 planning points so the space works for quiet readers, curious builders, and group learners.",
        context:
          "A local community center has a compact room for Class 8–12 students. Every choice uses space and budget points.",
        designChallenge: {
          budgetPoints: 100,
          maxSlots: 4,
          features: [
            {
              id: "quiet-pods",
              name: "Acoustic Reading Pods",
              cost: 25,
              impactTag: "Deep Focus",
              description: "Quiet corners for uninterrupted reading and reflection.",
            },
            {
              id: "maker-bench",
              name: "Hands-On Maker Bench",
              cost: 30,
              impactTag: "Building",
              description: "Basic tools, electronics kits, and craft supplies.",
            },
            {
              id: "collab-table",
              name: "Flexible Group Table",
              cost: 20,
              impactTag: "Collaboration",
              description: "Movable seating for peer discussions and mini-workshops.",
            },
            {
              id: "digital-archive",
              name: "Offline Discovery Terminal",
              cost: 25,
              impactTag: "Exploration",
              description: "Curated encyclopedia, career videos, and coding sandboxes.",
            },
            {
              id: "exhibit-wall",
              name: "Student Showcase Wall",
              cost: 15,
              impactTag: "Storytelling",
              description: "Pinboard for student art, science posters, and zines.",
            },
          ],
        },
      };

    case "logic-puzzle":
      return {
        id: "exp-logic-sequence",
        type: "logic-puzzle",
        title: topic || "Orbital Relay Signal Pipeline",
        subtitle: "Logical Problem-Solving Puzzle",
        goal: "Arrange the 4 processing stages in the exact logical order so raw satellite telemetry becomes a clean alert.",
        context:
          "Software engineers and space analysts break messy problems into reliable step-by-step pipelines.",
        logicPuzzle: {
          scenarioRule:
            "Raw radio signals must be cleaned before decoding, decoded before checking for anomalies, and verified before alerting the ground team.",
          steps: [
            {
              id: "step-alert",
              label: "Dispatch verified ground alert",
              hint: "Only happens after an anomaly is confirmed.",
            },
            {
              id: "step-filter",
              label: "Filter background static noise",
              hint: "Raw signals always need noise removal first.",
            },
            {
              id: "step-anomaly",
              label: "Scan decoded packets for anomalies",
              hint: "Requires readable structured packets.",
            },
            {
              id: "step-decode",
              label: "Decode binary stream into packets",
              hint: "Runs on cleaned signal data.",
            },
          ],
          correctOrderIds: [
            "step-filter",
            "step-decode",
            "step-anomaly",
            "step-alert",
          ],
        },
      };

    case "resource-allocation":
      return {
        id: "exp-resource-conservation",
        type: "resource-allocation",
        title: topic || "Urban Lake Conservation Budget",
        subtitle: "Resource Allocation Challenge",
        goal: "Distribute 100 Lakhs across 4 conservation priorities while keeping each essential area above its minimum threshold.",
        context:
          "Environmental planners and civic leaders constantly balance immediate cleanup with long-term community participation.",
        resourceAllocation: {
          totalBudget: 100,
          unitLabel: "Lakhs",
          categories: [
            {
              id: "water-filtration",
              name: "Natural Wetland Filtration",
              description: "Reed beds that naturally clean incoming stormwater.",
              recommendedMin: 25,
              impactArea: "Water Quality",
            },
            {
              id: "sensor-monitoring",
              name: "Water Quality Sensors",
              description: "Low-cost sensors tracking oxygen and pH levels.",
              recommendedMin: 15,
              impactArea: "Data & Early Warning",
            },
            {
              id: "community-stewards",
              name: "School & Citizen Stewards",
              description: "Local youth clubs leading cleanups and awareness.",
              recommendedMin: 20,
              impactArea: "Long-Term Care",
            },
            {
              id: "waste-interception",
              name: "Drainage Waste Traps",
              description: "Physical barriers stopping plastics before they enter the lake.",
              recommendedMin: 20,
              impactArea: "Pollution Prevention",
            },
          ],
        },
      };

    case "pattern-interpretation":
      return {
        id: "exp-pattern-exoplanet",
        type: "pattern-interpretation",
        title: topic || "Starlight Dip Observation Log",
        subtitle: "Scientific Pattern Interpretation",
        goal: "Inspect the simulated starlight brightness readings and identify what the recurring pattern suggests.",
        context:
          "Astronomers often discover distant planets not by seeing them directly, but by noticing tiny, regular dips in a star's brightness.",
        patternInterpretation: {
          datasetTitle: "Relative Star Brightness (%) Across 8 Nights",
          xAxisLabel: "Night",
          yAxisLabel: "Brightness %",
          points: [
            { label: "N1", value: 100, note: "Baseline" },
            { label: "N2", value: 99.8 },
            { label: "N3", value: 96.2, note: "Noticeable dip" },
            { label: "N4", value: 100 },
            { label: "N5", value: 99.9 },
            { label: "N6", value: 96.1, note: "Similar dip" },
            { label: "N7", value: 100 },
            { label: "N8", value: 99.8 },
          ],
          question:
            "Based on the repeated ~4% brightness dip every 3 nights, what is the strongest scientific hypothesis to investigate next?",
          options: [
            {
              id: "transit",
              label:
                "An orbiting object may be passing in front of the star on a 3-night cycle.",
              isReasonable: true,
              feedback:
                "Strong observation! Regular, repeated dips of similar depth are a classic transit signal worth verifying with further observations.",
            },
            {
              id: "sensor-dead",
              label: "The telescope sensor is permanently broken.",
              isReasonable: false,
              feedback:
                "A broken sensor would usually produce erratic or flat readings rather than returning cleanly to 100% between regular dips.",
            },
            {
              id: "random-clouds",
              label: "Random passing clouds caused identical dips exactly 3 nights apart.",
              isReasonable: false,
              feedback:
                "Weather interference is usually irregular. Exact periodicity is a strong clue of an astronomical cycle.",
            },
          ],
        },
      };

    case "human-decision":
      return {
        id: "exp-human-decision",
        type: "human-decision",
        title: topic || "Designing an Accessible School App",
        subtitle: "Human-Centered Decision Scenario",
        goal: "Weigh competing needs from students, parents, and teachers to choose the most thoughtful design approach.",
        context:
          "Real-world product leaders, counselors, and social innovators rarely face single right answers—they navigate human trade-offs.",
        humanDecision: {
          dilemma:
            "Your team is building a peer study-help app for Class 10 students. Half the students share phones with family members and have limited mobile data, while others want rich video explanations.",
          stakeholders: [
            "Students on shared/low-data phones",
            "Students who learn best visually",
            "Teachers moderating peer answers",
          ],
          options: [
            {
              id: "tiered-light",
              label:
                "Build a fast text-first core with optional compressed diagrams and downloadable audio summaries.",
              tradeoff:
                "Takes extra engineering care to maintain two media modes, and lacks full-HD video.",
              insight:
                "Prioritizes inclusion so no student is locked out by bandwidth while still supporting visual and auditory learners.",
            },
            {
              id: "video-only",
              label:
                "Focus entirely on short high-definition videos to maximize visual engagement.",
              tradeoff:
                "Students on limited data or shared devices may rarely be able to use it.",
              insight:
                "Optimizes for one group's preference at the cost of excluding constrained learners.",
            },
            {
              id: "offline-print",
              label:
                "Skip the app and print weekly paper booklets instead.",
              tradeoff:
                "Zero digital barriers, but loses instant peer Q&A and interactive feedback.",
              insight:
                "Solves access completely, though sacrifices real-time collaboration.",
            },
          ],
        },
      };
  }
}

export function getFallbackReflection(
  ctx: StudentContextPayload
): ReflectionPayload {
  const interests =
    ctx.selectedInterests.length > 0
      ? ctx.selectedInterests.slice(0, 4)
      : ["Problem solving", "Curiosity", "Understanding systems"];

  return {
    summary:
      "You are exploring with an open mind rather than forcing a premature label—that is a healthy way to start Class 10. Your choices point toward combining curiosity about how systems work with real-world human or creative impact.",
    evolvingThemes: interests,
    directions: [
      {
        id: "dir-ux-product",
        title: "Human-Centered Technology & Product Design",
        isBroadeningAlternative: false,
        whatProfessionalsDo:
          "Research how people interact with apps or services, prototype clear interfaces, and collaborate with engineers to solve everyday problems.",
        whyItMayInterestYou:
          "Blends curiosity about people with practical problem-solving and visual structure.",
        evidenceFromJourney: [
          `Explored themes including ${interests.slice(0, 2).join(" and ")}`,
          "Engaged with structured decision-making and user needs",
        ],
        skillsToExplore: [
          "Visual wireframing",
          "User interviewing",
          "Basic HTML/CSS or logic",
        ],
        potentialChallenges: [
          "Requires balancing user empathy with technical and business constraints",
          "Feedback cycles can feel ambiguous at first",
        ],
        alternativeRelatedCareers: [
          "UX Researcher",
          "Product Manager",
          "Design Technologist",
        ],
        suggestedExperienceType: "design-planning",
      },
      {
        id: "dir-data-science",
        title: "Applied Data & Environmental/Scientific Analysis",
        isBroadeningAlternative: false,
        whatProfessionalsDo:
          "Collect, clean, and interpret real-world data to uncover patterns in climate, healthcare, space, or consumer behavior.",
        whyItMayInterestYou:
          "Turns curiosity and pattern-spotting into concrete evidence that guides decisions.",
        evidenceFromJourney: [
          "Showed interest in exploring how things work beneath the surface",
        ],
        skillsToExplore: [
          "Spreadsheet modeling",
          "Python basics",
          "Statistical thinking",
        ],
        potentialChallenges: [
          "Involves patience with messy data and debugging",
          "Requires comfort with quantitative reasoning over time",
        ],
        alternativeRelatedCareers: [
          "Bioinformatics Analyst",
          "Climate Data Specialist",
          "Operations Analyst",
        ],
        suggestedExperienceType: "pattern-interpretation",
      },
      {
        id: "dir-science-comm",
        title: "Science Communication & Interactive Media",
        isBroadeningAlternative: true,
        whatProfessionalsDo:
          "Translate complex scientific, technical, or social ideas into museum exhibits, interactive articles, documentaries, or educational tools.",
        whyItMayInterestYou:
          "Broadens your horizon by showing how analytical curiosity and storytelling work together without locking you into a single narrow track.",
        evidenceFromJourney: [
          "Openness to interdisciplinary connections rather than one rigid box",
        ],
        skillsToExplore: [
          "Clear writing & visual storytelling",
          "Basic data visualization",
          "Research synthesis",
        ],
        potentialChallenges: [
          "Often involves building a portfolio across multiple mediums",
          "Career paths are less standardized than traditional degrees",
        ],
        alternativeRelatedCareers: [
          "Museum Exhibit Designer",
          "Educational Technologist",
          "Technical Writer",
        ],
        suggestedExperienceType: "human-decision",
      },
    ],
  };
}

export function getFallbackRoadmap(
  directionTitle: string,
  pathwayName: string,
  completedTaskTitles: string[] = []
): CareerRoadmap {
  return {
    directionTitle,
    pathwayName,
    changeSummary:
      completedTaskTitles.length > 0
        ? `Preserved your ${completedTaskTitles.length} completed exploration task(s) and aligned upcoming steps with ${directionTitle} (${pathwayName}).`
        : undefined,
    timeline: [
      {
        phase: "Now (Class 10)",
        timeframe: "Next 3–6 months",
        title: "Low-Pressure Curiosity & Foundations",
        description:
          "Explore without locking yourself in—build habits of observing, asking questions, and making small things.",
        highlights: [
          "Try 1–2 beginner mini-projects connected to your curiosity",
          "Compare Class 11–12 subject combinations with teachers/parents",
        ],
      },
      {
        phase: "Class 11–12 / Alternative Route",
        timeframe: "2 years",
        title: `Educational Pathway: ${pathwayName}`,
        description:
          "Keep doors open while building core literacy in your chosen subjects or vocational track.",
        highlights: [
          "Verify exact subject availability with your school or state board",
          "Join a school club, science/design fair, or peer project",
        ],
      },
      {
        phase: "Post-12th Foundations",
        timeframe: "3–4 years",
        title: "Degrees, Diplomas & Portfolio Building",
        description:
          "Pursue undergraduate degrees, design/technical diplomas, or interdisciplinary programs aligned with your evolving interests.",
        highlights: [
          "Confirm official eligibility criteria directly with universities/boards",
          "Build real projects and internships alongside coursework",
        ],
      },
      {
        phase: "Longer-Term Horizon",
        timeframe: "Beyond graduation",
        title: `Growing Toward ${directionTitle}`,
        description:
          "Combine domain knowledge with communication and collaboration to shape a fulfilling career.",
        highlights: [
          "Specialize gradually based on what you genuinely enjoy doing",
          "Stay adaptable—many modern roles evolve every few years",
        ],
      },
    ],
    weeklyPlan: [
      {
        id: "day-1",
        dayLabel: "Day 1",
        title: "Explore a real-world example",
        action: `Watch or read one 15-minute behind-the-scenes breakdown of someone working in ${directionTitle}.`,
        explanation:
          "Seeing actual daily work replaces stereotypes with reality.",
        completed: completedTaskTitles.includes("Explore a real-world example"),
      },
      {
        id: "day-2",
        dayLabel: "Day 2",
        title: "Keep a curiosity log",
        action:
          "Write down 3 everyday problems or questions you noticed today that made you wonder 'why?'.",
        explanation:
          "Great careers start from noticing things others walk past.",
        completed: completedTaskTitles.includes("Keep a curiosity log"),
      },
      {
        id: "day-3",
        dayLabel: "Day 3",
        title: "Try a 20-minute micro-skill",
        action:
          "Sketch a simple wireframe, analyze a small table of numbers, or outline a 3-slide explainer.",
        explanation:
          "Small hands-on experiments teach you what feels energizing.",
        completed: completedTaskTitles.includes("Try a 20-minute micro-skill"),
      },
      {
        id: "day-4",
        dayLabel: "Day 4",
        title: "Compare subject options",
        action: `Check which Class 11–12 subjects your school offers under ${pathwayName}.`,
        explanation:
          "Grounds big ideas in practical local choices without pressure.",
        completed: completedTaskTitles.includes("Compare subject options"),
      },
      {
        id: "day-5",
        dayLabel: "Day 5",
        title: "Ask one thoughtful question",
        action:
          "Talk to a teacher, older student, or family friend about what they actually do in their field.",
        explanation:
          "Real conversations reveal trade-offs textbooks never mention.",
        completed: completedTaskTitles.includes("Ask one thoughtful question"),
      },
      {
        id: "day-6",
        dayLabel: "Day 6",
        title: "Build a tiny 30-minute artifact",
        action:
          "Create a one-page summary, diagram, or mini-prototype around one topic you liked this week.",
        explanation:
          "Finishing something small builds quiet confidence.",
        completed: completedTaskTitles.includes("Build a tiny 30-minute artifact"),
      },
      {
        id: "day-7",
        dayLabel: "Day 7",
        title: "Reflect & adjust",
        action:
          "Review what felt fun vs. draining this week and note one thing to explore next.",
        explanation:
          "Your direction is a living compass, not a one-time exam.",
        completed: completedTaskTitles.includes("Reflect & adjust"),
      },
    ],
  };
}
