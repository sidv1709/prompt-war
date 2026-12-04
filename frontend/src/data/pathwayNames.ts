export const PATHWAY_NAMES = {
  "science-pcm": "Science (PCM — Physics, Chemistry, Mathematics)",
  "science-pcb": "Science (PCB — Physics, Chemistry, Biology)",
  commerce: "Commerce (with or without Mathematics)",
  humanities: "Humanities / Arts",
  "vocational-diploma": "Vocational / Skill-Based & Polytechnic Diploma Routes",
} as const;

export type PathwayId = keyof typeof PATHWAY_NAMES;
