import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  adminService,
  type BetaSignup,
  type BetaSignupsResponse,
  type BetaSignupStats,
} from "../../services/admin";
import { queryKeys } from "../keys";

/**
 * Mutation with optimistic updates for deleting beta signups
 * This provides instant UI feedback while the server request is processing
 */
export const useOptimisticDeleteBetaSignup = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (signupId: string) => adminService.deleteBetaSignup(signupId),

    // Optimistically update the cache
    onMutate: async (signupId) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({
        queryKey: queryKeys.admin.betaSignups.all(),
      });

      // Snapshot the previous value
      const previousSignups = queryClient.getQueryData(
        queryKeys.admin.betaSignups.list(),
      );

      // Optimistically update to the new value
      queryClient.setQueryData(
        queryKeys.admin.betaSignups.list(),
        (old: BetaSignupsResponse | undefined) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.filter(
              (signup: BetaSignup) => signup.id !== signupId,
            ),
            total: old.total - 1,
          };
        },
      );

      // Return a context object with the snapshotted value
      return { previousSignups };
    },

    // If the mutation fails, use the context to roll back
    onError: (err, signupId, context) => {
      if (context?.previousSignups) {
        queryClient.setQueryData(
          queryKeys.admin.betaSignups.list(),
          context.previousSignups,
        );
      }
    },

    // Always refetch after error or success
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.admin.betaSignups.all(),
      });
    },
  });
};

/**
 * Mutation with optimistic updates for deleting multiple beta signups
 * Provides instant feedback for bulk delete operations
 */
export const useOptimisticDeleteBetaSignups = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (signupIds: string[]) =>
      adminService.deleteBetaSignups(signupIds),

    onMutate: async (signupIds) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({
        queryKey: queryKeys.admin.betaSignups.all(),
      });

      // Snapshot the previous values
      const previousSignups = queryClient.getQueryData(
        queryKeys.admin.betaSignups.list(),
      );
      const previousStats = queryClient.getQueryData(
        queryKeys.admin.betaSignups.stats(),
      );

      // Optimistically update the list
      queryClient.setQueryData(
        queryKeys.admin.betaSignups.list(),
        (old: BetaSignupsResponse | undefined) => {
          if (!old) return old;
          const idsToDelete = new Set(signupIds);
          return {
            ...old,
            data: old.data.filter(
              (signup: BetaSignup) => !idsToDelete.has(signup.id),
            ),
            total: old.total - signupIds.length,
          };
        },
      );

      // Optimistically update the stats
      queryClient.setQueryData(
        queryKeys.admin.betaSignups.stats(),
        (old: BetaSignupStats | undefined) => {
          if (!old) return old;
          return {
            ...old,
            total: Math.max(0, old.total - signupIds.length),
          };
        },
      );

      // Return a context object with the snapshotted values
      return { previousSignups, previousStats };
    },

    // If the mutation fails, roll back to the previous values
    onError: (err, signupIds, context) => {
      if (context?.previousSignups) {
        queryClient.setQueryData(
          queryKeys.admin.betaSignups.list(),
          context.previousSignups,
        );
      }
      if (context?.previousStats) {
        queryClient.setQueryData(
          queryKeys.admin.betaSignups.stats(),
          context.previousStats,
        );
      }
    },

    // Always refetch after error or success to ensure consistency
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.admin.betaSignups.all(),
      });
    },
  });
};
