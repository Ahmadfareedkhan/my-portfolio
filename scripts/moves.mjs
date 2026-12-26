/**
 * Pages that moved: the old address, and the page it now leads to.
 *
 * scripts/sitemap.mjs writes a permanent (301) redirect for each, and the audit
 * checks that every one leads straight to a page that exists and that nothing
 * on the site still links to the old address.
 *
 * Keep these for good. The old addresses are in search indexes and in links
 * other people hold, and a permanent redirect is what passes their standing on
 * to the new page. If a page moves again, add its latest address here AND
 * point the older lines at the new one: a redirect must never lead to another
 * redirect.
 */
export const MOVED = [
  // 2026-12-26: service pages to the top level, case studies under
  // /case-studies/, both with the words people search for in the address.
  ["/services/ai-agent-development", "/ai-agent-development-services/"],
  ["/services/voice-ai-agents", "/ai-voice-agent-development-services/"],
  ["/services/rag-development", "/rag-development-services/"],
  ["/services/document-ai-computer-vision", "/document-ai-computer-vision-services/"],
  ["/services/mcp-server-development", "/mcp-server-development/"],
  ["/services/ml-pipelines-at-scale", "/ml-pipelines-at-scale-services/"],
  ["/work/procurement-intelligence", "/case-studies/mcp-connector-sap-purchase-data/"],
  ["/work/tariff-classification", "/case-studies/ai-agent-hs-code-tariff-classification/"],
  ["/work/voice-companion", "/case-studies/real-time-voice-ai-companion/"],
  ["/work/plan-takeoff", "/case-studies/ai-takeoff-construction-drawings/"],
  ["/work/jadoc-v3", "/case-studies/job-ad-classification-at-scale/"],
  ["/work/conversation-analysis", "/case-studies/ai-conversation-analysis-parents/"]
];
