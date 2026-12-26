/** Identity, roles and capabilities. Kept out of components so copy edits
 *  never require touching layout. */

/**
 * The site itself.
 *
 * `url` is the one place the site's address is written. Every canonical link,
 * sitemap entry, link-preview image and structured-data id is built from it,
 * so moving to another domain is this one edit and a deploy. No trailing
 * slash. `npm run audit` fails if the address turns up in any other file.
 *
 * `cloudflareAnalyticsToken` switches on visit counting (src/lib/analytics.ts).
 * Empty means no analytics script is loaded at all.
 */
export const site = {
  url: "https://ahmadfareedkhan.dev",
  cloudflareAnalyticsToken: "",
  // The address the host gave the site before it had a domain. It still
  // answers, so the build writes a permanent redirect from it to `url`
  // (scripts/sitemap.mjs), and search engines only ever see one copy.
  // Empty means no redirect is written.
  hostAddress: "https://jazzy-squirrel-efa714.netlify.app"
};

export const profile = {
  name: "Ahmad Fareed Khan",
  role: "AI Engineer",
  // The opening statement: the home page's <h1> and its link-preview card.
  statement: "I build AI systems that hold up in production.",
  location: "Lahore, Pakistan, working remote",
  locationShort: "Lahore / Remote",
  // Structured forms of the same location, for the page's structured data.
  city: "Lahore",
  countryCode: "PK",
  // Stated outright because a client in another time zone asks this first.
  timezone: "UTC+5",
  // Where clients so far have been. A fact from the owner (2026-12-06): do
  // not add a region to it without his say-so.
  clientRegions: ["United States", "Europe", "Australia"],
  // Where work is taken on: an offer, not a claim about past clients. It is
  // the list above plus the Middle East and North Africa, which the owner
  // wants to reach. The home page's FAQ says both in words.
  regionsServed: ["United States", "Europe", "Middle East and North Africa", "Australia"],
  // One sentence in the third person. Used where a machine or a stranger needs
  // the whole picture at once: structured data, llms.txt, link previews.
  summary:
    "Freelance AI engineer who builds production LLM systems: AI agents, RAG, voice AI, document AI and machine learning pipelines at scale. Based in Lahore, Pakistan, working remotely.",
  email: "ahmadkhanfareed388@gmail.com",
  phone: "+92 332 070 2124",
  phoneHref: "tel:+923320702124",
  github: "https://github.com/Ahmadfareedkhan",
  linkedin: "https://www.linkedin.com/in/ahmad-ml-engineer-ai-expert",
  // Share-link tracking parameter (?mp_source=share) removed.
  upwork: "https://www.upwork.com/freelancers/~01473790b5b739a14d",
  // The badge Upwork shows on the profile above, checked 2026-12-06. It is
  // Upwork's to give and take away: if it changes there, change it here (an
  // empty string removes it from the site). The Job Success score, job count
  // and earnings are deliberately not published. They move, and a number here
  // that disagrees with the profile one click away costs more than it earns.
  upworkStatus: "Top Rated",
  available: true,
  // ISO date the home page's own content last changed in substance. Feeds the
  // sitemap and the profile's structured data. Bump it by hand: a date that
  // moves on every deploy teaches search engines to ignore it.
  updated: "2026-12-26",
  // Owner's stated figure. The listed roles start in 2023, so this is
  // surfaced next to the role list rather than as a standalone hero claim -
  // it reads as a summary of the evidence instead of an assertion above it.
  // Add pre-2023 freelance or academic entries to `roles` to close the gap.
  yearsExperience: "5+"
};

/** The text of the Upwork link where it sits beside "Start a project". */
export const upworkLabel = profile.upworkStatus
  ? `${profile.upworkStatus} on Upwork`
  : "Hire me on Upwork";

export type Role = {
  title: string;
  company: string;
  period: string;
  /** One line. The experience list is a scannable index, not a resume. */
  note: string;
};

export const roles: Role[] = [
  {
    title: "Associate Data Scientist",
    company: "TenX",
    period: "2025 —",
    note: "Occupation classification at 600M-record scale for Pearson; agentic tariff classification for PwC."
  },
  {
    title: "Machine Learning Engineer",
    company: "Zortik Technologies",
    period: "2025",
    note: "Repository-aware code assistant; modular LCEL orchestration and a BM25 + RAG retrieval stack."
  },
  {
    title: "AI Developer",
    company: "Octaloop Technologies",
    period: "2024 — 2025",
    note: "Thumbly and AI Lawyer; cut media-pipeline server cost by around 30% without losing output quality."
  },
  {
    title: "Associate AI Engineer",
    company: "Zikra Infotech",
    period: "2024 — 2025",
    note: "Z360 communications platform; Pipecat voice agents at 50 to 60% lower operating cost."
  },
  {
    title: "ML Engineer & Python Developer",
    company: "Falcon IT Consulting",
    period: "2023 — 2024",
    note: "Body-measurement sizing with OpenCV and MediaPipe; NLP proposal automation."
  },
  {
    title: "Machine Learning Intern",
    company: "DevFusion",
    period: "2023",
    note: "Anti-spoofing face recognition; TensorFlow support chatbot."
  }
];

