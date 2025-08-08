import { useQuery, queryOptions } from "@tanstack/react-query";
import { adminService, type BetaSignupFilter } from "../services/admin";

const betaSignupsQueryOptions = (filter: BetaSignupFilter = {}) =>
  queryOptions({
    queryKey: ["queries", "admin", "beta-signups", "list", filter],
    queryFn: () => adminService.getBetaSignups(filter),
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });

export const useBetaSignups = (filter: BetaSignupFilter = {}) => {
  return useQuery(betaSignupsQueryOptions(filter));
};
