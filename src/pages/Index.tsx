import { SiteHeader } from "@/components/SiteHeader";
import { Intro } from "@/components/Intro";
import { Work } from "@/components/Work";
import { Roles } from "@/components/Roles";
import { About } from "@/components/About";
import { Questions } from "@/components/Questions";
import { ContactSection } from "@/components/ContactSection";
import { SiteFooter } from "@/components/SiteFooter";
import { useDocumentHead } from "@/hooks/use-document-head";
import { pages } from "@/data/pages";
import { profile } from "@/data/profile";
import { homeJsonLd } from "@/lib/structured-data";

const page = pages.home;

const HOME_JSONLD = homeJsonLd({
  title: page.metaTitle,
  description: page.metaDescription,
  modified: profile.updated
});

/**
 * Order is deliberate: work before employment history. A portfolio argues from
 * what was built; a resume argues from where you sat. The questions come last,
 * directly above the contact form, for the reader deciding whether to write.
 */
const Index = () => {
  useDocumentHead({
    title: page.metaTitle,
    description: page.metaDescription,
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
