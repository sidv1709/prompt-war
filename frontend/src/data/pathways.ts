import type { PathwayOption } from "../types/polaris";

export const INDIAN_PATHWAYS: PathwayOption[] = [
  {
    id: "science-pcm",
    name: "Science (PCM — Physics, Chemistry, Mathematics)",
    category: "Academic Stream",
    summary:
      "Builds analytical, quantitative, and systems-thinking foundations. Keeps engineering, computing, architecture, design, and many commerce/humanities degrees open.",
    typicalSubjects: [
      "Physics",
      "Chemistry",
      "Mathematics",
      "English",
      "Elective (Computer Science / Economics / Fine Arts / Physical Education)",
    ],
    relatedCareers: [
      "Software & AI Engineering",
      "Architecture & Urban Design",
      "Data Science & Astronomy",
      "Product Design & Economics",
    ],
    generalRequirements:
      "Offered in Class 11–12 across CBSE, ICSE, and State Boards. Schools set their own internal subject prerequisites.",
    advantages: [
      "Broadest eligibility across technical, design, and non-technical college degrees",
      "Strong quantitative foundation useful in economics, tech, and research",
    ],
    tradeoffs: [
      "Heavy conceptual workload in Physics and Math",
      "Easy to get pulled into intense coaching culture if boundaries aren't set",
    ],
    alternativeRoutes: [
      "Design entrance pathways (UCEED/NID) alongside Class 12",
      "Interdisciplinary B.Sc. / B.Des. / Liberal Studies degrees",
    ],
  },
  {
    id: "science-pcb",
    name: "Science (PCB — Physics, Chemistry, Biology)",
    category: "Academic Stream",
    summary:
      "Focuses on life sciences, human health, ecology, and lab inquiry. Pair with Mathematics (PCMB) or Psychology/Biotech electives where offered.",
    typicalSubjects: [
      "Physics",
      "Chemistry",
      "Biology",
      "English",
      "Elective (Psychology / Biotechnology / Mathematics / Informatics)",
    ],
    relatedCareers: [
      "Medicine & Allied Health",
      "Biotechnology & Genetics",
      "Environmental & Wildlife Science",
      "Cognitive Science & Public Health",
    ],
    generalRequirements:
      "Offered in Class 11–12 across major Indian boards. Medical/allied degrees require verifying official national/state entrance norms.",
    advantages: [
      "Deep understanding of living systems, health, and environment",
      "Opens healthcare, biotech, nutrition, psychology, and life-science research",
    ],
    tradeoffs: [
      "Without Mathematics, some engineering and pure CS degrees may be restricted",
      "Requires sustained memory and lab/conceptual practice",
    ],
    alternativeRoutes: [
      "B.Sc. in Bioinformatics, Environmental Science, or Cognitive Science",
      "Allied health & paramedical programs or B.Des. in Healthcare Design",
    ],
  },
  {
    id: "commerce",
    name: "Commerce (with or without Mathematics)",
    category: "Academic Stream",
    summary:
      "Explores how businesses, markets, finance, and organizations operate. Adding Mathematics or Applied Math widens analytics and economics options.",
    typicalSubjects: [
      "Accountancy",
      "Business Studies",
      "Economics",
      "English",
      "Mathematics / Applied Math / Entrepreneurship / Informatics",
    ],
    relatedCareers: [
      "Product Management & Entrepreneurship",
      "Economics & Financial Analysis",
      "Chartered Accountancy & Law",
      "Business Analytics & Marketing",
    ],
    generalRequirements:
      "Available across CBSE, ICSE, and State Boards. Check with your school whether Core or Applied Mathematics is offered.",
    advantages: [
      "Practical understanding of money, organizations, and decision-making",
      "Pairs well with law, design, digital media, and management",
    ],
    tradeoffs: [
      "Dropping Mathematics can limit certain Honours Economics or quantitative finance degrees",
      "Less exposure to physical sciences",
    ],
    alternativeRoutes: [
      "Integrated Law (BA/BBA LLB), BMS, BBA, or B.Des.",
      "Skill certifications in digital product, analytics, or finance",
    ],
  },
  {
    id: "humanities",
    name: "Humanities / Arts",
    category: "Academic Stream",
    summary:
      "Studies human society, psychology, policy, history, design, and communication. Ideal for curious thinkers who enjoy writing, people, and big questions.",
    typicalSubjects: [
      "Psychology",
      "Political Science / Sociology",
      "Economics / History",
      "English",
      "Elective (Fine Arts / Legal Studies / Media Studies / Mathematics)",
    ],
    relatedCareers: [
      "UX Research & Design",
      "Public Policy, Law & Journalism",
      "Organizational Psychology",
      "Science Communication & Creative Direction",
    ],
    generalRequirements:
      "Offered across most boards, though elective combinations (like Psychology or Design) vary by school.",
    advantages: [
      "Builds strong communication, critical thinking, and human insight",
      "Leaves time for portfolios, writing, social projects, and interdisciplinary exploration",
    ],
    tradeoffs: [
      "Does not lead directly to traditional engineering or medical degrees",
      "Occasionally misunderstood by peers despite strong modern career demand",
    ],
    alternativeRoutes: [
      "Liberal Arts universities, Design schools, Law, Journalism, and HCI programs",
      "Combining Humanities with Economics or Mathematics where available",
    ],
  },
  {
    id: "vocational-diploma",
    name: "Vocational / Skill-Based & Polytechnic Diploma Routes",
    category: "Vocational & Technical",
    summary:
      "Hands-on, applied learning right after Class 10—ranging from 3-year Polytechnic Engineering/Design diplomas to NSQF/CBSE skill subjects and ITIs.",
    typicalSubjects: [
      "Applied Engineering / Computer Applications",
      "Multimedia, Animation, or Graphic Design",
      "Workshop Practice & Industry Labs",
      "Communication & Employability Skills",
    ],
    relatedCareers: [
      "Junior Engineering & Hardware Prototyping",
      "UI/Visual Media & Production",
      "Robotics Technician & Mechatronics",
      "Lateral-entry B.Tech / B.Voc. Pathways",
    ],
    generalRequirements:
      "Admission rules, lateral entry into degree programs, and recognition vary by State Technical Board (DTE) and AICTE/NCVET guidelines.",
    advantages: [
      "Immediate hands-on skill building instead of purely theoretical exams",
      "Can lead to direct employment or lateral entry into degree programs later",
    ],
    tradeoffs: [
      "Specializes earlier than general Class 11–12 streams",
      "Program quality varies significantly across institutes—must be verified locally",
    ],
    alternativeRoutes: [
      "Lateral entry into 2nd year of B.Tech/B.E. after a 3-year Polytechnic Diploma",
      "B.Voc. (Bachelor of Vocation) or online/hybrid skill portfolios",
    ],
  },
];
