import { useQuery, queryOptions } from "@tanstack/react-query";
import { adminService, type BetaSignupFilter } from "../services/admin";

const betaSignupsQueryOptions = (filter: BetaSignupFilter = {}) =>
  queryOptions({
    queryKey: ["queries", "admin", "beta-signups", "list", filter],
    queryFn: () => adminService.getBetaSignups(filter),
    staleTime: 10 * 60 * 1000, // 10 minutes - admin data changes infrequently
    gcTime: 15 * 60 * 1000, // 15 minutes garbage collection
    refetchOnWindowFocus: false, // Prevent unnecessary refetches
    refetchOnMount: "always", // Always fetch fresh data when component mounts
  });

export const useBetaSignups = (filter: BetaSignupFilter = {}) => {
  return useQuery(betaSignupsQueryOptions(filter));
};
