import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useCallback } from "react";

import { isFeatureEnabledInMode, type AppFeatureKey, type AppModeId } from "@shared/app-mode";

import { saveAppMode } from "@/lib/api/app-mode";
import { appModeQueryOptions } from "@/lib/query/app-mode";

/**
 * The user's app mode, the mobile counterpart of the web's `useAppMode()`. It suspends
 * until the mode loads; the tabs layout loads it before any tab shows, so screens under
 * the tabs read it without waiting.
 */
export function useAppMode() {
  const queryClient = useQueryClient();
  const { queryKey } = appModeQueryOptions();
  const { data: mode } = useSuspenseQuery(appModeQueryOptions());

  const mutation = useMutation({
    mutationFn: saveAppMode,
    // The switch and the tabs change at once; a failed save puts them back.
    onMutate: async (next: AppModeId) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      queryClient.setQueryData(queryKey, next);
      return { previous };
    },
    onError: (_error, _next, context) => {
      if (context?.previous) queryClient.setQueryData(queryKey, context.previous);
    },
  });

  const isFeatureEnabled = useCallback((feature: AppFeatureKey) => isFeatureEnabledInMode(mode, feature), [mode]);

  return {
    mode,
    isBillsMode: mode === "bills",
    isFeatureEnabled,
    setMode: mutation.mutate,
    saving: mutation.isPending,
    error: mutation.error?.message ?? null,
    clearError: mutation.reset,
  };
}
