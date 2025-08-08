import { queryOptions, infiniteQueryOptions } from "@tanstack/react-query";
import { adminService, type BetaSignupFilter } from "../../services/admin";
import { queryKeys } from "../keys";

/**
 * Query options for beta signups list
 */
export const betaSignupsQueryOptions = (filter: BetaSignupFilter = {}) =>
  queryOptions({
    queryKey: queryKeys.admin.betaSignups.list(filter),
    queryFn: () => adminService.getBetaSignups(filter),
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 5 * 60 * 1000, // 5 minutes (formerly cacheTime)
  });

/**
 * Query options for beta signup stats
 */
export const betaSignupStatsQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.admin.betaSignups.stats(),
    queryFn: () => adminService.getBetaSignupStats(),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });

/**
 * Infinite query for paginated beta signups
 */
export const betaSignupsInfiniteQueryOptions = (
  baseFilter: Omit<BetaSignupFilter, "limit" | "offset"> = {},
  limit = 20,
) =>
  infiniteQueryOptions({
    queryKey: queryKeys.admin.betaSignups.list({
      ...baseFilter,
      infinite: true,
    }),
    queryFn: ({ pageParam = 0 }) =>
      adminService.getBetaSignups({
        ...baseFilter,
        limit,
        offset: pageParam as number,
      }),
    getNextPageParam: (lastPage, allPages) => {
      const totalFetched = allPages.length * limit;
      if (totalFetched >= lastPage.total) {
        return undefined;
      }
      return totalFetched;
    },
    initialPageParam: 0,
    staleTime: 2 * 60 * 1000,
  });
