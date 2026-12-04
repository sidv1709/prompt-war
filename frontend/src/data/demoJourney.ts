import type { PolarisJourneyState } from "../types/polaris";
import { INITIAL_ROUND_1_INTERESTS } from "../services/storage";

/**
 * Clearly labeled demonstration profile so evaluators can explore
 * a complete Polaris journey without overwriting personal progress.
 */
export const DEMO_JOURNEY_STATE: PolarisJourneyState = {
  version: 1,
  currentStage: "reflection",
  highestStageIndex: 7,
  startingState: "curious-many",
  optionalInterest: "Space visuals and figuring out how people use apps",
  constellationRound: 3,
  rounds: {
    1: {
      round: 1,
      promptLabel: "Tap anything that sparks even a little curiosity.",
      options: INITIAL_ROUND_1_INTERESTS,
      selected: ["Space", "Music", "Understanding people", "Technology"],
      source: "demo",
    },
    2: {
      round: 2,
      promptLabel: "Demo — Specific activities sparked by your curiosity:",
      options: [
        "Visualizing space & satellite data",
        "Turning data into music or soundscapes",
        "Designing intuitive mobile tools",
        "Observing how classmates learn new concepts",
        "Building interactive web stories",
        "Simulating planetary orbits",
      ],
      selected: [
        "Visualizing space & satellite data",
        "Turning data into music or soundscapes",
        "Designing intuitive mobile tools",
      ],
      source: "demo",
    },
    3: {
      round: 3,
      promptLabel: "Demo — Motivations & ways of working:",
      options: [
        "Making complex science feel human and accessible",
        "Combining creative craft with logical systems",
        "Collaborating with curious researchers",
        "Experimenting with prototypes",
      ],
      selected: [
        "Making complex science feel human and accessible",
        "Combining creative craft with logical systems",
      ],
      source: "demo",
    },
  },
  intersections: [
    {
      id: "demo-sonification",
      fieldName: "Astronomical Data Sonification & Science Media",
      connectedInterests: ["Space", "Music", "Technology"],
      distinction: "emerging-niche",
      distinctionNote:
        "Emerging niche specialization practiced within observatories, science communication labs, and creative technology studios rather than as a common standalone job title.",
      explanation:
        "Turns telescope light curves, planetary orbits, and cosmic measurements into sound and interactive visuals so people—including visually impaired learners—can experience space.",
      realWorldActivities: [
        "Mapping star brightness readings to musical pitch and rhythm",
        "Creating interactive sky-atlas explainers for students",
        "Collaborating with astronomers to communicate discoveries",
      ],
      establishedRoles: [
        "Science Communicator",
        "Creative Technologist",
        "Interactive Media Designer",
      ],
      suggestedExperienceType: "pattern-interpretation",
      suggestedExperienceTopic: "Starlight Dip Observation Log",
    },
    {
      id: "demo-ux-edtech",
      fieldName: "Human-Centered Learning & Product Design",
      connectedInterests: ["Understanding people", "Technology"],
      distinction: "established-interdisciplinary",
      distinctionNote:
        "Established interdisciplinary field combining psychology, design, and software.",
      explanation:
        "Studies how students and everyday users think so digital tools feel calm, intuitive, and welcoming rather than overwhelming.",
      realWorldActivities: [
        "Testing app prototypes with real students",
        "Simplifying confusing workflows into visual steps",
        "Designing accessible interfaces for low-bandwidth devices",
      ],
      establishedRoles: [
        "UX Researcher",
        "Product Designer",
        "Learning Experience Designer",
      ],
      suggestedExperienceType: "design-planning",
      suggestedExperienceTopic: "Neighborhood Discovery Library",
    },
    {
      id: "demo-hci-audio",
      fieldName: "Audio & Interactive Systems Engineering",
      connectedInterests: ["Music", "Technology"],
      distinction: "established-interdisciplinary",
      distinctionNote:
        "Established engineering and design domain across audio software, instruments, and assistive tech.",
      explanation:
        "Builds software and hardware that shape sound—from digital synthesizers to spatial audio and accessibility tools.",
      realWorldActivities: [
        "Writing logic that transforms sound waves in real time",
        "Testing interface ergonomics with musicians or listeners",
      ],
      establishedRoles: [
        "Audio Software Engineer",
        "HCI Researcher",
        "Acoustic Product Developer",
      ],
      suggestedExperienceType: "logic-puzzle",
      suggestedExperienceTopic: "Orbital Relay Signal Pipeline",
    },
  ],
  intersectionsSource: "demo",
  selectedIntersectionId: "demo-sonification",
  experiencesCompleted: [
    {
      experienceId: "demo-exp-pattern",
      type: "pattern-interpretation",
      title: "Starlight Dip Observation Log",
      completed: true,
      skipped: false,
      demonstratedSkills: [
        "Pattern recognition",
        "Evidence-based reasoning",
        "Scientific curiosity",
      ],
      enjoyed: "yes",
      learnMore: "yes",
      challengingInGoodWay: "yes",
      interestedAspect: "Spotting a hidden planet from tiny repeating dips",
      outcomeSummary:
        "Identified a periodic 3-night transit pattern in simulated starlight readings.",
    },
  ],
  reflection: {
    summary:
      "Demo Profile: This explorer started curious about many things—space, music, technology, and people—and enjoyed spotting hidden patterns in scientific data. Rather than choosing between 'science' and 'art', their curiosity sits right where analytical observation meets human expression.",
    evolvingThemes: [
      "Space & pattern discovery",
      "Sound & visual storytelling",
      "Human-centered technology",
    ],
    directions: [
      {
        id: "demo-dir-creative-tech",
        title: "Interactive Science Media & Creative Technology",
        isBroadeningAlternative: false,
        whatProfessionalsDo:
          "Build interactive visualizations, audio-visual explainers, and museum or web tools that turn complex science into intuitive experiences.",
        whyItMayInterestYou:
          "Connects your curiosity about space and music with hands-on technology.",
        evidenceFromJourney: [
          "Selected Space, Music, and Technology in Constellation",
          "Enjoyed interpreting simulated starlight data",
        ],
        skillsToExplore: [
          "Interactive web graphics (SVG/Canvas)",
          "Data storytelling",
          "Audio synthesis basics",
        ],
        potentialChallenges: [
          "Requires balancing creative polish with technical debugging",
          "Often involves building an independent portfolio",
        ],
        alternativeRelatedCareers: [
          "Science Communicator",
          "Data Visualization Designer",
          "Educational Technologist",
        ],
        suggestedExperienceType: "design-planning",
      },
      {
        id: "demo-dir-ux",
        title: "UX Research & Human-Centered Product Design",
        isBroadeningAlternative: false,
        whatProfessionalsDo:
          "Observe how people use software, uncover pain points, and design clearer digital products.",
        whyItMayInterestYou:
          "Combines understanding people with designing intuitive mobile tools.",
        evidenceFromJourney: [
          "Selected Understanding people and Designing intuitive mobile tools",
        ],
        skillsToExplore: [
          "User interviews",
          "Wireframing",
          "Accessibility design",
        ],
        potentialChallenges: [
          "Requires patience for iterative testing and feedback",
        ],
        alternativeRelatedCareers: [
          "Product Designer",
          "HCI Researcher",
          "Service Designer",
        ],
        suggestedExperienceType: "human-decision",
      },
      {
        id: "demo-dir-astro-data",
        title: "Astrophysics & Computational Data Analysis",
        isBroadeningAlternative: true,
        whatProfessionalsDo:
          "Write code and use math to analyze telescope observations, satellite telemetry, and physical simulations.",
        whyItMayInterestYou:
          "Broadens your exploration into deeper quantitative research if you enjoy the scientific side of space.",
        evidenceFromJourney: [
          "Enjoyed the Starlight Dip Observation Log and found the challenge energizing",
        ],
        skillsToExplore: [
          "Python data analysis",
          "Physics & trigonometry foundations",
          "Signal processing basics",
        ],
        potentialChallenges: [
          "Longer academic path involving Physics and Mathematics",
        ],
        alternativeRelatedCareers: [
          "Remote Sensing Analyst",
          "Scientific Programmer",
          "Geospatial Data Analyst",
        ],
        suggestedExperienceType: "logic-puzzle",
      },
    ],
  },
  reflectionSource: "demo",
  preferredDirectionTitle: "Interactive Science Media & Creative Technology",
  selectedPathwayId: "science-pcm",
  comparedPathwayIds: ["science-pcm", "humanities"],
  roadmap: {
    directionTitle: "Interactive Science Media & Creative Technology",
    pathwayName: "Science (PCM — Physics, Chemistry, Mathematics)",
    timeline: [
      {
        phase: "Now (Class 10)",
        timeframe: "Next 3–6 months",
        title: "Playful Foundations",
        description:
          "Experiment with turning simple numbers or space facts into visuals or sound.",
        highlights: [
          "Try a free browser-based creative coding or SVG experiment",
          "Keep Mathematics and science curiosity alive without exam stress",
        ],
      },
      {
        phase: "Class 11–12",
        timeframe: "2 years",
        title: "Science (PCM) with Design/CS Elective",
        description:
          "Keeps engineering, astrophysics, AND design/HCI degrees open simultaneously.",
        highlights: [
          "Check with your school for Computer Science or Fine Arts electives",
          "Build 2–3 small personal projects for a curiosity portfolio",
        ],
      },
      {
        phase: "Post-12th",
        timeframe: "3–4 years",
        title: "Interdisciplinary Degree & Portfolio",
        description:
          "Explore B.Des., B.Tech. (CS/Design), or Liberal Science programs.",
        highlights: [
          "Verify official eligibility directly with colleges and boards",
          "Collaborate on student media, astronomy, or coding clubs",
        ],
      },
      {
        phase: "Longer-Term",
        timeframe: "Beyond graduation",
        title: "Creative Technology & Science Communication",
        description:
          "Work with science museums, ed-tech teams, research labs, or interactive studios.",
        highlights: [
          "Blend domain curiosity with clear human storytelling",
        ],
      },
    ],
    weeklyPlan: [
      {
        id: "demo-d1",
        dayLabel: "Day 1",
        title: "Listen to NASA/ISRO data sonification",
        action:
          "Search for an official astronomical data sonification clip and notice how pitch represents brightness.",
        explanation: "Shows how science and music intersect in real life.",
        completed: true,
      },
      {
        id: "demo-d2",
        dayLabel: "Day 2",
        title: "Sketch a 1-screen space explainer",
        action:
          "Draw on paper how you would explain exoplanet transits to a Class 7 student.",
        explanation: "Practices visual clarity before touching code.",
        completed: false,
      },
      {
        id: "demo-d3",
        dayLabel: "Day 3",
        title: "Explore SVG shapes",
        action: "Spend 20 minutes drawing 3 circles and lines in a simple HTML/SVG file.",
        explanation: "The building block of interactive web constellations.",
        completed: false,
      },
      {
        id: "demo-d4",
        dayLabel: "Day 4",
        title: "Check Class 11 elective options",
        action: "List which electives your school offers alongside PCM or Humanities.",
        explanation: "Helps you keep creative and technical doors open.",
        completed: false,
      },
      {
        id: "demo-d5",
        dayLabel: "Day 5",
        title: "Observe an app you use daily",
        action: "Note 2 things that feel effortless and 1 thing that feels confusing.",
        explanation: "Builds everyday UX observation habits.",
        completed: false,
      },
      {
        id: "demo-d6",
        dayLabel: "Day 6",
        title: "Mini sound-to-visual idea",
        action: "Jot down one idea for turning weather or music data into a moving pattern.",
        explanation: "Connects personal curiosity to a tiny weekend project.",
        completed: false,
      },
      {
        id: "demo-d7",
        dayLabel: "Day 7",
        title: "Quick reflection",
        action: "Ask yourself which activity this week made you lose track of time.",
        explanation: "Curiosity signals matter more than checklists.",
        completed: false,
      },
    ],
  },
  roadmapSource: "demo",
  updatedAt: new Date().toISOString(),
};
