import { queryOptions } from "@tanstack/react-query";

import { loadSetupSettings } from "@/lib/api/preferences";
import { queryKeys } from "@/lib/query/keys";

/** The stored preferences the setup screen starts from. Read once: the screen keeps its own picks. */
export const setupSettingsQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.setupSettings(),
    queryFn: loadSetupSettings,
    staleTime: Infinity,
  });
