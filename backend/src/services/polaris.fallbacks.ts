import type {
  CareerDirection,
  CareerIntersection,
  CareerRoadmap,
  ExperienceScenario,
  ExperienceType,
  ReflectionPayload,
  StudentContextPayload,
} from "../types/polaris.types";

function normalizeTokens(ctx?: StudentContextPayload): string[] {
  if (!ctx) return [];
  const raw = [
    ...ctx.selectedInterests,
    ctx.optionalInterest ?? "",
    ...(ctx.exploredIntersections ?? []),
    ctx.targetDirection ?? "",
  ]
    .join(" ")
    .toLowerCase();
  return raw.split(/[^a-z0-9]+/).filter(Boolean);
}

function hasAny(tokens: string[], fullText: string, keywords: string[]): boolean {
  return keywords.some(
    (kw) => tokens.includes(kw) || fullText.includes(kw)
  );
}

function pickMatchedInterests(
  selected: string[],
  keywords: string[],
  minFallbackCount = 2
): string[] {
  const matched = selected.filter((item) => {
    const lower = item.toLowerCase();
    return keywords.some((kw) => lower.includes(kw));
  });
  if (matched.length >= 2) {
    return matched.slice(0, 4);
  }
  if (matched.length === 1) {
    const extras = selected.filter((s) => !matched.includes(s));
    return [...matched, ...extras].slice(0, Math.min(3, selected.length));
  }
  return selected.slice(0, minFallbackCount);
}

