import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";

import App from "@/App.tsx";
import ErrorBoundary from "@/components/common/error-boundary";
import Toaster from "@/components/ui/toaster";
import { watchForErrors } from "@/lib/report";
import SessionProvider from "@/lib/session-provider";
import "@/index.css";

watchForErrors();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <SessionProvider>
          {/* What a phone sheet scales back from. */}
          <div data-vaul-drawer-wrapper="" className="min-h-dvh bg-canvas">
            <App />
          </div>
          <Toaster />
        </SessionProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
);

// Production only: in dev a service worker would cache Vite's modules and fight HMR.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}
