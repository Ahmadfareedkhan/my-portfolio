import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "@/components/theme-provider";
import Index from "./pages/Index";
import CaseStudy from "./pages/CaseStudy";
import Service from "./pages/Service";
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
          <Route path="/work/:slug" element={<CaseStudy />} />
          <Route path="/services/:slug" element={<Service />} />
          {/* Link-preview cards: /og/home, /og/work/<slug>, /og/services/<slug>.
              Screenshotted at build time by scripts/prerender.mjs; not linked
              from anywhere, not in the sitemap, and not served as pages in
              production. */}
          <Route path="/og/:kind/:slug?" element={<OgCard />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </ThemeProvider>
);

export default App;