export function getFallbackInterests(
  round: 2 | 3,
  ctx?: StudentContextPayload
): {
  promptLabel: string;
  options: string[];
} {
  const tokens = normalizeTokens(ctx);
  const fullText = [
    ...(ctx?.selectedInterests ?? []),
    ctx?.optionalInterest ?? "",
  ]
    .join(" ")
    .toLowerCase();

  if (round === 2) {
    const customPool: string[] = [];

    if (hasAny(tokens, fullText, ["space", "astronomy", "physics", "planet"])) {
      customPool.push(
        "Simulating planetary orbits & light curves",
        "Exploring satellite telemetry & Earth observation"
      );
    }
    if (hasAny(tokens, fullText, ["tech", "code", "program", "robot", "math"])) {
      customPool.push(
        "Writing small programs to test scientific ideas",
        "Building interactive web tools or simple circuits"
      );
    }
    if (hasAny(tokens, fullText, ["art", "design", "music", "story", "visual"])) {
      customPool.push(
        "Turning raw data into visuals or soundscapes",
        "Designing intuitive everyday apps & stories"
      );
    }
    if (hasAny(tokens, fullText, ["people", "help", "social", "psych"])) {
      customPool.push(
        "Understanding why people adopt new habits",
        "Designing accessible community solutions"
      );
    }
    if (hasAny(tokens, fullText, ["bio", "nature", "eco", "health", "wild"])) {
      customPool.push(
        "Mapping local ecosystems with sensor data",
        "Investigating patterns in genetics or public health"
      );
    }

    const basePool = [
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
    ];

    const merged = Array.from(new Set([...customPool, ...basePool])).slice(0, 10);

    return {
      promptLabel:
        "Tap specific activities or sparks that make you curious to try:",
      options: merged,
    };
  }

  return {
    promptLabel: "What kind of work or impact feels motivating right now?",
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

interface IntersectionCandidate {
  keywords: string[];
  build: (connected: string[]) => CareerIntersection;
}

const INTERSECTION_CATALOG: IntersectionCandidate[] = [
  {
    keywords: ["space", "astro", "orbit", "satellite", "planet", "physics", "star"],
    build: (connected) => ({
      id: "int-astro-data",
      fieldName: "Astronomical Data Science & Satellite Telemetry",
      connectedInterests: connected,
      distinction: "established-interdisciplinary",
      distinctionNote:
        "Established interdisciplinary domain across space agencies (like ISRO), observatories, and remote-sensing analytics.",
      explanation:
        "Combines physics, computing, and pattern analysis to decode telescope signals, satellite imagery, and orbital mechanics.",
      realWorldActivities: [
        "Detecting exoplanets or cosmic events from telescope brightness logs",
        "Processing satellite imagery for weather, oceans, and urban planning",
        "Writing simulation code to model orbital trajectories",
      ],
      establishedRoles: [
        "Space Systems Analyst",
        "Remote Sensing Specialist",
        "Scientific Computing Engineer",
      ],
      suggestedExperienceType: "pattern-interpretation",
      suggestedExperienceTopic: "Starlight Dip Observation Log",
    }),
  },
  {
    keywords: ["program", "code", "tech", "logic", "math", "algorithm", "robot", "physics", "build"],
    build: (connected) => ({
      id: "int-scientific-computing",
      fieldName: "Scientific Computing & Simulation Engineering",
      connectedInterests: connected,
      distinction: "established-interdisciplinary",
      distinctionNote:
        "Well-established technical discipline bridging software engineering, mathematics, and physical sciences.",
      explanation:
        "Builds reliable software pipelines, digital twins, and models that help scientists and engineers test ideas before building hardware.",
      realWorldActivities: [
        "Turning physical equations into interactive computer simulations",
        "Designing clean signal-processing and verification pipelines",
        "Testing edge cases and debugging complex systems step by step",
      ],
      establishedRoles: [
        "Simulation Software Engineer",
        "Robotics Systems Developer",
        "Computational Analyst",
      ],
      suggestedExperienceType: "logic-puzzle",
      suggestedExperienceTopic: "Orbital Relay Signal Pipeline",
    }),
  },
  {
    keywords: ["bio", "nature", "eco", "health", "wild", "planet", "environment"],
    build: (connected) => ({
      id: "int-bio-eco",
      fieldName: "Computational Biology & Environmental Sensing",
      connectedInterests: connected,
      distinction: "established-interdisciplinary",
      distinctionNote:
        "Established scientific and computing field applied in public health, ecology, and climate conservation.",
      explanation:
        "Pairs life-science curiosity with data and planning to protect ecosystems, track biodiversity, or decode biological patterns.",
      realWorldActivities: [
        "Tracking water quality, forest cover, or wildlife recovery trends",
        "Balancing ecological restoration budgets with community action",
        "Collaborating with field researchers to spot early warning signals",
      ],
      establishedRoles: [
        "Bioinformatics Analyst",
        "Environmental Data Planner",
        "Conservation Technologist",
      ],
      suggestedExperienceType: "resource-allocation",
      suggestedExperienceTopic: "Urban Lake Conservation Budget",
    }),
  },
  {
    keywords: ["design", "art", "people", "user", "app", "help", "psych", "interface"],
    build: (connected) => ({
      id: "int-ux-psychology",
      fieldName: "Human-Centered Product & Experience Design",
      connectedInterests: connected,
      distinction: "established-interdisciplinary",
      distinctionNote:
        "Established interdisciplinary field combining psychology, visual design, and software.",
      explanation:
        "Explores how people think, feel, and interact with digital or physical spaces so tools feel intuitive and inclusive.",
      realWorldActivities: [
        "Designing calm layouts and testing prototypes with real learners",
        "Balancing user needs against time, budget, and accessibility limits",
        "Translating messy workflows into clear step-by-step experiences",
      ],
      establishedRoles: [
        "UX Researcher",
        "Product Designer",
        "Interaction Designer",
      ],
      suggestedExperienceType: "design-planning",
      suggestedExperienceTopic: "Neighborhood Discovery Library",
    }),
  },
  {
    keywords: ["music", "sound", "story", "media", "visual", "art", "space", "science"],
    build: (connected) => ({
      id: "int-sonification",
      fieldName: "Science Storytelling & Data Sonification",
      connectedInterests: connected,
      distinction: "emerging-niche",
      distinctionNote:
        "Emerging niche specialization practiced inside observatories, science museums, and interactive media labs rather than as a common standalone job title.",
      explanation:
        "Translates complex scientific measurements—like starlight readings or climate trends—into soundscapes, interactive visuals, or human stories.",
      realWorldActivities: [
        "Mapping real sensor readings to musical pitch, visuals, or motion",
        "Building interactive explainers for classrooms and science centers",
        "Collaborating with researchers to make discoveries accessible",
      ],
      establishedRoles: [
        "Science Communicator",
        "Creative Technologist",
        "Data Visualization Designer",
      ],
      suggestedExperienceType: "pattern-interpretation",
      suggestedExperienceTopic: "Turning Cosmic Readings Into Clear Stories",
    }),
  },
  {
    keywords: ["business", "social", "help", "people", "community", "organ", "teach"],
    build: (connected) => ({
      id: "int-social-product",
      fieldName: "Civic Innovation & Ethical Product Strategy",
      connectedInterests: connected,
      distinction: "established-interdisciplinary",
      distinctionNote:
        "Growing interdisciplinary practice across ed-tech, civic startups, and public-interest organizations.",
      explanation:
        "Navigates real human trade-offs to design services, learning tools, and organizations that work fairly for diverse communities.",
      realWorldActivities: [
        "Listening to students, families, and teachers before building solutions",
        "Weighing access, affordability, and sustainability trade-offs",
        "Coordinating teams around practical social impact",
      ],
      establishedRoles: [
        "Product Strategist",
        "Social Impact Analyst",
        "Learning Experience Lead",
      ],
      suggestedExperienceType: "human-decision",
      suggestedExperienceTopic: "Designing an Accessible School App",
    }),
  },
];

export function getFallbackIntersections(
  ctx: StudentContextPayload
): CareerIntersection[] {
  const selected =
    ctx.selectedInterests.length > 0
      ? ctx.selectedInterests
      : ["Curiosity", "Problem solving"];
  const tokens = normalizeTokens(ctx);
  const fullText = [
    ...selected,
    ctx.optionalInterest ?? "",
  ]
    .join(" ")
    .toLowerCase();

  const scored = INTERSECTION_CATALOG.map((candidate) => {
    const matchedInterests = selected.filter((interest) => {
      const lower = interest.toLowerCase();
      return candidate.keywords.some((kw) => lower.includes(kw));
    });
    const textHits = candidate.keywords.filter(
      (kw) => tokens.includes(kw) || fullText.includes(kw)
    ).length;

    const score = matchedInterests.length * 3 + textHits;
    return { candidate, matchedInterests, score };
  }).sort((a, b) => b.score - a.score);

  const topThree = scored.slice(0, 3);

  return topThree.map(({ candidate, matchedInterests }) => {
    const connected =
      matchedInterests.length > 0
        ? matchedInterests.slice(0, 4)
        : pickMatchedInterests(selected, candidate.keywords, 2);
    return candidate.build(connected);
  });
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
      ? ctx.selectedInterests.slice(0, 5)
      : ["Problem solving", "Curiosity", "Understanding systems"];

  const tokens = normalizeTokens(ctx);
  const fullText = [
    ...interests,
    ctx.optionalInterest ?? "",
    ...(ctx.exploredIntersections ?? []),
  ]
    .join(" ")
    .toLowerCase();

  const hasSpaceOrPhysics = hasAny(tokens, fullText, [
    "space",
    "astro",
    "physics",
    "orbit",
    "satellite",
    "math",
  ]);
  const hasTech = hasAny(tokens, fullText, [
    "tech",
    "program",
    "code",
    "logic",
    "robot",
    "data",
  ]);
  const hasDesignOrHuman = hasAny(tokens, fullText, [
    "design",
    "art",
    "music",
    "story",
    "people",
    "help",
  ]);

  const directions: CareerDirection[] = [];

  if (hasSpaceOrPhysics || hasTech) {
    directions.push({
      id: "dir-scientific-computing",
      title: hasSpaceOrPhysics
        ? "Astronomical Data Science & Scientific Computing"
        : "Systems Engineering & Applied Data Analysis",
      isBroadeningAlternative: false,
      whatProfessionalsDo:
        "Write code, analyze real sensor or observation data, and build models that uncover patterns in space, climate, or everyday software.",
      whyItMayInterestYou: `Connects directly with your curiosity around ${interests.slice(0, 3).join(", ")}.`,
      evidenceFromJourney: [
        `Selected ${interests.slice(0, 3).join(", ")} in your Constellation`,
        ...(ctx.experienceFeedback?.length
          ? [`Explored ${ctx.experienceFeedback[0].title}`]
          : ["Showed curiosity for structured problem solving"]),
      ],
      skillsToExplore: [
        "Python & spreadsheet data exploration",
        "Logic & step-by-step problem decomposition",
        "Visualizing measurements clearly",
      ],
      potentialChallenges: [
        "Requires patience while debugging data or math formulas",
        "Builds gradually over Class 11–12 and college foundations",
      ],
      alternativeRelatedCareers: [
        "Remote Sensing Analyst",
        "Simulation Developer",
        "Quantitative Research Analyst",
      ],
      suggestedExperienceType: hasSpaceOrPhysics
        ? "pattern-interpretation"
        : "logic-puzzle",
    });
  }

  if (hasDesignOrHuman || directions.length < 2) {
    directions.push({
      id: "dir-ux-product",
      title: "Human-Centered Technology & Product Design",
      isBroadeningAlternative: false,
      whatProfessionalsDo:
        "Research how people interact with apps or tools, prototype clear interfaces, and collaborate with engineers to solve everyday problems.",
      whyItMayInterestYou:
        "Blends curiosity about people and creativity with practical problem-solving.",
      evidenceFromJourney: [
        `Explored themes including ${interests.slice(0, 2).join(" and ")}`,
        "Engaged with human-centered trade-offs and design structure",
      ],
      skillsToExplore: [
        "Visual wireframing",
        "User interviewing",
        "Interactive web basics",
      ],
      potentialChallenges: [
        "Requires balancing user empathy with technical constraints",
        "Feedback cycles often involve iterating on early drafts",
      ],
      alternativeRelatedCareers: [
        "UX Researcher",
        "Product Manager",
        "Design Technologist",
      ],
      suggestedExperienceType: "design-planning",
    });
  }

  if (directions.length < 2) {
    directions.push({
      id: "dir-data-science",
      title: "Applied Data & Environmental Analysis",
      isBroadeningAlternative: false,
      whatProfessionalsDo:
        "Collect, clean, and interpret real-world data to uncover patterns in climate, healthcare, or urban systems.",
      whyItMayInterestYou:
        "Turns curiosity and pattern-spotting into concrete evidence that guides decisions.",
      evidenceFromJourney: [
        "Showed interest in exploring how systems work beneath the surface",
      ],
      skillsToExplore: [
        "Spreadsheet modeling",
        "Python basics",
        "Statistical thinking",
      ],
      potentialChallenges: [
        "Involves patience with messy data and verification",
        "Requires comfort with quantitative reasoning over time",
      ],
      alternativeRelatedCareers: [
        "Bioinformatics Analyst",
        "Climate Data Specialist",
        "Operations Analyst",
      ],
      suggestedExperienceType: "resource-allocation",
    });
  }

  directions.push({
    id: "dir-science-comm",
    title: "Science Communication & Interactive Media",
    isBroadeningAlternative: true,
    whatProfessionalsDo:
      "Translate complex scientific, technical, or social ideas into museum exhibits, interactive articles, documentaries, or educational tools.",
    whyItMayInterestYou:
      "Broadens your horizon by showing how analytical curiosity and storytelling work together without locking you into a single narrow track.",
    evidenceFromJourney: [
      "Openness to connecting multiple interests rather than picking one rigid box",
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
  });

  return {
    summary: `You explored with an open mind rather than forcing a premature label—an ideal mindset in Class 10. Your constellation points toward combining ${interests.slice(0, 3).join(", ")} with hands-on problem solving.`,
    evolvingThemes: interests,
    directions,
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
          "Compare Class 11–12 subject combinations with teachers and family",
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
