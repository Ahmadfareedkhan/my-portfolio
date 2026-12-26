/**
 * Service pages: one per kind of work a client hires for, at /<slug>/. The slug
 * is the address: once it is live, changing it needs a line in
 * scripts/moves.mjs.
 *
 * WHY THESE EXIST
 * A buyer searching "RAG developer" or asking an AI assistant "who builds MCP
 * servers for SAP data" needs a page that answers that question directly. The
 * home page is about a person; a case study is about one project. Neither is
 * the page that query should land on.
 *
 * WRITING RULES (the ones in projects.ts apply here too)
 * - Every claim must trace to a project in projects.ts or a role in
 *   profile.ts. These pages argue from work that was done; a sentence that
 *   could appear on any agency's site does not belong here. That includes
 *   promises about method ("I always write the evaluation first") that no
 *   case study shows.
 * - Numbers are copied from the case study that owns them, never rounded up
 *   and never restated more strongly than the study states them.
 * - Say a thing once. The page already prints the summary of every project
 *   under `proof` and `alsoBuilt`, so a section must not describe those
 *   projects again in the same words, and a question under `faqs` must add
 *   something the sections do not say. A case study's sentences are not
 *   reused here: summarise in fewer words and let the link do the rest.
 *   `npm run audit` fails when the same run of words turns up in two places.
 * - No definitions for their own sake ("What is RAG?"). The opening paragraph
 *   says what the thing is; the questions are the ones a buyer asks after that.
 * - Write as the engineer who did the work would say it to a client: plain
 *   verbs, no slogans, no stock marketing words. The audit rejects the worst
 *   of those by name.
 * - "Agentic", "RAG" and "MCP" name the service, so they appear freely, but
 *   the proof listed under each must literally be that kind of system.
 * - Client anonymity holds: Pearson and PwC (via TenX) are the only names.
 * - Keep the set small. Six pages backed by real work help; a page per
 *   keyword variation is what Google's scaled-content policy is aimed at.
 * - `metaDescription` is 120-160 characters and `metaTitle`, the complete
 *   <title>, 60 at most. `npm run audit` fails the build otherwise.
 * - Bump `updated` when the substance of a page changes. It feeds the sitemap
 *   and the page's structured data, and a date that moves on every deploy
 *   teaches search engines to ignore it.
 */

import type { Faq } from "./faq";
import type { StudySection } from "./projects";

export type Service = {
  slug: string;
  /** Short name for navigation, the footer and breadcrumbs. */
  name: string;
  /** The page's <h1>: the service in the words a buyer would search for. */
  title: string;
  /** The complete <title>. */
  metaTitle: string;
  metaDescription: string;
  /** Answer-first opening: what this is, and when it is worth building. */
  lead: string;
  sections: StudySection[];
  /** What the client ends up holding. Only things the case studies show. */
  deliverables: string[];
  /** Slugs of projects with a case study. The first supplies the metric band. */
  proof: string[];
  /** Slugs of projects without a case study that are still evidence. */
  alsoBuilt: string[];
  stack: string[];
  /** At least one: the page's structured data describes it as an FAQ page. */
  faqs: Faq[];
  /** ISO dates (YYYY-MM-DD). */
  published: string;
  updated: string;
};

