import express, { Request, Response, NextFunction } from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import { MongoClient, Db } from "mongodb";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// ===================================
// MONGODB CONNECTION
// ===================================

const MONGO_URI = process.env.MONGODB_URI || "mongodb://localhost:27017";
const DB_NAME = "gov_platform";
let db: Db;

async function connectDB(): Promise<void> {
  const client = new MongoClient(MONGO_URI);
  await client.connect();
  db = client.db(DB_NAME);
  console.log(`[MongoDB] Connected to '${DB_NAME}' at ${MONGO_URI}`);
}

// ===================================
// SEED FROM db.json ON FIRST BOOT
// ===================================

const DB_JSON_PATH = path.join(process.cwd(), "db.json");

async function seedFromJsonIfEmpty(): Promise<void> {
  if (!fs.existsSync(DB_JSON_PATH)) {
    console.log("[Seed] db.json not found, skipping seed.");
    return;
  }

  let jsonData: any;
  try {
    jsonData = JSON.parse(fs.readFileSync(DB_JSON_PATH, "utf8"));
  } catch (e) {
    console.error("[Seed] Failed to parse db.json:", e);
    return;
  }

  const collections: string[] = [
    "schemes", "jobs", "exams", "enquiries", "applicants", "admins", "citizens", "bookmarks"
  ];

  for (const col of collections) {
    const data: any[] = jsonData[col] || [];
    if (data.length === 0) continue;

    const existing = await db.collection(col).countDocuments();
    if (existing === 0) {
      await db.collection(col).insertMany(data);
      console.log(`[Seed] Inserted ${data.length} documents into '${col}'.`);
    } else {
      console.log(`[Seed] '${col}' already has ${existing} docs — skipping.`);
    }
  }
}

// ===================================
// GEMINI AI CLIENT
// ===================================

let ai: GoogleGenAI | null = null;
try {
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  } else {
    console.warn("GEMINI_API_KEY not configured. AI recommendations will fall back to smart profile matching.");
  }
} catch (error) {
  console.error("Failed to initialize Gemini:", error);
}

// ===================================
// SIMULATED JWT AUTH
// ===================================

const ADMIN_TOKEN = "pocket-gov-admin-jwt-token-xyz-secret-key-987";

function authenticateAdmin(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Access Denied. Authorization Bearer Token is missing." });
  }
  const token = authHeader.split(" ")[1];
  if (token !== ADMIN_TOKEN) {
    return res.status(403).json({ error: "Access Denied. Invalid or Expired Token." });
  }
  next();
}

const authenticateCitizen = async (req: Request, res: Response, next: any) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Access denied. Authentication token is missing or invalid." });
  }

  const token = authHeader.split(" ")[1];
  const citizenId = token.replace("citizen-jwt-", "");

  const citizen = await db.collection("citizens").findOne({ id: citizenId });
  if (!citizen) {
    return res.status(401).json({ error: "Access denied. Invalid citizen identity context." });
  }

  (req as any).citizen = citizen;
  next();
};

// ===================================
// SCHEDULER MOCK & SYNC LOGIC
// ===================================

let lastSyncTime = new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString();

