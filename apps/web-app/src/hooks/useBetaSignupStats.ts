import { useQuery, queryOptions } from "@tanstack/react-query";
import { adminService } from "../services/admin";

const betaSignupStatsQueryOptions = () =>
  queryOptions({
    queryKey: ["queries", "admin", "beta-signups", "stats"],
    queryFn: () => adminService.getBetaSignupStats(),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

export const useBetaSignupStats = () => {
  return useQuery(betaSignupStatsQueryOptions());
};