export const services: Service[] = [
  {
    slug: "ai-agent-development-services",
    name: "AI agents",
    title: "AI Agent Development",
    metaTitle: "AI Agent Development Services | Ahmad Fareed Khan",
    metaDescription:
      "Hire an AI engineer to build production AI agents & agentic workflows with LangChain, LangGraph & OpenAI. Real results: 50% less manual work for PwC.",
    lead:
      "An agent is worth building when a job takes several steps of judgement and the people who can do it are the bottleneck. I build agents that work through those steps, check the result in code and show their reasoning, so a specialist reviews a draft and makes the call.",
    sections: [
      {
        heading: "What I have built",
        body: [
          "For PwC, through TenX, I built an agent that classifies goods for customs. It narrows the category, gathers what it needs, proposes an HS code and tests that proposal against validation logic before a specialist sees it. The manual work on that workflow dropped by about half.",
          "For a procurement team I built the tools an AI assistant calls when a buyer asks what the company last paid for something. The assistant searches live purchase orders through MCP and passes on the orders it finds, with supplier, currency and date.",
          "For a child psychologist I built an app that turns a recorded conversation between a parent and a teenager into written feedback. A second, different model reviews each report against twelve quality questions before the parent sees it. If a report fails it is rewritten, and whatever still fails is cut."
        ]
      },
      {
        heading: "What stands between the model and the user",
        body: [
          "In each of these, code checks the model's output before anyone reads it. The customs agent's proposal has to pass validation rules. The procurement assistant answers from what its search tool returned, and it has a second tool for reporting how much purchase history lies behind a figure. In the parents' app, quotes are copied from the transcript by code, and a technique that is not in the app's library is dropped.",
          "The reasoning is shown as well. A customs specialist can accept or reject a proposed code quickly only when the reason for it is in front of them."
        ]
      },
      {
        heading: "When an agent is the wrong tool",
        body: [
          "If the job is a single step, do not build an agent. One tested prompt, or a search over your documents, costs less to run and is easier to check, and I will say so before any work starts. An agent starts to pay for itself when the work needs several decisions, tools or checks in a row, as the customs work did."
        ]
      }
    ],
    deliverables: [
      "An agent that works inside the tool your team already uses, where that is possible.",
      "The reasoning behind each result, shown to the person who has to approve it.",
      "Checks in code between the model and the user, so a claim with nothing behind it is dropped before it is shown.",
      "A written note of what the agent cannot do."
    ],
    proof: ["ai-agent-hs-code-tariff-classification", "mcp-connector-sap-purchase-data", "ai-conversation-analysis-parents"],
    alsoBuilt: ["voice-sales-agent", "second-brain-crm"],
    stack: ["LangChain", "LangGraph", "OpenAI", "MCP", "FastAPI", "AWS Lambda"],
    faqs: [
      {
        q: "Can an AI agent assign HS or HTS codes?",
        a: "It can propose them, and a customs specialist should still decide. The agent I built for PwC, through TenX, suggests a tariff code for each item together with its reasoning, after testing the suggestion against validation rules."
      },
      {
        q: "How much manual work can an agent take away?",
        a: "On the PwC customs workflow, around half. Elsewhere it depends on how much of the job a person still has to sign off."
      },
      {
        q: "Can an agent work inside the tools we already use?",
        a: "Often, yes. The procurement tools run inside the AI assistant the buyers already had, and a set of sales and operations agents I built is run from Slack."
      },
      {
        q: "Which frameworks and models do you use for agents?",
        a: "LangChain and LangGraph for orchestration, and MCP when the agent has to live inside an existing AI assistant. The customs agent and the voice sales agent both run on OpenAI models."
      }
    ],
    published: "2026-12-07",
    updated: "2026-12-07"
  },

  {
    slug: "rag-development-services",
    name: "RAG",
    title: "RAG Development",
    metaTitle: "RAG Development Services | Ahmad Fareed Khan",
    metaDescription:
      "Custom RAG development over your company data with FAISS, Qdrant, pgvector & OpenSearch. Proven scale: search 1.35M document chunks in under 3.5s.",
    lead:
      "Retrieval-augmented generation (RAG) lets people ask a question in plain language and get an answer drawn from their company's own documents and records, with the source attached. I build the search, the ranking and the loading jobs behind it.",
    sections: [
      {
        heading: "What I have built",
        body: [
          "The largest is a knowledge platform for an industrial water-treatment group. It indexes more than 125,000 purchase-order lines and 1.35 million chunks of company documents, and staff question both in plain English.",
          "Search on it is hybrid: a keyword pass and a vector pass run together, and a reranking step orders what they return."
        ]
      },
      {
        heading: "How the answers stay checkable",
        body: [
          "Every answer comes with the purchase orders it was drawn from, including supplier, currency and date, so a buyer can go and look.",
          "Purchase data is untidy. Orders come in fifteen currencies, some carry dates in the future, and a cancelled line is not always marked as one. Buyers can ask the system how much history lies behind an answer before they use the number.",
          "The index is rebuilt every night for the months that changed. If the job runs out of time it carries on from where it stopped, and if it fails it raises an alarm."
        ]
      },
      {
        heading: "How fast it answers",
        body: [
          "On the 1.35 million document chunks, hybrid search takes about half a second to a second, and reranking adds another one to two and a half. A search over purchase orders usually comes back in 2.5 to 3.5 seconds.",
          "Those figures are for a system that is already awake. The search cluster scales to zero when nobody is using it, so the first question after a quiet spell takes longer."
        ]
      }
    ],
    deliverables: [
      "A search index over your documents or records, and the scheduled job that keeps it current.",
      "Answers that list the passages or records they came from.",
      "Measured answer times, the slow first query after an idle period included."
    ],
    proof: ["mcp-connector-sap-purchase-data"],
    alsoBuilt: ["second-brain-crm", "voice-sales-agent", "ai-lawyer"],
    stack: ["OpenSearch", "FAISS", "Qdrant", "pgvector", "Cohere Rerank", "LangChain", "MCP", "AWS Lambda"],
    faqs: [
      {
        q: "Can it work with data that has to stay in SAP or another system?",
        a: "Yes. On the procurement project the purchase history stays in the company's SAP data lake, and questions are answered from a separate search index that is loaded from it."
      },
      {
        q: "Which vector databases and search engines do you work with?",
        a: "OpenSearch on the procurement platform, pgvector inside Supabase on a multi-agent CRM, FAISS in the job-advert classifier and Cohere Rerank in a voice sales agent. I have also worked with Qdrant."
      }
    ],
    published: "2026-12-07",
    updated: "2026-12-07"
  },

  {
    slug: "ai-voice-agent-development-services",
    name: "Voice agents",
    title: "AI Voice Agent Development",
    metaTitle: "AI Voice Agent Development Services | Ahmad Fareed Khan",
    metaDescription:
      "Build real-time AI voice agents with OpenAI Realtime (typically replies in under 1s), LiveKit, Pipecat & Deepgram. Past result: 50–60% lower operating cost.",
    lead:
      "I build voice agents for sales calls, companion apps and communications platforms. Some run on a single realtime speech model and some on a pipeline of separate speech-to-text, language and text-to-speech models. Which is right depends on what the call has to do.",
    sections: [
      {
        heading: "What I have built",
        body: [
          "A companion app runs on OpenAI's GPT-Live-1, a single model that hears speech and answers in speech. A sales agent runs on LiveKit and chains Deepgram for transcription, GPT-4o for the conversation and Cartesia for the voice. For a communications platform I built agents on Pipecat that ran at 50 to 60% lower operating cost."
        ]
      },
      {
        heading: "What goes wrong with voice, and what fixed it",
        body: [
          "Cut-offs. The companion would stop in the middle of a sentence when it heard a cough. Detection settings did not cure it and a mute button only helped when it was used. Moving to a model that can listen and speak at once did.",
          "Invented words. On a real, calm recording, a speech API transcribed profanity that nobody had said, and the feedback built on that transcript described an argument that never took place. I changed the transcription model and made every claim in a report point to a quote in the transcript.",
          "Long recordings. A 42-minute analysis took longer than the browser and the proxy were willing to wait, so the page reported a failure for work that had finished on the server. Recordings are now processed in the background, in segments that run in parallel and retry on their own."
        ]
      },
      {
        heading: "Realtime model or pipeline?",
        body: [
          "A realtime speech model is the shorter route to a conversation that feels natural, because a single model takes audio in and gives audio out. OpenAI's typically starts its reply in under a second; that figure comes from independent tests of the model, not from a measurement on these projects.",
          "A pipeline is more work to build. In exchange you choose the voice and the vendor at each stage, and the gap between hearing and speaking is where retrieval and tool calls fit. The sales agent is a pipeline; the companion is a realtime model."
        ]
      }
    ],
    deliverables: [
      "A voice agent tested on a phone's loudspeaker, where cut-offs show up.",
      "Interruption handling settled by testing, with a mute button for rooms that are too loud for any model.",
      "Lookups and actions during the call where the job needs them, such as booking a follow-up.",
      "Background processing for long recordings, with progress and retries."
    ],
    proof: ["real-time-voice-ai-companion", "ai-conversation-analysis-parents"],
    alsoBuilt: ["voice-sales-agent", "ai-lawyer", "nutrition-ai"],
    stack: ["GPT-Live-1", "OpenAI Realtime", "LiveKit", "Pipecat", "Deepgram", "Cartesia", "LangGraph", "Semantic VAD"],
    faqs: [
      {
        q: "Is there a voice agent I can try?",
        a: "Yes. The voice companion has a live demo, linked from its case study."
      },
      {
        q: "Can you analyse recorded calls as well as live ones?",
        a: "Yes. The conversation-analysis app transcribes recordings of up to an hour, separates the speakers, and ties each piece of feedback to a quote from the recording."
      }
    ],
    published: "2026-12-07",
    updated: "2026-12-26"
  },

  {
    slug: "document-ai-computer-vision-services",
    name: "Documents & vision",
    title: "Document AI and Computer Vision",
    metaTitle: "Document AI & Computer Vision Services | Ahmad Fareed Khan",
    metaDescription:
      "Custom Document AI & Computer Vision services to turn drawings, PDFs & images into traceable data with Claude on AWS Bedrock, OpenCV & YOLO.",
    lead:
      "Drawings, scans, photos and video hold information that people still copy out by hand. I build systems that read them and return structured data in which every value points back to the sheet, page or frame it was read from.",
    sections: [
      {
        heading: "What I have built",
        body: [
          "The most recent is a takeoff tool for a fence contractor. It reads a 25-sheet plan set and produces the list of fence runs, gates and heights that an estimator would otherwise build by hand.",
          "Before that I built a sizing tool that takes body measurements from images, using OpenCV and MediaPipe."
        ]
      },
      {
        heading: "How the plan reader works",
        body: [
          "A plan sheet is too large and too dense to read in one pass. Each sheet is cut into overlapping tiles, the tiles are read one at a time, and the results are joined again under the sheet's real number.",
          "Every row of the output names the sheet it came from. Estimators can choose which sheets are read, and can leave a note that steers the model but cannot overrule the drawing.",
          "A length is reported only where the drawing prints a dimension or a CAD convention makes one derivable. Any other run is marked \"not dimensioned\", and the estimator checks that run by hand.",
          "The model cost of each plan is measured and shown with the result. So far it has been $1 to $6 a plan."
        ]
      },
      {
        heading: "What it has not proved yet",
        body: [
          "The plan reader is a trial that runs alongside manual takeoffs. Nobody has yet assembled a set of plans with known answers to score it against, so I can say that its output is the same from one run to the next, and I cannot yet say how accurate it is."
        ]
      }
    ],
    deliverables: [
      "A structured list read from your drawings or images, laid out so it can be compared with the one your team makes by hand.",
      "The page, sheet or frame each value was read from.",
      "A visible gap wherever the source does not state a value.",
      "The model cost of each document, measured and shown."
    ],
    proof: ["ai-takeoff-construction-drawings"],
    alsoBuilt: ["thumbly", "anti-spoofing"],
    stack: ["Claude on AWS Bedrock", "OpenCV", "YOLO", "MediaPipe", "PDF tiling", "FastAPI", "React"],
    faqs: [
      {
        q: "Does it need the original CAD files?",
        a: "No. It reads the plan set as a PDF, one sheet at a time."
      },
      {
        q: "Which models and tools do you use?",
        a: "The drawing reader uses Claude on AWS Bedrock on tiled images of each sheet. The earlier vision work used OpenCV, YOLO and MediaPipe."
      }
    ],
    published: "2026-12-07",
    updated: "2026-12-07"
  },

  {
    slug: "ml-pipelines-at-scale-services",
    name: "ML at scale",
    title: "Machine Learning Pipelines at Scale",
    metaTitle: "ML Pipelines at Scale Services | Ahmad Fareed Khan",
    metaDescription:
      "Production ML pipelines at scale with Databricks, PySpark & AWS SageMaker. Proven impact: 600M job ads processed for Pearson at 4x lower cost.",
    lead:
      "A model that works on ten thousand records can be unaffordable on six hundred million. I build and tune the pipelines that take a model to full scale: accuracy first, then the cost and runtime of every run.",
    sections: [
      {
        heading: "What I built for Pearson",
        body: [
          "For Pearson, through TenX, I built the pipeline that assigns 600 million job adverts from four countries to standard occupations. I was the only ML engineer on it.",
          "Accuracy came first. Top-1 accuracy went from 12.48% to 65.13%, and most of that gain came from hard-negative mining: more than 2.5 million training pairs that look alike but belong to different occupations.",
          "Then cost and runtime. A full run was projected at $48,000 and 23 days. The run that was carried out cost roughly $12,000 and took about 4.7 days."
        ]
      },
      {
        heading: "Where the cost went",
        body: [
          "Comparing every advert with every occupation was too expensive to run and too inaccurate to use. A bi-encoder now picks a shortlist and a slower cross-encoder re-ranks only the shortlist, so the expensive model runs on a fraction of the pairs.",
          "Autoscaling GPU workers cost the same waiting as working. Partitioning the workload kept them busy.",
          "Inference was switched to half precision (FP16), which cut the cost again.",
          "Earlier, on a media-processing pipeline, I brought server cost down by around 30% with no loss of output quality."
        ]
      }
    ],
    deliverables: [
      "A pipeline that runs on the whole dataset.",
      "Accuracy measured before the work and after it.",
      "The cost and runtime of a full run, known before you commit to one.",
      "A smaller run in production first."
    ],
    proof: ["job-ad-classification-at-scale"],
    alsoBuilt: ["stock-data-platform"],
    stack: ["Databricks", "PySpark", "SageMaker", "MLflow", "FAISS", "PyTorch", "Hugging Face", "AWS", "Docker"],
    faqs: [
      {
        q: "How do you test a pipeline before committing to a full run?",
        a: "With a smaller run in production. Before the 600 million, the Pearson pipeline processed 20.9 million records in about 12 hours."
      },
      {
        q: "What do the accuracy figures measure?",
        a: "Top-1 accuracy is how often the model's first choice of occupation is the right one. Across the whole pipeline, end to end, the same work took accuracy from 10.47% to 62.24%."
      },
      {
        q: "Which platforms do you work on?",
        a: "Databricks and PySpark for the data, with SageMaker, MLflow and FAISS, on AWS."
      }
    ],
    published: "2026-12-07",
    updated: "2026-12-07"
  },

  {
    slug: "mcp-server-development",
    name: "MCP servers",
    title: "MCP Server Development",
    metaTitle: "MCP Server Development Services | Ahmad Fareed Khan",
    metaDescription:
      "Build secure, production-ready MCP servers connecting AI agents to your APIs, databases & SAP data lakes using AWS Lambda, OpenSearch & Python.",
    lead:
      "An MCP server gives an AI assistant tools it can call: a search, a lookup, a report. I build servers that put a company's own data behind those tools, so staff ask in the assistant they already use and get records back. MCP, the Model Context Protocol, is the open standard that assistants use to call them.",
    sections: [
      {
        heading: "What I built",
        body: [
          "The one I have in production is a connector for the procurement team of an industrial water-treatment group. Their purchase history lived in SAP, and getting a past price out of it meant asking someone to run a report. Buyers now put the question to their AI assistant and get the purchase orders themselves in about three seconds.",
          "The server exposes two tools. The first searches past prices and can be narrowed by supplier, material group, currency and date; given an order number, it stops ranking by relevance and returns every line of that order. The second answers a different question: how much purchase history exists for what was asked.",
          "The assistant does not answer price questions from memory. It calls the search tool and passes on the orders that came back, which the buyer can check.",
          "Both tools read from an index of more than 125,000 purchase-order lines that is reloaded every night. It all runs on AWS: Lambda, OpenSearch, EventBridge and CloudWatch.",
          "That server now has two siblings, for the group's past proposals and for its engineering documents. All three share one sign-in, a cap on calls per person, a daily cost report and one release pipeline."
        ]
      },
      {
        heading: "When MCP is the right choice",
        body: [
          "MCP suits a team that already works in an AI assistant and needs answers from a system most of them cannot query themselves: an ERP, a data lake, an internal API. If nobody on the team uses an assistant yet, a plain search page over the same index is usually the simpler thing to build."
        ]
      }
    ],
    deliverables: [
      "An MCP server with a small set of tools, each built around a question your team asks.",
      "Exact lookups where the question is exact, and search where it is not.",
      "A tool that reports how much data lies behind an answer.",
      "The nightly job that keeps the data current, with an alarm when it fails.",
      "Sign-in for your staff, a call limit for each of them, and a report of what the server costs to run."
    ],
    proof: ["mcp-connector-sap-purchase-data"],
    alsoBuilt: [],
    stack: ["MCP", "AWS Lambda", "OpenSearch", "SAP data lake", "EventBridge", "CloudWatch"],
    faqs: [
      {
        q: "Can an MCP server work with SAP data?",
        a: "Yes. The procurement connector answers from purchase orders that originate in SAP. Its tools search an index that is loaded from the company's SAP data lake."
      },
      {
        q: "Is MCP the same thing as RAG?",
        a: "No. RAG means answering from content that was retrieved for the question. MCP is how an assistant reaches a tool. The procurement connector uses both: an MCP tool runs the search, and the assistant answers from the orders that come back."
      },
      {
        q: "Which AI assistants can use an MCP server?",
        a: "Any assistant or client that supports the Model Context Protocol. It is an open standard, so one server can serve several."
      }
    ],
    published: "2026-12-07",
    updated: "2026-12-12"
  }
];

export const getService = (slug: string) => services.find((s) => s.slug === slug);

/** Services whose proof includes the given project. Used on case study pages. */
export const servicesForProject = (projectSlug: string) =>
  services.filter((s) => s.proof.includes(projectSlug) || s.alsoBuilt.includes(projectSlug));