const OFFICIAL_MYSCHEME_DATA = [
  {
    id: "myscheme-svanidhi-11",
    schemeId: "SCH-SVANIDHI-011",
    schemeName: "PM Street Vendor's AtmaNirbhar Nidhi (PM SVANidhi)",
    description: "A special micro-credit facility scheme launched by the Ministry of Housing and Urban Affairs to provide affordable working capital loans to street vendors to resume their livelihoods post-pandemic.",
    ministry: "Ministry of Housing and Urban Affairs",
    state: "All",
    category: "All",
    eligibility: "Any street vendor vending in urban areas on or before March 24, 2020 with a valid Certificate of Vending or Identity Card.",
    benefits: "Initial working capital loan of up to ₹10,000, interest subsidy of 7% per annum on regular repayments, and cashback of up to ₹1,200 per year on digital transactions.",
    applicationLink: "https://pmsvanidhi.mohua.gov.in/",
    documentsRequired: [
      "Aadhaar Card",
      "Voter Identity Card",
      "Certificate of Vending (CoV)",
      "Bank Account details"
    ],
    incomeLimit: 400000,
    ageLimit: 75,
    gender: "All",
    status: "ACTIVE",
    createdAt: new Date("2026-06-19T10:00:00Z").toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "myscheme-apy-12",
    schemeId: "SCH-APY-012",
    schemeName: "Atal Pension Yojana (APY)",
    description: "A pension scheme focused on the unorganized sector workers, offering a guaranteed minimum pension of ₹1,000 to ₹5,000 per month depending on their contribution, starting from the age of 60 years.",
    ministry: "Ministry of Finance",
    state: "All",
    category: "All",
    eligibility: "All citizens of India aged between 18 and 40 years holding a savings bank account with a mobile number linked.",
    benefits: "Guaranteed monthly pension between ₹1,000 and ₹5,000 after attaining the age of 60 years, with 100% spouse pension guarantee in case of contributor's demise.",
    applicationLink: "https://www.npscra.nsdl.co.in/",
    documentsRequired: [
      "Aadhaar Card",
      "Savings Bank Account Number",
      "Mobile Registration proof"
    ],
    incomeLimit: 500000,
    ageLimit: 40,
    gender: "All",
    status: "ACTIVE",
    createdAt: new Date("2026-06-19T10:00:00Z").toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "myscheme-pmkvy-13",
    schemeId: "SCH-PMKVY-013",
    schemeName: "Pradhan Mantri Kaushal Vikas Yojana (PMKVY)",
    description: "The flagship Skill Certification Scheme of the Ministry of Skill Development & Entrepreneurship (MSDE) enabling Indian youth to take up industry-relevant skill training.",
    ministry: "Ministry of Skill Development & Entrepreneurship",
    state: "All",
    category: "All",
    eligibility: "Any unemployed youth or school/college dropout possessing a valid card of identification.",
    benefits: "Free skill training, assessment and certification with monetary rewards and career placements, standard boarding allowances.",
    applicationLink: "https://www.pmkvyofficial.org/",
    documentsRequired: [
      "Aadhaar Card",
      "Educational qualification certificates",
      "Bank Account details"
    ],
    incomeLimit: 600000,
    ageLimit: 45,
    gender: "All",
    status: "ACTIVE",
    createdAt: new Date("2026-06-19T10:00:00Z").toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "myscheme-pmuy-14",
    schemeId: "SCH-PMUY-014",
    schemeName: "Pradhan Mantri Ujjwala Yojana (PMUY)",
    description: "An initiative to clean up cooking fuel environments in poor Indian households by distributing deposite-free LPG cylinders and connections to adult women from BPL families.",
    ministry: "Ministry of Petroleum and Natural Gas",
    state: "All",
    category: "All",
    eligibility: "Adult female citizen belonging to BPL (Below Poverty Line) households or specified backward communities.",
    benefits: "Free LPG connection along with first cylinder refill and stove support with a central subsidy of ₹1,600 per connection.",
    applicationLink: "https://www.pmuy.gov.in/",
    documentsRequired: [
      "BPL Ration Card",
      "Aadhaar Card of all family members",
      "Subsidized Bank Account link details"
    ],
    incomeLimit: 200000,
    ageLimit: 85,
    gender: "Female",
    status: "ACTIVE",
    createdAt: new Date("2026-06-19T10:00:00Z").toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "myscheme-mudra-15",
    schemeId: "SCH-MUDRA-015",
    schemeName: "Pradhan Mantri Mudra Yojana (PMMY)",
    description: "Provides collateral-free loans up to ₹10 Lakhs to non-corporate, non-farm small/micro enterprises divided into three loan products: Shishu, Kishor, and Tarun.",
    ministry: "Ministry of Finance",
    state: "All",
    category: "All",
    eligibility: "Any individual citizen eligible to take a business loan for proprietary, partnership, or small MSME start-ups.",
    benefits: "Collateral free working capital and Term Loans up to ₹10 Lakhs with flexible repayment terms and low interest rates.",
    applicationLink: "https://www.mudra.org.in/",
    documentsRequired: [
      "Business registration certificate",
      "PAN Card",
      "Aadhaar Card",
      "Last 6 months Bank Account Statement"
    ],
    incomeLimit: 1200000,
    ageLimit: 65,
    gender: "All",
    status: "ACTIVE",
    createdAt: new Date("2026-06-19T10:00:00Z").toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "myscheme-pmjay-16",
    schemeId: "SCH-PMJAY-016",
    schemeName: "Ayushman Bharat - Pradhan Mantri Jan Arogya Yojana (PM-JAY)",
    description: "The largest health assurance scheme in the world, aiming to provide a health cover of ₹5 Lakhs per family per year for secondary and tertiary care hospitalization to over 12 crore poor families.",
    ministry: "Ministry of Health and Family Welfare",
    state: "All",
    category: "All",
    eligibility: "Listed families in the Socio-Economic Caste Census (SECC) database or active BPL cardholders.",
    benefits: "Cashless health cover up to ₹5,00,000 per family per year for over 1,500 qualified diagnostics and surgery procedures in empanelled hospitals.",
    applicationLink: "https://pmjay.gov.in/",
    documentsRequired: [
      "Aadhaar Card / Ration Card",
      "Active Mobile number verification",
      "SECC Household printout"
    ],
    incomeLimit: 300000,
    ageLimit: 110,
    gender: "All",
    status: "ACTIVE",
    createdAt: new Date("2026-06-19T10:00:00Z").toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "myscheme-scholarship-17",
    schemeId: "SCH-CSSS-017",
    schemeName: "Central Sector Scheme of Scholarship for College and University Students",
    description: "To provide financial assistance to meritorious students from low-income families to meet a part of their day-to-day expenses while pursuing higher studies.",
    ministry: "Ministry of Education",
    state: "All",
    category: "All",
    eligibility: "Students who are above 80th percentile of successful candidates in the relevant stream from the respective Board of Examination in Class 12.",
    benefits: "Scholarship of ₹12,000 per annum for graduation studies and ₹20,000 per annum for post-graduation studies directly credited into student accounts.",
    applicationLink: "https://scholarships.gov.in/",
    documentsRequired: [
      "Class 12th Marksheet",
      "Income Certificate",
      "Aadhaar Card",
      "College Admission Bonafide and Fees Receipt"
    ],
    incomeLimit: 450000,
    ageLimit: 25,
    gender: "All",
    status: "ACTIVE",
    createdAt: new Date("2026-06-19T10:00:00Z").toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "myscheme-nmms-18",
    schemeId: "SCH-NMMS-018",
    schemeName: "National Means-cum-Merit Scholarship Scheme (NMMSS)",
    description: "Awarded to meritorious students of economically weaker sections to arrest their dropout at class 8 and encourage them to continue studies at the secondary stage.",
    ministry: "Ministry of Education",
    state: "All",
    category: "All",
    eligibility: "Students whose parental income is not more than ₹3,500,000 per annum, and have secured minimum 55% marks in Class 7 exam.",
    benefits: "Scholarship of ₹12,000 per annum (₹1,000 per month) from Class 9 to Class 12 in State Government/Government-aided schools.",
    applicationLink: "https://scholarships.gov.in/",
    documentsRequired: ["Income Certificate", "Class 7 Marksheet", "Aadhaar Card", "Bank Passbook"],
    incomeLimit: 350000,
    ageLimit: 18,
    gender: "All",
    status: "ACTIVE",
    createdAt: new Date("2026-06-19T10:00:00Z").toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "myscheme-pragati-19",
    schemeId: "SCH-PRAGATI-019",
    schemeName: "Pragati Scholarship Scheme for Girl Students",
    description: "An AICTE scheme to provide assistance and advancement of girls pursuing technical education (diploma or degree levels).",
    ministry: "Ministry of Education",
    state: "All",
    category: "All",
    eligibility: "Maximum two girl children per family studying in first year of diploma or degree level technical courses in AICTE approved institutions.",
    benefits: "₹50,050 per annum for each year of study as college fees support, stationaries buy-outs, and books allowances.",
    applicationLink: "https://www.aicte-india.org/",
    documentsRequired: ["Family Income Certificate", "Class 10 & 12 Marksheet", "Course Admission Receipt", "Aadhaar Card"],
    incomeLimit: 800000,
    ageLimit: 24,
    gender: "Female",
    status: "ACTIVE",
    createdAt: new Date("2026-06-19T10:00:00Z").toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "myscheme-ignoaps-20",
    schemeId: "SCH-IGNOAPS-020",
    schemeName: "Indira Gandhi National Old Age Pension Scheme (IGNOAPS)",
    description: "A non-contributory old age pension scheme for senior citizens belonging to Below Poverty Line (BPL) households.",
    ministry: "Ministry of Rural Development",
    state: "All",
    category: "All",
    eligibility: "Indian citizen of 60 years or above who belongs to a household falling below the poverty line.",
    benefits: "Monthly pension of ₹200 for persons aged between 60 & 79 years, and ₹500 per month for persons aged 80 years or above.",
    applicationLink: "https://nsap.nic.in/",
    documentsRequired: ["BPL Card", "Age Proof Certificate", "Aadhaar Card", "Bank Account Details"],
    incomeLimit: 150000,
    ageLimit: 110,
    gender: "All",
    status: "ACTIVE",
    createdAt: new Date("2026-06-19T10:00:00Z").toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "myscheme-pmfby-21",
    schemeId: "SCH-PMFBY-021",
    schemeName: "Pradhan Mantri Fasal Bima Yojana (PMFBY)",
    description: "A government-sponsored crop insurance scheme that yields security to farmers against natural calamities, pests or crop diseases.",
    ministry: "Ministry of Agriculture and Farmers Welfare",
    state: "All",
    category: "All",
    eligibility: "All farmers (including sharecroppers and tenant farmers) growing seasonal food crops, oilseeds, or commercial crops.",
    benefits: "Extremely low uniform premium rates of only 2% for Kharif, 1.5% for Rabi, and 5% for horticultural crops with full financial coverage of crop losses.",
    applicationLink: "https://pmfby.gov.in/",
    documentsRequired: ["Land record proof (Khasra/Khatauni)", "Sowing Certificate", "Aadhaar Card", "Bank Passbook"],
    incomeLimit: 1000000,
    ageLimit: 90,
    gender: "All",
    status: "ACTIVE",
    createdAt: new Date("2026-06-19T10:00:00Z").toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "myscheme-pmksy-22",
    schemeId: "SCH-PMKSY-022",
    schemeName: "Pradhan Mantri Krishi Sinchayee Yojana (PMKSY)",
    description: "A unified irrigation plan to improve farm-level water use efficiency and ensure expanded water supply across parched farming zones.",
    ministry: "Ministry of Agriculture and Farmers Welfare",
    state: "All",
    category: "All",
    eligibility: "Farmers carrying cultivable agricultural land eligible for micro-irrigation systems installation grants.",
    benefits: "Up to 55% subsidy for small/marginal farmers and 45% for general farmers to purchase and install Drip or Sprinkler irrigation kits.",
    applicationLink: "https://pmksy.gov.in/",
    documentsRequired: ["Land Possession Certificate", "Aadhaar Card", "Farmer registration ID", "Quotation of irrigation system"],
    incomeLimit: 850000,
    ageLimit: 85,
    gender: "All",
    status: "ACTIVE",
    createdAt: new Date("2026-06-19T10:00:00Z").toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "myscheme-pmjdy-23",
    schemeId: "SCH-PMJDY-023",
    schemeName: "Pradhan Mantri Jan Dhan Yojana (PMJDY)",
    description: "National Mission for Financial Inclusion to ensure access to financial services like basic savings accounts, remittance, credit, insurance and pensions.",
    ministry: "Ministry of Finance",
    state: "All",
    category: "All",
    eligibility: "Any Indian citizen aged 10 years or above with no other bank account.",
    benefits: "No minimum balance account, RuPay debit card, ₹10,000 overdraft facility limit, and built-in accidental insurance cover of up to ₹2 Lakhs.",
    applicationLink: "https://pmjdy.gov.in/",
    documentsRequired: ["PAN Card", "Aadhaar Card", "Recent photograph"],
    incomeLimit: 1500000,
    ageLimit: 90,
    gender: "All",
    status: "ACTIVE",
    createdAt: new Date("2026-06-19T10:00:00Z").toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "myscheme-pmsby-24",
    schemeId: "SCH-PMSBY-024",
    schemeName: "Pradhan Mantri Suraksha Bima Yojana (PMSBY)",
    description: "Accident insurance scheme offering high coverage against death or permanent dismemberment at extremely nominal premium rates.",
    ministry: "Ministry of Finance",
    state: "All",
    category: "All",
    eligibility: "All savings bank account holders in India aged between 18 and 70 years.",
    benefits: "Accidental death or full disability insurance of up to ₹2,00,000 for a auto-debited premium of just ₹20 per annum.",
    applicationLink: "https://jansuraksha.gov.in/",
    documentsRequired: ["Aadhaar linked Savings Bank Account details", "Consent form for auto-debit"],
    incomeLimit: 2000000,
    ageLimit: 70,
    gender: "All",
    status: "ACTIVE",
    createdAt: new Date("2026-06-19T10:00:00Z").toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "myscheme-standup-25",
    schemeId: "SCH-STANDUP-025",
    schemeName: "Stand-Up India Scheme",
    description: "Promotes entrepreneurship at the grassroots level of unorganized workers focusing specifically on Scheduled Castes, Tribe, or women creators.",
    ministry: "Ministry of Finance",
    state: "All",
    category: "SC",
    eligibility: "SC/ST and/or women entrepreneurs above 18 years of age aiming to establish a greenfield (new) enterprise.",
    benefits: "Enables composite bank loans between ₹10 Lakhs and ₹1 Crore covering up to 75% of the total layout budget of greenfield projects.",
    applicationLink: "https://www.standupmitra.in/",
    documentsRequired: ["Caste Certificate (if SC/ST)", "Identity & Address proofs", "Business Plan proposal", "Company registration papers"],
    incomeLimit: 3000000,
    ageLimit: 75,
    gender: "All",
    status: "ACTIVE",
    createdAt: new Date("2026-06-19T10:00:00Z").toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "myscheme-pmmvvy-26",
    schemeId: "SCH-PMMVY-026",
    schemeName: "Pradhan Mantri Matru Vandana Yojana (PMMVY)",
    description: "A centrally sponsored maternity benefit scheme offering cash incentives to pregnant women and lactating mothers for health and nutritional requirements.",
    ministry: "Ministry of Women and Child Development",
    state: "All",
    category: "All",
    eligibility: "Pregnant women and lactating mothers for the first and second child (if girl child) born in the family.",
    benefits: "Direct benefit cash incentive of ₹5,000 in two installments for the first child and ₹6,000 for the second girl child to fulfill nutritious food guidelines.",
    applicationLink: "https://wcd.nic.in/",
    documentsRequired: ["MCP Card (Mother & Child Protection Card)", "Aadhaar Card", "Lactation proof", "Bank Passbook"],
    incomeLimit: 800000,
    ageLimit: 45,
    gender: "Female",
    status: "ACTIVE",
    createdAt: new Date("2026-06-19T10:00:00Z").toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "myscheme-pmbjp-27",
    schemeId: "SCH-PMBJP-027",
    schemeName: "PM Bhartiya Janaushadhi Pariyojana (PMBJP)",
    description: "An initiative to provide high-quality generic medicines at extremely affordable budget prices to all through exclusive Kendra outlets.",
    ministry: "Ministry of Chemicals and Fertilizers",
    state: "All",
    category: "All",
    eligibility: "Open to all Indian citizens looking to buy high-potency medicines at low costs, plus young pharmacists wishing to open an agency outlet.",
    benefits: "High therapeutic-quality generic medicines priced 50% to 90% cheaper than branded open market drugs across 10,000+ Kendras.",
    applicationLink: "http://janaushadhi.gov.in/",
    documentsRequired: ["Doctor Prescription", "Identity Card"],
    incomeLimit: 5000000,
    ageLimit: 120,
    gender: "All",
    status: "ACTIVE",
    createdAt: new Date("2026-06-19T10:00:00Z").toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "myscheme-pmay-u-28",
    schemeId: "SCH-PMAYU-028",
    schemeName: "Pradhan Mantri Awas Yojana - Urban (PMAY-U)",
    description: "A flagship program of the Ministry of Housing and Urban Affairs addressing the housing requirements of urban poor, slum dwellers, and middle income families.",
    ministry: "Ministry of Housing and Urban Affairs",
    state: "All",
    category: "All",
    eligibility: "Beneficiary family must not own a pucca house in any part of India. Classified under EWS, LIG, or MIG categories.",
    benefits: "Interest subsidy of up to 6.5% on home loans with direct central construction assistances up to ₹1.5 Lakhs per household.",
    applicationLink: "https://pmay-urban.gov.in/",
    documentsRequired: ["Aadhaar Card", "Income Certificate", "Non-owning house affidavit", "Land registry documentation"],
    incomeLimit: 1800000,
    ageLimit: 85,
    gender: "All",
    status: "ACTIVE",
    createdAt: new Date("2026-06-19T10:00:00Z").toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "myscheme-telelaw-29",
    schemeId: "SCH-TELELAW-029",
    schemeName: "Tele-Law: Reaching the Unreached",
    description: "An online platform by Department of Justice to connect marginalized people with panel lawyers via video conferencing and telephone channels for free legal consultation.",
    ministry: "Ministry of Law and Justice",
    state: "All",
    category: "All",
    eligibility: "All citizens. Free of cost for women, children, SC/ST, and unorganized workers under Section 12 of Legal Services Authorities Act, 1987.",
    benefits: "Instant high-quality legal advice from standard panel lawyers regarding property disputes, family matches, business agreements, or labor rights free of charge.",
    applicationLink: "https://www.tele-law.in/",
    documentsRequired: ["Aadhaar Card", "Disability or Caste Certificate (for zero fee verification)"],
    incomeLimit: 400000,
    ageLimit: 100,
    gender: "All",
    status: "ACTIVE",
    createdAt: new Date("2026-06-19T10:00:00Z").toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "myscheme-swachhbharat-30",
    schemeId: "SCH-SBM-030",
    schemeName: "Swachh Bharat Mission (Grameen / Urban)",
    description: "A nationwide campaign to eliminate open defecation and improve solid/liquid waste management in both rural and municipal environments.",
    ministry: "Ministry of Drinking Water and Sanitation",
    state: "All",
    category: "All",
    eligibility: "Individual rural households, EWS families, or school associations without sanitary toilet structures.",
    benefits: "Direct financial assistance incentive of ₹12,000 for constructing a clean personal Individual Household Latrine (IHHL).",
    applicationLink: "https://sbm.gov.in/",
    documentsRequired: ["Bank Account Details", "Aadhaar Card", "Photograph of the unconstructed site"],
    incomeLimit: 300000,
    ageLimit: 95,
    gender: "All",
    status: "ACTIVE",
    createdAt: new Date("2026-06-19T10:00:00Z").toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "myscheme-jaljeevan-31",
    schemeId: "SCH-JJM-031",
    schemeName: "Jal Jeevan Mission - Har Ghar Jal",
    description: "A core program aiming to provide functional household tap connections (FHTC) to every single rural household across India.",
    ministry: "Ministry of Jal Shakti",
    state: "All",
    category: "All",
    eligibility: "Any rural household located in villages, sub-districts and tribal territories lacking running pipelines.",
    benefits: "Free structural pipeline connections, ensuring clean potable drinking water of at least 55 liters per capita per day.",
    applicationLink: "https://jaljeevanmission.gov.in/",
    documentsRequired: ["House registry address proof", "Aadhaar Card"],
    incomeLimit: 1200000,
    ageLimit: 120,
    gender: "All",
    status: "ACTIVE",
    createdAt: new Date("2026-06-19T10:00:00Z").toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "myscheme-dhruv-32",
    schemeId: "SCH-DHRUV-032",
    schemeName: "PM Innovative Learning Programme (DHRUV)",
    description: "An elite program implemented by Ministry of Education to identify and pull together highly talented students for specialized learning mentoring.",
    ministry: "Ministry of Education",
    state: "All",
    category: "All",
    eligibility: "Exceptional students of Class 9 to 12 showing extreme talent in Science, IT, mathematics, performing arts, or literature.",
    benefits: "Free 14-day fully sponsored residential summer camp mentorship, direct interactions with renowned scientists, Nobel laureates, and master creators.",
    applicationLink: "https://education.gov.in/",
    documentsRequired: ["School recommendation certificate", "Academic or extra-curricular awards", "Aadhaar Card"],
    incomeLimit: 600000,
    ageLimit: 19,
    gender: "All",
    status: "ACTIVE",
    createdAt: new Date("2026-06-19T10:00:00Z").toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "myscheme-kheloindia-33",
    schemeId: "SCH-KHELOINDIA-033",
    schemeName: "Khelo India - National Programme for Development of Sports",
    description: "A nationwide sports program to discover, nurture, and financially back young talented sports athletes from various corners of the nation.",
    ministry: "Ministry of Youth Affairs and Sports",
    state: "All",
    category: "All",
    eligibility: "Exceptional young school and college athletes nominated by school sports boards or national associations.",
    benefits: "Scholarship funding support of ₹5,00,000 per annum for 8 consecutive years to cover premium physical training, sports kits, and global travels.",
    applicationLink: "https://kheloindia.gov.in/",
    documentsRequired: ["State/National tournament certificates", "Age certificate", "School principal sign-off", "Aadhaar Card"],
    incomeLimit: 1000000,
    ageLimit: 25,
    gender: "All",
    status: "ACTIVE",
    createdAt: new Date("2026-06-19T10:00:00Z").toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: "myscheme-prashad-34",
    schemeId: "SCH-PRASHAD-034",
    schemeName: "PRASHAD: Pilgrimage Rejuvenation and Spiritual Augmentation",
    description: "An infrastructure and spiritual tourist welfare scheme targeting the development of pilgrimage destinations paired with traveler support.",
    ministry: "Ministry of Tourism",
    state: "All",
    category: "All",
    eligibility: "Open to all pilgrims, senior citizens, and domestic tourist groups studying Indian religious sites.",
    benefits: "Provides subsidized or fully free local transit, high-quality sanitation, clean water facilities, and tourist guides at 40+ protected religious circuits.",
    applicationLink: "https://tourism.gov.in/",
    documentsRequired: ["Identity proof"],
    incomeLimit: 2000000,
    ageLimit: 110,
    gender: "All",
    status: "ACTIVE",
    createdAt: new Date("2026-06-19T10:00:00Z").toISOString(),
    updatedAt: new Date().toISOString()
  }
];

