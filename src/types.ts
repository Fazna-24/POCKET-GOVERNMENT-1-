export interface Scheme {
  id: string;
  schemeId: string;
  schemeName: string;
  description: string;
  ministry: string;
  state: string;
  category: string;
  sector?: string; // Unified official sector category
  eligibility: string;
  benefits: string;
  applicationLink: string;
  documentsRequired: string[];
  incomeLimit: number;
  ageLimit: number;
  gender: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  score?: number; // Optional local matched rating
}

export interface Job {
  id: string;
  jobTitle: string;
  department: string;
  organization: string;
  qualification: string;
  ageLimit: number;
  vacancies: number;
  salary: string;
  lastDate: string;
  applyLink: string;
  state: string;
  category: string;
  createdAt: string;
}

export interface Exam {
  id: string;
  examName: string;
  conductingBody: string;
  notificationDate: string;
  examDate: string;
  applicationStartDate: string;
  applicationEndDate: string;
  officialWebsite: string;
  state: string;
  createdAt: string;
}

export interface Enquiry {
  id: string;
  name: string;
  mobile: string;
  email: string;
  state: string;
  district: string;
  message: string;
  status: 'NEW' | 'CONTACTED' | 'IN_PROGRESS' | 'CLOSED';
  createdAt: string;
}

