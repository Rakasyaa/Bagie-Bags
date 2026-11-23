"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  getDemoServerSnapshot,
  getDemoSnapshot,
  subscribeDemoState,
} from "./demo-store";

export function useDemoState() {
  const state = useSyncExternalStore(
    subscribeDemoState,
    getDemoSnapshot,
    getDemoServerSnapshot,
  );

  const currentUser = useMemo(
    () => state.customers.find((c) => c.id === state.currentUserId) ?? null,
    [state.customers, state.currentUserId],
  );

  return { ...state, currentUser };
}

