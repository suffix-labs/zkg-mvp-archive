/**
 * Admin queries barrel export
 * Exports all admin-related query utilities, hooks, and mutations
 */

// Query options
export {
  betaSignupsQueryOptions,
  betaSignupStatsQueryOptions,
  betaSignupsInfiniteQueryOptions,
} from "./betaSignups.queries";

// Hooks
export {
  useBetaSignups,
  useBetaSignupStats,
  useBetaSignupsInfinite,
  useBetaSignupsSuspense,
} from "./betaSignups.hooks";

// Mutations
export {
  useSendEmailMutation,
  useDeleteBetaSignupMutation,
  useDeleteBetaSignupsMutation,
  useExportBetaSignupsMutation,
} from "./betaSignups.mutations";

// Optimistic updates
export {
  useOptimisticDeleteBetaSignup,
  useOptimisticDeleteBetaSignups,
} from "./betaSignups.optimistic";

// Prefetching utilities
export {
  prefetchAdminDashboard,
  prefetchBetaSignups,
  prefetchBetaSignupStats,
  ensureFreshAdminData,
} from "./betaSignups.prefetch";
