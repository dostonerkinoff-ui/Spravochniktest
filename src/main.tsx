import { Component, lazy, StrictMode, Suspense } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/oswald/500.css';
import '@fontsource/golos-text/400.css';
import '@fontsource/golos-text/500.css';
import '@fontsource/golos-text/600.css';
import CompanionApp, { registerCompanionSources } from './companion/CompanionApp';
import { AccountExtension } from './capabilities/AccountExtension';
import { initializeAnalytics } from './app/analytics';
import { AnalyticsConsent } from './app/AnalyticsConsent';
import './app/atlas.css';

// The original Atlas interface loads only when someone asks for it.
const App = lazy(() => import('./app/App'));
import './features/project/project.css';

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <main className="full-loading">
        <h1>Atlas could not open this view</h1>
        <p>Your local data has not been reset.</p>
        <button
          className="button"
          onClick={() => {
            location.href = import.meta.env.BASE_URL;
          }}
        >
          Return to the map
        </button>
      </main>
    ) : (
      this.props.children
    );
  }
}
/**
 * LEONIDA is the default interface. The original Atlas interface stays available with
 * ?classic=1 (remembered on this device until ?classic=0), sharing the same data and storage.
 */
function prefersClassicShell(): boolean {
  let stored: string | null = null;
  try {
    const requested = new URLSearchParams(location.search).get('classic');
    if (requested === '1') localStorage.setItem('leonida:shell', 'classic');
    if (requested === '0') localStorage.setItem('leonida:shell', 'leonida');
    stored = localStorage.getItem('leonida:shell');
  } catch {
    /* Storage may be blocked; the default interface needs none. */
  }
  // A build made with VITE_LEONIDA_SHELL=classic opens the original interface by default; the
  // upstream browser tests run against such a build to prove nothing in it was lost.
  return stored === 'classic' || (import.meta.env.VITE_LEONIDA_SHELL === 'classic' && stored !== 'leonida');
}
const classic = prefersClassicShell();
// The classic shell stays exactly the upstream Atlas; LEONIDA adds its own point base and layers.
if (!classic) registerCompanionSources();
initializeAnalytics(import.meta.env.VITE_ANALYTICS_ID);
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      {classic ? (
        <Suspense fallback={<div className="full-loading">Opening Leonida Atlas…</div>}>
          <App />
        </Suspense>
      ) : (
        <CompanionApp />
      )}
      <AccountExtension />
      <AnalyticsConsent />
    </ErrorBoundary>
  </StrictMode>,
);
// Inside Google's translating proxy the page belongs to another site: no offline copy is kept there.
if (import.meta.env.PROD && import.meta.env.VITE_LEONIDA_PREVIEW !== '1' && 'serviceWorker' in navigator && !/(^|\.)translate\.goog$/.test(location.hostname)) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL })
      .catch(() => {
        /* Map and IndexedDB remain usable when caching is unavailable. */
      });
  });
}