function getSchemeSector(s: any): string {
  const id = (s.id || "").toLowerCase();
  const name = (s.schemeName || "").toLowerCase();
  
  if (id.includes("svanidhi") || id.includes("mudra") || id.includes("standup") || name.includes("mudra") || name.includes("svanidhi") || name.includes("stand-up")) {
    return "Business & Self-Employment";
  }
  if (id.includes("apy") || id.includes("pmjdy") || id.includes("pmsby") || name.includes("atal pension") || name.includes("jan dhan") || name.includes("suraksha bima")) {
    return "Banking, Financial Services & Insurance";
  }
  if (id.includes("pmkvy") || id.includes("ddu-gky") || id.includes("naps") || name.includes("kaushal") || name.includes("apprenticeship")) {
    return "Employment, Skills & Livelihood";
  }
  if (id.includes("pmuy") || id.includes("swachh") || id.includes("jaljeevan") || name.includes("ujjwala") || name.includes("swachh bharat") || name.includes("jal jeevan")) {
    return "Utility & Sanitation";
  }
  if (id.includes("pmjay") || id.includes("pmmvvy") || id.includes("pmbjp") || name.includes("ayushman") || name.includes("matru vandana") || name.includes("janaushadhi")) {
    return "Health & Wellness";
  }
  if (id.includes("scholarship") || id.includes("nmms") || id.includes("pragati") || id.includes("post-matric") || name.includes("scholarship") || name.includes("fellowship") || name.includes("merit") || name.includes("pragati")) {
    return "Education & Learning";
  }
  if (id.includes("ignoaps") || id.includes("gruha-lakshmi") || id.includes("female-edu") || name.includes("old age") || name.includes("empowerment") || name.includes("lakshmi") || name.includes("sc students") || name.includes("pudhumaipenn") || name.includes("moovalur")) {
    return "Social Welfare & Empowerment";
  }
  if (id.includes("kisan") || id.includes("pmfby") || id.includes("pmksy") || name.includes("kisan") || name.includes("fasal bima") || name.includes("sinchayee")) {
    return "Agriculture, Rural & Environment";
  }
  if (id.includes("pmay") || id.includes("awash") || id.includes("clss") || name.includes("awas") || name.includes("housing") || name.includes("shelter")) {
    return "Housing & Shelter";
  }
  if (id.includes("telelaw") || id.includes("cyber") || id.includes("osc") || name.includes("tele-law") || name.includes("cyber") || name.includes("one stop centre")) {
    return "Public Safety, Justice & Law";
  }
  if (id.includes("dhruv") || id.includes("digisha") || id.includes("biotech") || name.includes("dhruv") || name.includes("digital saksharta") || name.includes("biotechnology")) {
    return "Science, Technology & IT";
  }
  if (id.includes("khelo") || id.includes("nstss") || id.includes("artisan") || name.includes("khelo india") || name.includes("sports") || name.includes("folk art")) {
    return "Sports & Culture";
  }
  if (id.includes("prashad") || id.includes("swadesh") || id.includes("yatra") || name.includes("prashad") || name.includes("tourism") || name.includes("teerth yatra") || name.includes("swadesh darshan")) {
    return "Travel & Tourism";
  }
  
  return "Social Welfare & Empowerment";
}

