import { queryOptions } from "@tanstack/react-query";

import { loadAppMode } from "@/lib/api/app-mode";
import { queryKeys } from "@/lib/query/keys";

/**
 * Keeps the default five-minute stale time. After that, coming back to the app refetches
 * it, so a switch made on the web shows up here.
 */
export const appModeQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.appMode(),
    queryFn: loadAppMode,
  });