export type Offering = {
  /** The kind of work, in the words a client would search for. */
  area: string;
  /** Shown at display size. A real result where one exists; otherwise the
   *  capability itself - never an invented number. */
  value: string;
  unit: string;
  /** One sentence for a non-technical buyer. */
  text: string;
  /** The project that backs this claim; its page is where the link goes. */
  slug: string;
  /** The service page (src/data/services.ts) this kind of work is described on. */
  service: string;
};

/**
 * The band under the opening statement: one column per kind of work clients
 * hire for, so a buyer can see "he builds what I need" before scrolling.
 *
 * Every number must trace to the case study its `slug` points at. "Agentic" is
 * literally true of the tariff pipeline and the voice sales agent, "RAG" of the
 * procurement platform.
 */
export const offerings: Offering[] = [
  {
    area: "Agentic workflows",
    value: "50%",
    unit: "less manual effort",
    text: "For PwC: an agent proposes HS codes for customs along with its reasoning, and a specialist reviews the draft.",
    slug: "ai-agent-hs-code-tariff-classification",
    service: "ai-agent-development-services"
  },
  {
    area: "RAG on your data",
    // Warm-query figures from the platform's own notes: hybrid search ~0.5-1s
    // plus reranking ~1-2.5s over the 1.35M-chunk index; purchase-order search
    // 2.5-3.5s. The first query after idle is slower (the cluster scales to zero).
    value: "<3.5s",
    unit: "to search 1.35M document chunks",
    text: "Staff ask in plain English and get answers grounded in the company's own documents and purchase records, not guesses.",
    slug: "mcp-connector-sap-purchase-data",
    service: "rag-development-services"
  },
  {
    area: "Voice agents",
    // The model's figure, not one measured on these projects, so the text
    // credits it to OpenAI. Independent tests put gpt-realtime at ~0.8s from
    // end of speech to start of reply (Apr 2026); OpenAI then cut p95 latency
    // by 25%+ (Jul 2026). OpenAI publishes no absolute number. Checked 2026-09-23.
    value: "<1s",
    unit: "until it starts answering",
    text: "You speak, it answers out loud: OpenAI's realtime voice model typically replies in under a second. One agent runs live sales calls and books the follow-up itself.",
    slug: "real-time-voice-ai-companion",
    service: "ai-voice-agent-development-services"
  },
  {
    area: "Documents & vision",
    value: "$1–6",
    unit: "model cost per plan set",
    text: "Reads a set of construction drawings and lists what an estimator needs to price the bid, each line marked with the sheet it was read from.",
    slug: "ai-takeoff-construction-drawings",
    service: "document-ai-computer-vision-services"
  },
  {
    area: "Data at scale",
    value: "4×",
    unit: "cheaper per full run",
    text: "Sorted 600 million job ads into standard occupations for Pearson; the cost of a full run fell from $48K to $12K.",
    slug: "job-ad-classification-at-scale",
    service: "ml-pipelines-at-scale-services"
  }
];

/** Plain text, deliberately unranked. Self-rated proficiency badges are a
 *  resume convention that clients discount. */
export const capabilities = [
  {
    group: "Building",
    items: ["Python", "LangChain", "LangGraph", "FastAPI", "PyTorch", "Hugging Face"]
  },
  {
    group: "Retrieval & agents",
    items: ["RAG", "FAISS", "Qdrant", "pgvector", "Cohere Rerank", "Multi-agent orchestration"]
  },
  {
    // Named service by service because "AWS" alone says nothing to a buyer
    // searching for one of them. Every item is in production use on a project
    // of the owner's (checked against his project notes on 2026-12-12).
    group: "AWS",
    items: ["Bedrock", "OpenSearch", "SageMaker", "ECS Fargate", "App Runner", "Lambda", "Cognito", "CloudFront"]
  },
  {
    group: "Data at scale",
    items: ["Databricks", "PySpark", "MLflow", "Athena", "Docker"]
  },
  {
    group: "Vision & speech",
    items: ["OpenCV", "YOLO", "MediaPipe", "Deepgram", "Cartesia", "LiveKit"]
  }
];

export const education = {
  degree: "BSc Computer Science",
  institution: "Superior University, Lahore",
  certifications: [
    { name: "Deep Learning Specialization", issuer: "DeepLearning.AI", year: "2025" },
    { name: "Machine Learning Specialization", issuer: "Stanford Online & DeepLearning.AI", year: "2024" },
    { name: "Introduction to Generative AI", issuer: "Google Cloud", year: "2024" }
  ]
};
