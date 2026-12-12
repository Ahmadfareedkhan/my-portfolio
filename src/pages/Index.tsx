import { SiteHeader } from "@/components/SiteHeader";
import { Intro } from "@/components/Intro";
import { Work } from "@/components/Work";
import { Roles } from "@/components/Roles";
import { About } from "@/components/About";
import { Questions } from "@/components/Questions";
import { ContactSection } from "@/components/ContactSection";
import { SiteFooter } from "@/components/SiteFooter";
import { useDocumentHead } from "@/hooks/use-document-head";
import { profile } from "@/data/profile";
import { homeJsonLd } from "@/lib/structured-data";

/**
 * The home page's <title> leads with the name, because most searches that
 * should land here are searches for the person. What follows the name says
 * what he does in the words a client would type. A title of just the name
 * (which is what this used to be) gives a search engine nothing to match
 * against "freelance AI engineer". 60 characters is where results truncate;
 * the audit enforces it.
 */
const TITLE = `${profile.name} — Freelance AI Engineer (RAG, AI Agents)`;

/** 120-160 characters, written to earn the click. The audit enforces the range. */
const DESCRIPTION =
  "Freelance AI engineer for production LLM systems: AI agents, RAG, voice AI and computer vision. Built for Pearson and PwC via TenX. Hire direct or on Upwork.";

const HOME_JSONLD = homeJsonLd({
  title: TITLE,
  description: DESCRIPTION,
  modified: profile.updated
});

/**
 * Order is deliberate: work before employment history. A portfolio argues from
 * what was built; a resume argues from where you sat. The questions come last,
 * directly above the contact form, for the reader deciding whether to write.
 */
const Index = () => {
  useDocumentHead({
    title: TITLE,
    description: DESCRIPTION,
    path: "/",
    jsonLd: HOME_JSONLD
  });

  return (
  <div className="min-h-screen">
    <SiteHeader />
    <main>
      <Intro />
      <Work />
      <Roles />
      <About />
      <Questions />
      <ContactSection />
    </main>
    <SiteFooter />
  </div>
  );
};

export default Index;
