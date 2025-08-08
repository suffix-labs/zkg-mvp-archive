import { QueryClient } from "@tanstack/react-query";
import {
  betaSignupsQueryOptions,
  betaSignupStatsQueryOptions,
} from "./betaSignups.queries";

/**
 * Prefetch admin dashboard data
 * Useful for preloading data before navigation
 */
export const prefetchAdminDashboard = async (queryClient: QueryClient) => {
  // Prefetch both queries in parallel
  await Promise.all([
    queryClient.prefetchQuery(
      betaSignupsQueryOptions({ limit: 100, offset: 0 }),
    ),
    queryClient.prefetchQuery(betaSignupStatsQueryOptions()),
  ]);
};

/**
 * Prefetch beta signups with specific filters
 */
export const prefetchBetaSignups = async (
  queryClient: QueryClient,
  filter: Parameters<typeof betaSignupsQueryOptions>[0] = {},
) => {
  return queryClient.prefetchQuery(betaSignupsQueryOptions(filter));
};

/**
 * Prefetch beta signup stats
 */
export const prefetchBetaSignupStats = async (queryClient: QueryClient) => {
  return queryClient.prefetchQuery(betaSignupStatsQueryOptions());
};

/**
 * Ensure fresh data for admin dashboard
 * This will invalidate and refetch if data is stale
 */
export const ensureFreshAdminData = async (queryClient: QueryClient) => {
  await queryClient.invalidateQueries({
    queryKey: ["queries", "admin"],
    refetchType: "all",
  });
};

/**
 * Example usage in a route loader or navigation handler:
 *
 * // In a route loader (React Router v6)
 * export const adminLoader = ({ queryClient }) => async () => {
 *   await prefetchAdminDashboard(queryClient);
 *   return null;
 * };
 *
 * // In a navigation handler
 * const handleNavigateToAdmin = async () => {
 *   await prefetchAdminDashboard(queryClient);
 *   navigate('/admin');
 * };
 *
 * // With Next.js
 * export async function getServerSideProps() {
 *   const queryClient = new QueryClient();
 *   await prefetchAdminDashboard(queryClient);
 *
 *   return {
 *     props: {
 *       dehydratedState: dehydrate(queryClient),
 *     },
 *   };
 * }
 */
