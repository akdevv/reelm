import { Component, type ReactNode } from "react";

import { LuRotateCw } from "react-icons/lu";

import BrokenReel from "@/components/common/illustrations/broken-reel";
import { Button } from "@/components/ui/button";
import { reportError } from "@/lib/report";

/** Last-resort catch: shows a plain error screen and reports the error. */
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
    return <ErrorScreen />;
  }
}

function ErrorScreen() {
  return (
    <main className="relative mx-auto flex min-h-svh max-w-md flex-col items-center justify-center px-6 py-10 text-center">
      <BrokenReel />
      <h1 className="mt-6 font-display text-[clamp(36px,5vw,44px)] leading-tight tracking-tight text-ink">
        That didn't work<span className="text-accent-text">.</span>
      </h1>
      <p className="mt-3 max-w-[38ch] text-balance text-[14px] leading-relaxed text-ink-2">
        Something on this page broke. It's been reported. A reload usually sorts it out.
      </p>
      <Button type="button" size="lg" onClick={() => location.reload()} className="mt-7">
        <LuRotateCw size={15} aria-hidden="true" />
        Reload
      </Button>
    </main>
  );
}