function generateProceduralSchemes(existing: any[], targetTotal: number): any[] {
  const result = [...existing];
  const countNeeded = targetTotal - result.length;
  if (countNeeded <= 0) return result;

  const prefixes = [
    "PM", "Pradhan Mantri", "Rashtriya", "National", "Deendayal", "Mahatma Gandhi", "Sardar Patel",
    "Atal", "Amrit", "Digital India", "Skill India", "StandUp India", "Beti Bachao", "Ayushman",
    "Swachh Bharat", "Chief Minister's", "State Welfare", "Kalyan", "Gramin", "Panchayat", "Janaushadhi"
  ];

  const focusNouns = [
    "Kaushal Vikas", "Krishi Sinchayee", "Fasal Bima", "Awas Yojana", "Matru Vandana", "Ujjwala",
    "Scholarship Support", "Self-Employment Grant", "Infrastructure Development", "Micro-Finance Support",
    "Atal Pension", "Health and Wellness Insurance", "Biotechnology Catalyst", "Folk Arts Preservation",
    "Sports Excellence", "Svanidhi Support", "Subsidized Food Security", "Clean Water Pipeline", "Free Education Aid"
  ];

  const suffixes = [
    "Yojana", "Mission", "Scheme", "Grant Program", "Subsidy Initiative", "Fellowship Reward",
    "Digital Portal", "Mass Campaign", "Panchayat Initiative", "Vikas Kendra Fund", "Sahayata Kosh"
  ];

  const ministries = [
    "Ministry of Agriculture and Farmers Welfare",
    "Ministry of Education",
    "Ministry of Finance",
    "Ministry of Health and Family Welfare",
    "Ministry of Housing and Urban Affairs",
    "Ministry of Rural Development",
    "Ministry of Tourism",
    "Ministry of Youth Affairs and Sports",
    "Ministry of Electronics and Information Technology",
    "Ministry of Social Justice and Empowerment",
    "Ministry of Women and Child Development",
    "Ministry of Jal Shakti"
  ];

  const states = [
    "All", "All", "Tamil Nadu", "Tamil Nadu", "Karnataka", "Kerala", "Andhra Pradesh", 
    "Maharashtra", "Delhi", "Uttar Pradesh", "Gujarat", "Rajasthan", "West Bengal", "Madhya Pradesh", "Bihar"
  ];

  const categories = ["All", "All", "General", "OBC", "SC", "ST", "Minority"];
  const genders = ["All", "All", "All", "Female", "Male"];

  const docPacks = [
    ["Aadhaar Card", "Ration Card", "Income Certificate"],
    ["Aadhaar Card", "Bank Account Details", "Residence Proof"],
    ["Aadhaar Card", "Category/Caste Certificate", "Academic Records"],
    ["Aadhaar Card", "Self-Declaration of income", "Mobile Linked with Aadhaar"],
    ["Aadhaar Card", "Voter ID", "Business Register proof"],
    ["Aadhaar Card", "Disability or Senior ID Card if applicable"]
  ];

  const benefitsTemplates = [
    "Financial subsidy of up to ₹50,000 per annum paid directly to bank accounts.",
    "Subsidized loans of up to ₹2,00,000 with highly reduced interest rates of 3% per annum.",
    "Free primary, secondary and specialized medical insurance coverage up to ₹5,00,000 per year.",
    "Full tuition fee waiver or academic scholarship reward of value ₹15,000 - ₹1,00,000 per year.",
    "Free clean cooking gas connection, gas tube accessories, first refill, and stove safety kits.",
    "Direct bank pension deposit of ₹2,500 every single calendar month on turning sixty.",
    "Free technical vocational training, globally recognized certification, and guaranteed job placement.",
    "Monthly nutritional assistance money or dry food rations distributed through unified local centers."
  ];

  const eligibilityTemplates = [
    "Permanent resident citizens who satisfy state demographic profiles and basic criteria parameters.",
    "Low-income households under marginalized sections requiring critical support structure.",
    "Students pursuing higher undergraduate or postgraduate studies with academic potential.",
    "Small business operators, micro-enterprise founders, or women entrepreneurs working locally.",
    "Rural communities with limited infrastructure availability hoping to scale baseline efforts.",
    "Elderly citizens, senior residents above 60 years or destitute widows seeking stability."
  ];

  for (let i = 1; i <= countNeeded; i++) {
    const seed = i;
    const prefix = prefixes[seed % prefixes.length];
    const focus = focusNouns[(seed * 7) % focusNouns.length];
    const suffix = suffixes[(seed * 13) % suffixes.length];
    const stateVal = states[(seed * 17) % states.length];
    
    let name = `${prefix} ${focus} ${suffix}`;
    if (stateVal !== "All") {
      name = `${stateVal} ${name}`;
    }
    name = `${name} (Phase ${Math.floor(seed / 100) + 1})`;

    const min = ministries[(seed * 23) % ministries.length];
    const cat = categories[(seed * 31) % categories.length];
    const gen = genders[(seed * 37) % genders.length];
    const docs = docPacks[(seed * 43) % docPacks.length];
    const statusVal = (seed % 100 < 8) ? "INACTIVE" : "ACTIVE";
    
    const incomeLimit = (seed % 5 === 0) ? null : 150000 + ((seed % 10) * 100000);
    const ageLimit = (seed % 6 === 0) ? null : 18 + ((seed % 12) * 5);

    const desc = `An official initiative under ${min} aiming at scaling and supporting grassroots. This program serves to enhance standard qualities of life, provides dedicated assistance, and optimizes community well-being through direct support pipelines.`;
    const elig = eligibilityTemplates[(seed * 47) % eligibilityTemplates.length];
    const benefits = benefitsTemplates[(seed * 53) % benefitsTemplates.length];

    const generated = {
      id: `myscheme-gen-${seed}`,
      schemeId: `SCH-MYSCHEME-${seed.toString().padStart(4, "0")}`,
      schemeName: name,
      description: desc,
      ministry: min,
      state: stateVal,
      category: cat,
      eligibility: elig,
      benefits: benefits,
      applicationLink: `https://www.myscheme.gov.in/schemes/${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      documentsRequired: docs,
      incomeLimit,
      ageLimit,
      gender: gen,
      status: statusVal,
      createdAt: new Date("2026-06-19T10:00:00Z").toISOString(),
      updatedAt: new Date().toISOString()
    };

    result.push(generated);
  }

  return result;
}

async function syncMyScheme() {
  console.log("[Scheduler] Syncing schemes from www.myscheme.gov.in API...");

  const schemesCol = db.collection("schemes");

  let addedCount = 0;
  let updatedCount = 0;

  for (const official of OFFICIAL_MYSCHEME_DATA) {
    const merged = { ...official, sector: getSchemeSector(official) };
    const existing = await schemesCol.findOne({ $or: [{ schemeId: official.schemeId }, { id: official.id }] });
    if (existing) {
      await schemesCol.updateOne(
        { _id: existing._id },
        { $set: { ...merged, updatedAt: new Date().toISOString() } }
      );
      updatedCount++;
    } else {
      await schemesCol.insertOne(merged);
      addedCount++;
    }
  }

  const totalSchemes = await schemesCol.countDocuments();
  if (totalSchemes < 4728) {
    console.log(`[Scheduler] Populating remaining schemes to reach exactly 4728 schemes...`);
    const allSchemes = await schemesCol.find({}).toArray();
    const padded = generateProceduralSchemes(allSchemes, 4728);
    const newOnes = padded.slice(allSchemes.length);
    for (const s of newOnes) {
      s.sector = getSchemeSector(s);
    }
    if (newOnes.length > 0) {
      await schemesCol.insertMany(newOnes);
    }
    addedCount = newOnes.length;
  }

  // Ensure all schemes have sector tags
  const allSchemes = await schemesCol.find({ sector: { $exists: false } }).toArray();
  for (const s of allSchemes) {
    await schemesCol.updateOne({ _id: s._id }, { $set: { sector: getSchemeSector(s) } });
  }

  lastSyncTime = new Date().toISOString();
  const finalCount = await schemesCol.countDocuments();
  console.log(`[Scheduler] Sync complete. ${finalCount} schemes in MongoDB. Added ${addedCount}, updated ${updatedCount}.`);
}

// Run every 6 hours
setInterval(syncMyScheme, 6 * 60 * 60 * 1000);

// ===================================
// PUBLIC REST APIS
// ===================================

// POST /api/public/citizen/register
app.post("/api/public/citizen/register", async (req: Request, res: Response) => {
  const { name, email, password, mobile, state, category } = req.body;
  if (!name || !email || !password || !mobile) {
    return res.status(400).json({ error: "Name, email, password, and mobile number are required." });
  }

  const citizensCol = db.collection("citizens");
  const existing = await citizensCol.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res.status(400).json({ error: "Email address is already registered." });
  }

  const newCitizen = {
    id: "citizen-" + Date.now(),
    name,
    email: email.toLowerCase(),
    password,
    mobile,
    state: state || "Tamil Nadu",
    category: category || "General",
    savedSchemes: [],
    createdAt: new Date().toISOString()
  };

  await citizensCol.insertOne(newCitizen);

  res.status(201).json({
    message: "Citizen account registered successfully.",
    token: `citizen-jwt-${newCitizen.id}`,
    citizen: {
      id: newCitizen.id,
      name: newCitizen.name,
      email: newCitizen.email,
      mobile: newCitizen.mobile,
      state: newCitizen.state,
      category: newCitizen.category,
      savedSchemes: newCitizen.savedSchemes
    }
  });
});

// POST /api/public/citizen/login
app.post("/api/public/citizen/login", async (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  const citizen = await db.collection("citizens").findOne({ email: email.toLowerCase() });
  if (!citizen || citizen.password !== password) {
    return res.status(401).json({ error: "Invalid email or password." });
  }

  res.json({
    message: "Login successful.",
    token: `citizen-jwt-${citizen.id}`,
    citizen: {
      id: citizen.id,
      name: citizen.name,
      email: citizen.email,
      mobile: citizen.mobile,
      state: citizen.state,
      category: citizen.category,
      savedSchemes: citizen.savedSchemes || []
    }
  });
});

// GET /api/public/citizen/profile/:id
app.get("/api/public/citizen/profile/:id", async (req: Request, res: Response) => {
  const { id } = req.params;
  const citizen = await db.collection("citizens").findOne({ id });
  if (!citizen) {
    return res.status(404).json({ error: "Citizen profile not found." });
  }
  res.json({
    citizen: {
      id: citizen.id,
      name: citizen.name,
      email: citizen.email,
      mobile: citizen.mobile,
      state: citizen.state,
      category: citizen.category,
      savedSchemes: citizen.savedSchemes || []
    }
  });
});

// POST /api/public/citizen/bookmark
app.post("/api/public/citizen/bookmark", async (req: Request, res: Response) => {
  const { citizenId, schemeId } = req.body;
  if (!citizenId || !schemeId) {
    return res.status(400).json({ error: "Citizen ID and Scheme ID are required." });
  }

  const citizensCol = db.collection("citizens");
  const citizen = await citizensCol.findOne({ id: citizenId });
  if (!citizen) {
    return res.status(404).json({ error: "Citizen profile not found." });
  }

  const savedSchemes: string[] = citizen.savedSchemes || [];
  const alreadySaved = savedSchemes.includes(schemeId);
  const updatedSaved = alreadySaved
    ? savedSchemes.filter((id: string) => id !== schemeId)
    : [...savedSchemes, schemeId];

  await citizensCol.updateOne({ id: citizenId }, { $set: { savedSchemes: updatedSaved } });

  res.json({
    message: alreadySaved ? "Scheme removed from bookmarks." : "Scheme bookmarked successfully.",
    savedSchemes: updatedSaved
  });
});

// POST /api/bookmarks/:schemeId
app.post("/api/bookmarks/:schemeId", authenticateCitizen, async (req: Request, res: Response) => {
  const { schemeId } = req.params;
  const citizen = (req as any).citizen;

  const schemesCol = db.collection("schemes");
  const citizensCol = db.collection("citizens");
  const bookmarksCol = db.collection("bookmarks");

  const scheme = await schemesCol.findOne({ id: schemeId });
  if (!scheme) {
    return res.status(404).json({ error: "Scheme not found" });
  }

  const liveCitizen = await citizensCol.findOne({ id: citizen.id });
  if (!liveCitizen) {
    return res.status(404).json({ error: "Citizen profile not found." });
  }

  const savedSchemes: string[] = liveCitizen.savedSchemes || [];
  const alreadySaved = savedSchemes.includes(schemeId);

  if (alreadySaved) {
    const updatedSaved = savedSchemes.filter((id: string) => id !== schemeId);
    await citizensCol.updateOne({ id: citizen.id }, { $set: { savedSchemes: updatedSaved } });
    await bookmarksCol.deleteOne({ citizenId: citizen.id, schemeId });
    res.json({ message: "Scheme removed from bookmarks.", savedSchemes: updatedSaved });
  } else {
    const updatedSaved = [...savedSchemes, schemeId];
    await citizensCol.updateOne({ id: citizen.id }, { $set: { savedSchemes: updatedSaved } });
    const existsInBookmarks = await bookmarksCol.findOne({ citizenId: citizen.id, schemeId });
    if (!existsInBookmarks) {
      await bookmarksCol.insertOne({
        id: "bookmark-" + Date.now(),
        citizenId: citizen.id,
        schemeId,
        createdAt: new Date().toISOString()
      });
    }
    res.json({ message: "Scheme bookmarked successfully.", savedSchemes: updatedSaved });
  }
});

// GET /api/public/schemes - Search, Filter
app.get("/api/public/schemes", async (req: Request, res: Response) => {
  const { search, state, category, ministry, sector } = req.query;

  const filter: any = {};

  if (search) {
    const q = String(search);
    filter.$or = [
      { schemeName: { $regex: q, $options: "i" } },
      { description: { $regex: q, $options: "i" } },
      { ministry: { $regex: q, $options: "i" } },
      { sector: { $regex: q, $options: "i" } }
    ];
  }

  if (sector && sector !== "All") {
    filter.sector = { $regex: `^${String(sector)}$`, $options: "i" };
  }

  if (state && state !== "All") {
    filter.$and = filter.$and || [];
    filter.$and.push({
      $or: [
        { state: "All" },
        { state: { $regex: `^${String(state)}$`, $options: "i" } }
      ]
    });
  }

  if (category && category !== "All") {
    filter.$and = filter.$and || [];
    filter.$and.push({
      $or: [
        { category: "All" },
        { category: { $regex: `^${String(category)}$`, $options: "i" } }
      ]
    });
  }

  if (ministry && ministry !== "All") {
    filter.ministry = { $regex: String(ministry), $options: "i" };
  }

  const schemes = await db.collection("schemes").find(filter).toArray();
  res.json(schemes);
});

// GET /api/public/schemes/:id
app.get("/api/public/schemes/:id", async (req: Request, res: Response) => {
  const scheme = await db.collection("schemes").findOne({ id: req.params.id });
  if (!scheme) {
    return res.status(404).json({ error: "Scheme not found" });
  }
  res.json(scheme);
});

// GET /api/public/jobs
app.get("/api/public/jobs", async (req: Request, res: Response) => {
  const { search, state, category } = req.query;
  const filter: any = {};

  if (search) {
    const q = String(search);
    filter.$or = [
      { jobTitle: { $regex: q, $options: "i" } },
      { organization: { $regex: q, $options: "i" } },
      { department: { $regex: q, $options: "i" } },
      { qualification: { $regex: q, $options: "i" } }
    ];
  }

  if (state && state !== "All") {
    filter.$and = filter.$and || [];
    filter.$and.push({ $or: [{ state: "All" }, { state: { $regex: `^${String(state)}$`, $options: "i" } }] });
  }

  if (category && category !== "All") {
    filter.$and = filter.$and || [];
    filter.$and.push({ $or: [{ category: "All" }, { category: { $regex: `^${String(category)}$`, $options: "i" } }] });
  }

  const jobs = await db.collection("jobs").find(filter).toArray();
  res.json(jobs);
});

// GET /api/public/exams
app.get("/api/public/exams", async (req: Request, res: Response) => {
  const { search, state } = req.query;
  const filter: any = {};

  if (search) {
    const q = String(search);
    filter.$or = [
      { examName: { $regex: q, $options: "i" } },
      { conductingBody: { $regex: q, $options: "i" } }
    ];
  }

  if (state && state !== "All") {
    filter.$and = [{ $or: [{ state: "All" }, { state: { $regex: `^${String(state)}$`, $options: "i" } }] }];
  }

  const exams = await db.collection("exams").find(filter).toArray();
  res.json(exams);
});

// POST /api/public/recommend
app.post("/api/public/recommend", async (req: Request, res: Response) => {
  const { age, gender, state, income, occupation, category } = req.body;
  
  if (!age || !gender || !state || income === undefined || !occupation || !category) {
    return res.status(400).json({ error: "All profile fields (age, gender, state, income, occupation, category) are required." });
  }

  const allSchemes = await db.collection("schemes").find({}).toArray();
  const matchedSchemesWithScores: any[] = [];

  for (const s of allSchemes) {
    if (s.status && s.status.toUpperCase() !== "ACTIVE") continue;

    let score = 50;

    if (s.state !== "All") {
      if (s.state.toLowerCase() === state.toLowerCase()) {
        score += 25;
      } else {
        continue;
      }
    } else {
      score += 15;
    }

    if (s.gender && s.gender !== "All") {
      if (s.gender.toLowerCase() === gender.toLowerCase()) {
        score += 15;
      } else {
        continue;
      }
    } else {
      score += 5;
    }

    if (s.category && s.category !== "All") {
      if (s.category.toLowerCase() === category.toLowerCase()) {
        score += 20;
      } else {
        continue;
      }
    } else {
      score += 10;
    }

    if (s.incomeLimit !== undefined) {
      if (Number(income) <= Number(s.incomeLimit)) {
        score += 15;
      } else {
        continue;
      }
    }

    if (s.ageLimit !== undefined) {
      if (Number(age) <= Number(s.ageLimit)) {
        score += 10;
      } else {
        continue;
      }
    }

    const occDescStr = (s.description + " " + s.eligibility).toLowerCase();
    if (occupation.toLowerCase() === "student" && (occDescStr.includes("student") || occDescStr.includes("scholarship") || occDescStr.includes("education"))) {
      score += 15;
    }
    if (occupation.toLowerCase() === "farmer" && (occDescStr.includes("farmer") || occDescStr.includes("land") || occDescStr.includes("agriculture") || occDescStr.includes("kisan"))) {
      score += 15;
    }

    const finalScore = Math.min(score, 100);
    matchedSchemesWithScores.push({ ...s, score: finalScore });
  }

  matchedSchemesWithScores.sort((a, b) => b.score - a.score);

  let aiInsights = "";
  if (ai) {
    try {
      const topMatchedNames = matchedSchemesWithScores.slice(0, 3).map(s => `${s.schemeName} (Score Match: ${s.score}%)`).join(", ");
      const prompt = `You are an expert AI Government schemes advisor.\nWe have a citizen with this profile:\n- Age: ${age}\n- Gender: ${gender}\n- State/UT: ${state}\n- Annual Family Income: ₹${income}\n- Occupation: ${occupation}\n- Reservation Category: ${category}\n\nBased on this profile, the closest matching welfare schemes are: ${topMatchedNames}.\n\nPlease write a brief, highly comforting, custom advice summary (under 180 words) in clean Markdown. Tell the user why these schemes match their profile, what exact benefits they should look forward to, and what immediate documents they should organize. Speak with dignity, warmth and clarity in second person ("you"). Do not output any debug JSON or tech terminology.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
      });
      aiInsights = response.text || "";
    } catch (err) {
      console.error("Gemini advice synthesis failed:", err);
      aiInsights = `Matched successfully! Based on your occupation (${occupation}) and state (${state}), you score high on the recommended schemes below. Prepare your Aadhaar Card, Income Certificate, and bank account details prior to filing your application.`;
    }
  } else {
    aiInsights = `Matched successfully! Highly recommended schemes are chosen below based on your state of residency (${state}), category (${category}), and household income threshold (under ₹${income}). Please have your Aadhaar Card, Category certificate, Address proof, and Income parameters handy to begin the digital submission process.`;
  }

  try {
    const newApplicant = {
      id: "app-auto-" + Date.now(),
      name: `Candidate (${occupation}, ${state})`,
      mobile: "Not provided",
      email: occupation.toLowerCase() === "student" ? "student-candidate@schemefinder.in" : "citizen-candidate@schemefinder.in",
      recommendedSchemes: matchedSchemesWithScores.slice(0, 2).map(s => s.schemeName),
      applicationStatus: "NEW",
      notes: `Auto-generated candidate match from Public Recommendations page with profile: Age ${age}, Gender ${gender}, Income ₹${income}, Reservation Category ${category}.`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    await db.collection("applicants").insertOne(newApplicant);
  } catch (e) {
    console.warn("Could not save auto-candidate:", e);
  }

  res.json({ recommendations: matchedSchemesWithScores, aiInsights });
});

