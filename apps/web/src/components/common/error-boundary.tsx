import { Component, type ReactNode } from "react";

import { reportError } from "@/lib/report";

/**
 * The last net under the whole app. Without it one component that throws while
 * rendering blanks the page, which looks like the site is down. With it the page says
 * so plainly, offers the one thing that usually fixes it, and the error is reported.
 */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    reportError(error, "render");
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-6 text-center">
        <h1 className="font-display text-[34px] leading-tight text-ink">
          That didn't work<span className="text-accent-text">.</span>
        </h1>
        <p className="mt-3 text-[14px] leading-relaxed text-ink-2">
          Something on this page broke. It's been reported. A reload usually sorts it out.
        </p>
        <button
          type="button"
          onClick={() => location.reload()}
          className="mt-6 h-10 cursor-pointer rounded-sm bg-accent px-5 text-[14px] text-accent-ink outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
        >
          Reload
        </button>
      </div>
    );
  }
}
