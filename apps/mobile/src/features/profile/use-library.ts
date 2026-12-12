import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "../../store/session";
import { type LibraryScope, createLibraryStorage, libraryScopeKey } from "./library-storage";

const storage = createLibraryStorage(AsyncStorage);
type Snapshot = {
  context: string;
  ids: number[];
  loading: boolean;
  error: unknown;
  pending: boolean;
};
export function useLibraryFavorites() {
  const userId = useSession((state) => state.user?.id);
  const kidId = useSession((state) => state.kid?.id);
  const epoch = useSession((state) => state.epoch);
  const scope: LibraryScope | null = userId && kidId ? { userId, kidId } : null;
  const scopeKey = scope ? libraryScopeKey(scope) : "signed-out";
  const context = `${scopeKey}:${epoch}`;
  const current = useRef(context);
  current.current = context;
  const [retry, setRetry] = useState(0);
  const [snapshot, setSnapshot] = useState<Snapshot>({
    context,
    ids: [],
    loading: true,
    error: null,
    pending: false,
  });
  useFocusEffect(
    useCallback(() => {
      setRetry((value) => value + 1);
    }, []),
  );
  // A retry reloads the same scope after a failed device write or a navigation return.
  // biome-ignore lint/correctness/useExhaustiveDependencies: retry deliberately invalidates the device read without changing its scope.
  useEffect(() => {
    let cancelled = false;
    setSnapshot({ context, ids: [], loading: !!userId && !!kidId, error: null, pending: false });
    if (userId && kidId) {
      void storage
        .load({ userId, kidId })
        .then((ids) => {
          if (!cancelled && current.current === context)
            setSnapshot({ context, ids, loading: false, error: null, pending: false });
        })
        .catch((error: unknown) => {
          if (!cancelled && current.current === context)
            setSnapshot({ context, ids: [], loading: false, error, pending: false });
        });
    }
    return () => {
      cancelled = true;
    };
  }, [context, kidId, userId, retry]);
  const state =
    snapshot.context === context
      ? snapshot
      : { context, ids: [], loading: !!scope, error: null, pending: false };
  async function toggle(id: number) {
    if (!scope || state.loading || state.pending) return;
    const captured = context;
    setSnapshot((previous) => ({ ...previous, pending: true, error: null }));
    try {
      const ids = await storage.toggle(scope, id);
      if (current.current === captured)
        setSnapshot({ context: captured, ids, loading: false, error: null, pending: false });
    } catch (error) {
      if (current.current === captured)
        setSnapshot((previous) => ({ ...previous, pending: false, error }));
    }
  }
  return {
    ...state,
    isFavorite: (id: number) => state.ids.includes(id),
    toggle,
    refresh: () => setRetry((value) => value + 1),
  };
}