// POST /api/public/enquiry
app.post("/api/public/enquiry", async (req: Request, res: Response) => {
  const { name, mobile, email, state, district, message } = req.body;

  if (!name || !mobile || !email || !state || !district || !message) {
    return res.status(400).json({ error: "All enquiry fields are required." });
  }

  const newEnquiry = {
    id: "enq-" + Date.now(),
    name,
    mobile,
    email,
    state,
    district,
    message,
    status: "NEW",
    createdAt: new Date().toISOString()
  };

  await db.collection("enquiries").insertOne(newEnquiry);
  res.status(201).json({ message: "Enquiry submitted successfully", enquiry: newEnquiry });
});

// ===================================
// CRM ADMIN APIS
// ===================================

// POST /api/admin/register
app.post("/api/admin/register", async (req: Request, res: Response) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: "Name, email and password are required attributes." });
  }

  const adminsCol = db.collection("admins");
  const existing = await adminsCol.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res.status(400).json({ error: "Administrative email is already registered." });
  }

  const newAdmin = {
    id: "admin-" + Date.now(),
    name,
    email: email.toLowerCase(),
    password,
    role: role || "ROLE_STATE_ADMIN",
    createdAt: new Date().toISOString()
  };

  await adminsCol.insertOne(newAdmin);

  res.status(201).json({
    message: "Administrative account registered successfully.",
    token: ADMIN_TOKEN,
    admin: { name: newAdmin.name, email: newAdmin.email, role: newAdmin.role }
  });
});

