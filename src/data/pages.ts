/**
 * The pages that are not one of a series: the home page and the two index
 * pages. Services, case studies and articles carry the same fields in their
 * own files.
 *
 * `metaTitle` is the complete <title>: 60 characters at most, because results
 * truncate there. `metaDescription` is the snippet under it: 120-160
 * characters, written to earn the click. `npm run audit` enforces both.
 *
 * The home page's title leads with the name, because most searches that should
 * land there are searches for the person. What follows the name says what he
 * does in the words a client would type.
 */

export type BlogTopic = {
  name: string;
  text: string;
  /** Slugs of the service page and the case study that cover it today. */
  service: string;
  study: string;
};

export const pages = {
  home: {
    metaTitle: "Ahmad Fareed Khan | Freelance AI Engineer (RAG & Agents)",
    metaDescription:
      "Freelance AI engineer building production RAG systems, AI agents, voice AI, and ML pipelines. Proven work for Pearson, PwC, and global startups."
  },

  caseStudies: {
    metaTitle: "AI Engineering Case Studies | Ahmad Fareed Khan",
    metaDescription:
      "Explore production AI case studies across RAG, MCP servers, voice AI, computer vision, and large-scale ML pipelines for Pearson, PwC, and startups.",
    title: "AI Engineering Case Studies",
    // No count and no list of projects here: the rows below are the list, and
    // this has to stay true when one is added.
    lead: "AI systems I have built, each written up with the problem it started from, how it works and, where it could be measured, the result. The Pearson and PwC work was delivered through TenX. Other clients are described by industry.",
    // ISO date, as in the other content files. A new case study moves the
    // sitemap's date for this page by itself (scripts/routes.mjs).
    updated: "2026-12-26"
  },

  blog: {
    metaTitle: "AI Engineering Blog | Ahmad Fareed Khan",
    metaDescription:
      "Technical articles and practical guides on building production RAG systems, AI agents, voice AI, MCP servers, and ML pipelines at scale.",
    title: "AI Engineering Blog",
    lead: "Engineering notes on RAG, AI agents, voice AI, MCP servers and machine learning pipelines, written from projects I have built.",
    // Shown until the first article is published (src/data/posts.ts), so the
    // page still leads somewhere useful. Pages that exist, not promises.
    topics: [
      {
        name: "RAG",
        text: "Searching 1.35 million document chunks, and keeping every answer checkable.",
        service: "rag-development-services",
        study: "mcp-connector-sap-purchase-data"
      },
      {
        name: "AI agents",
        text: "A customs agent whose suggestions are checked by rules, then by a specialist.",
        service: "ai-agent-development-services",
        study: "ai-agent-hs-code-tariff-classification"
      },
      {
        name: "MCP servers",
        text: "Putting SAP purchase history within reach of an AI assistant.",
        service: "mcp-server-development",
        study: "mcp-connector-sap-purchase-data"
      }
    ] as BlogTopic[],
    updated: "2026-12-26"
  }
};
