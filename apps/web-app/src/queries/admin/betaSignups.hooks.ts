import {
  useQuery,
  useInfiniteQuery,
  useSuspenseQuery,
} from "@tanstack/react-query";
import type { BetaSignupFilter } from "../../services/admin";
import {
  betaSignupsQueryOptions,
  betaSignupStatsQueryOptions,
  betaSignupsInfiniteQueryOptions,
} from "./betaSignups.queries";

/**
 * Hook to fetch beta signups list
 */
export const useBetaSignups = (filter: BetaSignupFilter = {}) => {
  return useQuery(betaSignupsQueryOptions(filter));
};

/**
 * Hook to fetch beta signup stats
 */
export const useBetaSignupStats = () => {
  return useQuery(betaSignupStatsQueryOptions());
};

/**
 * Hook for infinite scrolling beta signups
 */
export const useBetaSignupsInfinite = (
  baseFilter: Omit<BetaSignupFilter, "limit" | "offset"> = {},
  limit = 20,
) => {
  return useInfiniteQuery(betaSignupsInfiniteQueryOptions(baseFilter, limit));
};

/**
 * Suspense-enabled hook for beta signups
 */
export const useBetaSignupsSuspense = (filter: BetaSignupFilter = {}) => {
  return useSuspenseQuery(betaSignupsQueryOptions(filter));
};