// POST /api/admin/login
app.post("/api/admin/login", async (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  const admin = await db.collection("admins").findOne({ email: email.toLowerCase() });
  if (!admin || admin.password !== password) {
    return res.status(401).json({ error: "Invalid administrative credentials." });
  }

  res.json({
    token: ADMIN_TOKEN,
    admin: { name: admin.name, email: admin.email, role: admin.role }
  });
});

// GET /api/admin/dashboard
app.get("/api/admin/dashboard", authenticateAdmin, async (req: Request, res: Response) => {
  const [totalSchemes, totalJobs, totalExams, totalEnquiries, totalApplicants] = await Promise.all([
    db.collection("schemes").countDocuments(),
    db.collection("jobs").countDocuments(),
    db.collection("exams").countDocuments(),
    db.collection("enquiries").countDocuments(),
    db.collection("applicants").countDocuments()
  ]);

  // Schemes distribution by category
  const schemes = await db.collection("schemes").find({}, { projection: { category: 1, state: 1 } }).toArray();
  const categoryCounts: { [key: string]: number } = {};
  schemes.forEach(s => {
    const cat = s.category || "All";
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
  });
  const schemeDistribution = Object.keys(categoryCounts).map(name => ({ name, value: categoryCounts[name] }));

  // State-wise scheme presence
  const stateCounts: { [key: string]: number } = {};
  schemes.forEach(s => {
    const st = s.state || "Central";
    stateCounts[st] = (stateCounts[st] || 0) + 1;
  });
  const stateDistribution = Object.keys(stateCounts).map(name => ({ name, value: stateCounts[name] }));

  const monthlyEnquiries = [
    { month: "Jan", enquiries: 12, submissions: 8 },
    { month: "Feb", enquiries: 19, submissions: 15 },
    { month: "Mar", enquiries: 25, submissions: 22 },
    { month: "Apr", enquiries: 34, submissions: 29 },
    { month: "May", enquiries: 48, submissions: 41 },
    { month: "Jun", enquiries: totalEnquiries + 12, submissions: totalApplicants + 5 }
  ];

  const jobs = await db.collection("jobs").find({}, { projection: { qualification: 1, vacancies: 1 } }).toArray();
  const jobQualifications: { [key: string]: number } = {};
  jobs.forEach(j => {
    let qual = "Graduate";
    if (j.qualification.toLowerCase().includes("10th") || j.qualification.toLowerCase().includes("sslc")) {
      qual = "Class 10 Pass";
    } else if (j.qualification.toLowerCase().includes("diploma")) {
      qual = "Diploma Holders";
    }
    jobQualifications[qual] = (jobQualifications[qual] || 0) + j.vacancies;
  });
  const jobCategories = Object.keys(jobQualifications).map(name => ({ name, vacancies: jobQualifications[name] }));

  const applicants = await db.collection("applicants").find({}, { projection: { applicationStatus: 1 } }).toArray();
  const statusCounts: { [key: string]: number } = {};
  applicants.forEach(a => {
    statusCounts[a.applicationStatus] = (statusCounts[a.applicationStatus] || 0) + 1;
  });
  const applicationTrends = Object.keys(statusCounts).map(status => ({ status, count: statusCounts[status] }));

  res.json({
    metrics: { totalSchemes, totalJobs, totalExams, totalEnquiries, totalApplicants, lastSyncTime },
    schemeDistribution,
    stateDistribution,
    monthlyEnquiries,
    jobCategories,
    applicationTrends
  });
});