export interface Applicant {
  id: string;
  name: string;
  mobile: string;
  email: string;
  recommendedSchemes: string[];
  applicationStatus: 'NEW' | 'DOCUMENT_PENDING' | 'APPLIED' | 'APPROVED' | 'REJECTED';
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUser {
  name: string;
  email: string;
  role: string;
}

export const INDIAN_STATES = [
  "All",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Delhi",
  "Puducherry"
];

export const RESERVATION_CATEGORIES = [
  "All",
  "General",
  "OBC",
  "SC",
  "ST",
  "PWD",
  "EWS"
];

export const MINISTRIES_LIST = [
  "All",
  "Ministry of Agriculture and Farmers Welfare",
  "Ministry of Rural Development",
  "Ministry of Social Justice and Empowerment",
  "Ministry of Education",
  "Ministry of Women and Child Development",
  "Ministry of Finance",
  "Department of Social Welfare, TN"
];

export interface MySchemeCategory {
  name: string;
  count: number;
  iconName: string;
  description: string;
  subcategories: string[];
  popularSchemes: string[];
}

export const MYSCHEME_CATEGORIES: MySchemeCategory[] = [
  {
    name: "Education & Learning",
    count: 1120,
    iconName: "GraduationCap",
    description: "Scholarships, fellowships, educational loans, books subsidies, and student welfare initiatives from primary to postgraduate/doctoral studies.",
    subcategories: ["Pre-Matric Scholarships", "Post-Matric Scholarships", "Research Fellowships", "Overseas Education Grunts"],
    popularSchemes: ["National Means-cum-Merit Scholarship Scheme", "Central Sector Scheme of Scholarship for College and University Students", "Pragati Scholarship Scheme for Girl Students"]
  },
  {
    name: "Social Welfare & Empowerment",
    count: 918,
    iconName: "Users",
    description: "Direct benefits, pensions, assistance for senior citizens, widows, transgender individuals, and marginalized communities.",
    subcategories: ["Old Age Pension", "Widow Pension Scheme", "Disability Subsidy", "Transgender Support Services"],
    popularSchemes: ["Indira Gandhi National Old Age Pension Scheme (IGNOAPS)", "National Scheduled Castes Finance & Development Support", "SMILE (Support for Marginalized Individuals for Livelihood & Enterprise)"]
  },
  {
    name: "Agriculture, Rural & Environment",
    count: 812,
    iconName: "Sprout",
    description: "Farming subsidies, fertilizer assistance, crop insurance, irrigation equipment grants, rural employment guarantees.",
    subcategories: ["Direct Income Support", "Crop Insurance", "Farm Mechanization", "Minor Irrigation Support"],
    popularSchemes: ["PM Kisan Samman Nidhi (PM-KISAN)", "Pradhan Mantri Fasal Bima Yojana (PMFBY)", "Pradhan Mantri Krishi Sinchayee Yojana (PMKSY)"]
  },
  {
    name: "Banking, Financial Services & Insurance",
    count: 440,
    iconName: "Landmark",
    description: "Micro-insurance, zero-balance savings bank accounts, low-interest social credit, and premium pension schemes.",
    subcategories: ["Social Insurance", "Micro Finance Loans", "Pension Schemes", "Credit Guarantee Funds"],
    popularSchemes: ["Pradhan Mantri Jan Dhan Yojana (PMJDY)", "Pradhan Mantri Suraksha Bima Yojana (PMSBY)", "Atal Pension Yojana (APY)"]
  },
  {
    name: "Business & Self-Employment",
    count: 415,
    iconName: "Briefcase",
    description: "Collateral-free loans, startup incubation grants, MSME incentives, street vendor working capital loans.",
    subcategories: ["Startup Seed Capital", "Mudra Collateral-free Loans", "Vendor Working Capital", "MSME Subsidy Registry"],
    popularSchemes: ["Pradhan Mantri Mudra Yojana (PMMY)", "PM Street Vendor’s AtmaNirbhar Nidhi (PM SVANidhi)", "Stand-Up India Scheme"]
  },
  {
    name: "Employment, Skills & Livelihood",
    count: 318,
    iconName: "Award",
    description: "Skills development programs, free vocational trainings, placement-linked career workshops, rural self-employment.",
    subcategories: ["Vocational Skill Training", "Livelihood Assistance", "Apprenticeship Registry", "Self Employment Workshops"],
    popularSchemes: ["Pradhan Mantri Kaushal Vikas Yojana (PMKVY)", "Deen Dayal Upadhyaya Grameen Kaushalya Yojana (DDU-GKY)", "National Apprenticeship Promotion Scheme (NAPS)"]
  },
  {
    name: "Health & Wellness",
    count: 242,
    iconName: "Heart",
    description: "Universal cashless health insurance covers, free local healthcare clinics, institutional maternity benefit schemes.",
    subcategories: ["Cashless Medical Cover", "Maternal Benefit Support", "Subsidized Pharmacies", "Critical Illness Assistance"],
    popularSchemes: ["Ayushman Bharat - Pradhan Mantri Jan Arogya Yojana (PM-JAY)", "Pradhan Mantri Matru Vandana Yojana (PMMVY)", "PM Bhartiya Janaushadhi Pariyojana (PMBJP)"]
  },
  {
    name: "Housing & Shelter",
    count: 118,
    iconName: "Home",
    description: "Subsidized housing loans, credit-linked interest subsidies, concrete house construction grants for rural and urban poor.",
    subcategories: ["Urban Housing Subsidies", "Rural Concrete Housing Grants", "Affordable Rental Lodgings"],
    popularSchemes: ["Pradhan Mantri Awas Yojana - Urban (PMAY-U)", "Pradhan Mantri Awas Yojana - Gramin (PMAY-G)", "Credit Linked Subsidy Scheme (CLSS)"]
  },
  {
    name: "Public Safety, Justice & Law",
    count: 110,
    iconName: "Shield",
    description: "Free legal aid representation, women safety relief channels, public grievance lodging grids, and citizen protective resources.",
    subcategories: ["Free Legal Aid Representation", "Grievance Redressal Grids", "Emergency Helpline Relief"],
    popularSchemes: ["Tele-Law: Reaching the Unreached", "National Cyber Crime Reporting Portal Welfare", "One Stop Centre (OSC) Scheme for Female Protection"]
  },
  {
    name: "Utility & Sanitation",
    count: 90,
    iconName: "Droplet",
    description: "Free cooking gas LPG connections, toilet construction subsidies, rural pipe water grids, solar solar pump units.",
    subcategories: ["LPG Connection Grants", "Water Grid Supply", "Sanitation Infrastructure Subsidies"],
    popularSchemes: ["Pradhan Mantri Ujjwala Yojana (PMUY)", "Swachh Bharat Mission (Grameen/Urban)", "Jal Jeevan Mission - Har Ghar Jal"]
  },
  {
    name: "Science, Technology & IT",
    count: 62,
    iconName: "Cpu",
    description: "Technology research fellowships, digital literacy campaigns, innovator seed grants, and technology patents assistance.",
    subcategories: ["Technology Innovation Grants", "Digital Literacy Grants", "Computing Infrastructure Fellowships"],
    popularSchemes: ["PM Innovative Learning Programme (DHRUV)", "Pradhan Mantri Gramin Digital Saksharta Abhiyan (PMGDISHA)", "Biotechnology Career Advancement Scheme"]
  },
  {
    name: "Sports & Culture",
    count: 48,
    iconName: "Flame",
    description: "Scholarships for exceptional young sports talents, preservation of ancient crafts, grants for artisans, and international sports sponsorships.",
    subcategories: ["Sports Talent Scholarships", "Artisan Heritage Grants", "Cultural Performance Subsidies"],
    popularSchemes: ["Khelo India - National Programme for Development of Sports", "National Sports Talent Search Scheme (NSTSS)", "Schemes for Safeguarding Folk Art Traditions"]
  },
  {
    name: "Travel & Tourism",
    count: 35,
    iconName: "Compass",
    description: "Pilgrimage travel ticket subsidies for senior citizens, tourist guide skill grants, eco-tourism venture capital support.",
    subcategories: ["Pilgrimage Concessions", "Eco-Tourism Support", "Local Tour Guide Training Welfare"],
    popularSchemes: ["PRASHAD: Pilgrimage Rejuvenation and Spiritual Augmentation", "Swadesh Darshan Integrated Dev Scheme", "Senior Citizen Teerth Yatra Scheme Subsidies"]
  }
];

