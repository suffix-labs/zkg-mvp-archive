/**
 * Main export file for all React Query related utilities
 * This is the primary entry point for importing query-related functionality
 */

// Query keys factory - centralized query key management
export { queryKeys } from './keys';

// Admin queries, hooks, and mutations
export * from './admin';

// Re-export commonly used React Query hooks for convenience
// This allows importing from a single location: import { useQuery, useMutation } from '@/queries'
export {
  useQuery,
  useMutation,
  useQueryClient,
  useInfiniteQuery,
  useSuspenseQuery,
  useQueries,
  useSuspenseQueries,
  useMutationState,
  useIsFetching,
  useIsMutating,
} from '@tanstack/react-query';

// Re-export query utilities
export {
  queryOptions,
  infiniteQueryOptions,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';

// Re-export types that are commonly used
export type {
  UseQueryResult,
  UseMutationResult,
  UseInfiniteQueryResult,
  UseSuspenseQueryResult,
  QueryKey,
  QueryFunction,
  MutationFunction,
  QueryClientConfig,
} from '@tanstack/react-query';
