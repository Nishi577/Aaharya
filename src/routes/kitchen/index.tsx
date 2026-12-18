import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

import { destinationFor } from "@/lib/access";
import { useWarmShift } from "@/store";

export const Route = createFileRoute("/kitchen/")({
  component: KitchenIndexRedirect,
});

function KitchenIndexRedirect() {
  const { session, authReady } = useWarmShift();
  const navigate = useNavigate();

  useEffect(() => {
    if (!authReady) return;
    void navigate({ to: session ? destinationFor(session) : "/auth/login", replace: true });
  }, [authReady, session, navigate]);

  return null;
}
