import { useNavigate } from "@tanstack/react-router";
import { Component, useEffect, type ErrorInfo, type ReactNode } from "react";

import { guard, type GuardOptions } from "@/lib/access";
import { useWarmShift } from "@/store";
import type { Role } from "@/types/warmshift";

class DashboardErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || "Unexpected rendering error." };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Dashboard render error:", error, info);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-background px-6">
          <div className="max-w-md rounded-xl border border-border bg-card p-6 text-center">
            <p className="label-mono text-destructive">Aaharya</p>
            <h1 className="mt-2 font-serif text-2xl font-semibold text-primary">
              Something went wrong loading this view
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">{this.state.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: "" })}
              className="mt-5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white"
            >
              Retry
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function RequireRole({
  allowed,
  options,
  children,
}: {
  allowed: Role | readonly Role[];
  options?: GuardOptions;
  children: ReactNode;
}) {
  const { session, authReady } = useWarmShift();
  const navigate = useNavigate();

  const decision = authReady ? guard(session, allowed, options) : null;

  useEffect(() => {
    if (decision && !decision.allow) {
      void navigate({ to: decision.to, replace: true });
    }
  }, [decision, navigate]);

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-6">
        <div className="text-center">
          <p className="label-mono text-muted-foreground">Aaharya</p>
          <p className="mt-2 font-serif text-xl text-primary">Loading your workspace…</p>
        </div>
      </div>
    );
  }

  if (!decision || !decision.allow) {
    return null;
  }

  return <DashboardErrorBoundary>{children}</DashboardErrorBoundary>;
}
