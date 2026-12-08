"use client";

import {
  DEMO_SCHOOL,
  DEMO_TEACHER,
  type WorkspaceRole,
  type WorkspaceStore,
  createWorkspaceStore,
} from "@/lib/workspace-store";
import {
  type ReactNode,
  createContext,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";

const Context = createContext<WorkspaceStore | null>(null);
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => createWorkspaceStore());
  return <Context.Provider value={store}>{children}</Context.Provider>;
}
export function useWorkspace(role: WorkspaceRole) {
  const store = useContext(Context);
  if (!store) throw new Error("WorkspaceProvider is required");
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const actor = role === "teacher" ? DEMO_TEACHER : DEMO_SCHOOL;
  // biome-ignore lint/correctness/useExhaustiveDependencies: Each external-store snapshot invalidates the scoped projection.
  const state = useMemo(() => store.view(actor), [store, snapshot, actor]);
  return { store, actor, state };
}
