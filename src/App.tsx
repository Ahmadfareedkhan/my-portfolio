import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "@/components/theme-provider";
import { BLOG_PATH, CASE_STUDIES_PATH, postPath, servicePath, studyPath } from "@/data/paths";
import Index from "./pages/Index";
import CaseStudies from "./pages/CaseStudies";
import CaseStudy from "./pages/CaseStudy";
import Service from "./pages/Service";
import Blog from "./pages/Blog";
import Article from "./pages/Article";
import OgCard from "./pages/OgCard";
import NotFound from "./pages/NotFound";

const App = () => (
  <ThemeProvider>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path={CASE_STUDIES_PATH} element={<CaseStudies />} />
          <Route path={studyPath(":slug")} element={<CaseStudy />} />
          <Route path={BLOG_PATH} element={<Blog />} />
          <Route path={postPath(":slug")} element={<Article />} />
          {/* Link-preview cards: /og followed by the address of the page.
              Screenshotted at build time by scripts/prerender.mjs; not linked
              from anywhere, not in the sitemap, and not served as pages in
              production. */}
          <Route path="/og/*" element={<OgCard />} />
          {/* Services sit at the top level, so this matches any address with
              one part. The page itself turns away the ones that name nothing. */}
          <Route path={servicePath(":slug")} element={<Service />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </ThemeProvider>
);

export default App;

