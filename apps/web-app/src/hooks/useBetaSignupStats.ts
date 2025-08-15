import { useQuery, queryOptions } from "@tanstack/react-query";
import { adminService } from "../services/admin";

const betaSignupStatsQueryOptions = () =>
  queryOptions({
    queryKey: ["queries", "admin", "beta-signups", "stats"],
    queryFn: () => adminService.getBetaSignupStats(),
    staleTime: 15 * 60 * 1000, // 15 minutes - stats change even less frequently
    gcTime: 20 * 60 * 1000, // 20 minutes garbage collection
    refetchOnWindowFocus: false, // Prevent unnecessary refetches
    refetchOnMount: "always", // Always fetch fresh data when component mounts
  });

export const useBetaSignupStats = () => {
  return useQuery(betaSignupStatsQueryOptions());
};
