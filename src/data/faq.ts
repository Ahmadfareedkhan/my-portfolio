/**
 * Questions a client asks before the first call, answered on the home page.
 *
 * These are here for two readers. A buyer gets the practical answers without
 * having to write in. And a search engine or AI assistant asked "does he sign
 * NDAs?" or "where is he based?" finds a sentence that says so, instead of
 * having to infer it.
 *
 * RULES
 * - Answer in the first sentence. Explanation comes after, if at all.
 * - Only facts that are already true. Where clients are, how he bills, the
 *   hours he keeps and the language he works in are the owner's own answers
 *   (2026-12-06). He bills by the hour and has not asked for a figure to be
 *   published, so there is none here: do not add one without his say-so.
 * - Nothing the page already says elsewhere. The contact section lists what to
 *   send in a first message, so no question here repeats it.
 * - The regions named in the second answer are the ones in profile.ts
 *   (`clientRegions`, `regionsServed`). Change both together: `npm run audit`
 *   fails if the structured data names a region the page does not.
 * - The Upwork badge is not named here. It lives in one field
 *   (`profile.upworkStatus`) so that it can be removed in one place.
 * - Plain text only. It is rendered as text and copied into llms.txt.
 */

export type Faq = {
  q: string;
  /** Plain text. Answer the question in the first sentence. */
  a: string;
};

export const homeFaqs: Faq[] = [
  {
    q: "What kind of AI work do you take on?",
    a: "Six kinds, each with its own page on this site: AI agents, RAG over company data, voice agents, document AI and computer vision, machine learning at scale, and MCP servers. Each one is backed by a project described in a case study here."
  },
  {
    q: "Where are you based, and which clients do you work with?",
    a: "I am a freelance AI engineer based in Lahore, Pakistan. I work remotely and in English. My clients so far have been in the United States, Europe and Australia, and I also take on work from the Middle East and North Africa. They range from startups building a first AI feature to enterprise work such as the Pearson and PwC engagements delivered through TenX."
  },
  {
    q: "What hours do you work?",
    a: "I set my hours around the client's. Lahore is UTC+5, so my normal day overlaps with working hours in the Gulf and in Europe. For clients in the United States I work later, and for Australia earlier."
  },
  {
    q: "How do you charge?",
    a: "By the hour. Describe the project and I will reply with my rate and an estimate of the hours it is likely to take."
  },
  {
    q: "How do I hire you?",
    a: "Write to me directly, using the form or the email address on this page. We agree the scope and I invoice you. If you would rather contract and pay through a platform, you can hire me from my Upwork profile instead. If we first met on Upwork, the work stays on Upwork, as its terms require."
  },
  {
    q: "Can you work under an NDA?",
    a: "Yes. Several projects on this site were delivered under NDA or as employer work, which is why some clients are described by their industry rather than by name."
  },
  {
    q: "How do you make sure an AI system is accurate enough to trust?",
    a: "I measure it where there is something to measure against, and say so where there is not. The job-advert classifier was scored on top-1 accuracy before the work and after it. In the app for parents, a second model checks every report against twelve quality questions. The plan reader has no set of known answers yet, and its page says that."
  },
  {
    q: "Do you work alone or as part of a team?",
    a: "Both. On the projects shown here I was either the sole engineer, from design through deployment, or one engineer on a client's platform team."
  },
  {
    q: "Which models and platforms do you work with?",
    a: "OpenAI models and Claude on AWS Bedrock; LangChain, LangGraph and MCP for agents; FAISS, Qdrant, pgvector and OpenSearch for retrieval; Databricks, PySpark and SageMaker for work at scale; LiveKit, Pipecat, Deepgram and Cartesia for voice."
  }
];
