import { createRoot } from 'react-dom/client'
import App from './App.tsx'
// Self-hosted variable fonts. Vite bundles these into the one stylesheet and
// fingerprints the font files; scripts/prerender.mjs adds a preload for the
// ones each page uses.
import '@fontsource-variable/instrument-sans'
import '@fontsource-variable/jetbrains-mono'
import './index.css'
import { startAnalytics } from './lib/analytics'

createRoot(document.getElementById("root")!).render(<App />);

// Does nothing unless a token is set, and then only on the live address.
startAnalytics();