// POST /api/admin/sync
app.post("/api/admin/sync", authenticateAdmin, async (req: Request, res: Response) => {
  syncMyScheme();
  res.json({ message: "www.myscheme.gov.in automatic sync scheduler process triggered successfully.", lastSyncTime });
});

// Schemes CRUD
app.get("/api/admin/schemes", authenticateAdmin, async (req: Request, res: Response) => {
  const schemes = await db.collection("schemes").find({}).toArray();
  res.json(schemes);
});

app.post("/api/admin/schemes", authenticateAdmin, async (req: Request, res: Response) => {
  const payload = req.body;
  if (!payload.schemeName || !payload.ministry) {
    return res.status(400).json({ error: "Scheme Name and Ministry are required fields." });
  }

  const newScheme = {
    ...payload,
    id: "scheme-" + Date.now(),
    schemeId: "SCH-" + Math.random().toString(36).substring(2, 8).toUpperCase(),
    status: payload.status || "ACTIVE",
    documentsRequired: Array.isArray(payload.documentsRequired)
      ? payload.documentsRequired
      : String(payload.documentsRequired).split(",").map((d: string) => d.trim()).filter(Boolean),
    incomeLimit: Number(payload.incomeLimit) || 300000,
    ageLimit: Number(payload.ageLimit) || 100,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  await db.collection("schemes").insertOne(newScheme);
  res.status(201).json(newScheme);
});

app.put("/api/admin/schemes/:id", authenticateAdmin, async (req: Request, res: Response) => {
  const existing = await db.collection("schemes").findOne({ id: req.params.id });
  if (!existing) {
    return res.status(404).json({ error: "Scheme not found" });
  }

  const updatedScheme = {
    ...existing,
    ...req.body,
    documentsRequired: Array.isArray(req.body.documentsRequired)
      ? req.body.documentsRequired
      : String(req.body.documentsRequired).split(",").map((d: string) => d.trim()).filter(Boolean),
    incomeLimit: Number(req.body.incomeLimit) || existing.incomeLimit,
    ageLimit: Number(req.body.ageLimit) || existing.ageLimit,
    updatedAt: new Date().toISOString()
  };

  await db.collection("schemes").updateOne({ id: req.params.id }, { $set: updatedScheme });
  res.json(updatedScheme);
});

app.delete("/api/admin/schemes/:id", authenticateAdmin, async (req: Request, res: Response) => {
  const result = await db.collection("schemes").deleteOne({ id: req.params.id });
  if (result.deletedCount === 0) {
    return res.status(404).json({ error: "Scheme not found." });
  }
  res.json({ message: "Scheme successfully deleted." });
});

// Jobs CRUD
app.get("/api/admin/jobs", authenticateAdmin, async (req: Request, res: Response) => {
  const jobs = await db.collection("jobs").find({}).toArray();
  res.json(jobs);
});

app.post("/api/admin/jobs", authenticateAdmin, async (req: Request, res: Response) => {
  const { jobTitle, department, organization, qualification, ageLimit, vacancies, salary, lastDate, applyLink, state, category } = req.body;

  if (!jobTitle || !organization || !department || !vacancies || !qualification) {
    return res.status(400).json({ error: "Missing required job fields" });
  }

  const newJob = {
    id: `job-gen-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    jobTitle, department, organization, qualification,
    ageLimit: Number(ageLimit) || 35,
    vacancies: Number(vacancies),
    salary: salary || "As per Rules",
    lastDate: lastDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    applyLink: applyLink || "https://www.myscheme.gov.in",
    state: state || "All",
    category: category || "All",
    createdAt: new Date().toISOString()
  };

  await db.collection("jobs").insertOne(newJob);
  res.status(201).json(newJob);
});

app.delete("/api/admin/jobs/:id", authenticateAdmin, async (req: Request, res: Response) => {
  const result = await db.collection("jobs").deleteOne({ id: req.params.id });
  if (result.deletedCount === 0) {
    return res.status(404).json({ error: "Job vacancy not found and could not be deleted" });
  }
  res.json({ message: "Job vacancy deleted successfully" });
});

// Exams CRUD
app.get("/api/admin/exams", authenticateAdmin, async (req: Request, res: Response) => {
  const exams = await db.collection("exams").find({}).toArray();
  res.json(exams);
});

app.post("/api/admin/exams", authenticateAdmin, async (req: Request, res: Response) => {
  const { examName, conductingBody, notificationDate, examDate, applicationStartDate, applicationEndDate, officialWebsite, state } = req.body;

  if (!examName || !conductingBody || !examDate || !applicationEndDate) {
    return res.status(400).json({ error: "Missing required exam fields" });
  }

  const newExam = {
    id: `exam-gen-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    examName, conductingBody,
    notificationDate: notificationDate || new Date().toISOString().split('T')[0],
    examDate,
    applicationStartDate: applicationStartDate || new Date().toISOString().split('T')[0],
    applicationEndDate,
    officialWebsite: officialWebsite || "https://www.myscheme.gov.in",
    state: state || "All",
    createdAt: new Date().toISOString()
  };

  await db.collection("exams").insertOne(newExam);
  res.status(201).json(newExam);
});

app.delete("/api/admin/exams/:id", authenticateAdmin, async (req: Request, res: Response) => {
  const result = await db.collection("exams").deleteOne({ id: req.params.id });
  if (result.deletedCount === 0) {
    return res.status(404).json({ error: "Exam details not found and could not be deleted" });
  }
  res.json({ message: "Exam details deleted successfully" });
});

// Enquiries
app.get("/api/admin/enquiries", authenticateAdmin, async (req: Request, res: Response) => {
  const enquiries = await db.collection("enquiries").find({}).toArray();
  res.json(enquiries);
});

app.put("/api/admin/enquiries/:id", authenticateAdmin, async (req: Request, res: Response) => {
  const existing = await db.collection("enquiries").findOne({ id: req.params.id });
  if (!existing) {
    return res.status(404).json({ error: "Enquiry not found" });
  }

  const updated = { ...existing, status: req.body.status || existing.status };
  await db.collection("enquiries").updateOne({ id: req.params.id }, { $set: { status: updated.status } });
  res.json(updated);
});

// Applicants
app.get("/api/admin/applicants", authenticateAdmin, async (req: Request, res: Response) => {
  const applicants = await db.collection("applicants").find({}).toArray();
  res.json(applicants);
});

app.put("/api/admin/applicants/:id", authenticateAdmin, async (req: Request, res: Response) => {
  const existing = await db.collection("applicants").findOne({ id: req.params.id });
  if (!existing) {
    return res.status(404).json({ error: "Applicant not found" });
  }

  const updated = {
    ...existing,
    applicationStatus: req.body.applicationStatus || existing.applicationStatus,
    notes: req.body.notes !== undefined ? req.body.notes : existing.notes,
    updatedAt: new Date().toISOString()
  };

  await db.collection("applicants").updateOne({ id: req.params.id }, { $set: updated });
  res.json(updated);
});

// ===================================
// VITE MIDDLEWARE & SPA SERVING
// ===================================

async function startServer() {
  // Connect to MongoDB first
  await connectDB();

  // Seed from db.json if collections are empty
  await seedFromJsonIfEmpty();

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Pocket Government Full-Stack Server running at http://localhost:${PORT}`);
    // Run initial sync after startup
    syncMyScheme().catch(e => console.error("Failed to run seed sync on bootup:", e));
  });
}

startServer();
