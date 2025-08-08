import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adminService } from "../../services/admin";
import { queryKeys } from "../keys";

/**
 * Mutation for sending emails to beta signups
 */
export const useSendEmailMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      userIds,
      subject,
      body,
    }: {
      userIds: string[];
      subject: string;
      body: string;
    }) => adminService.sendEmail(userIds, subject, body),
    onSuccess: () => {
      // Optionally invalidate queries after successful email send
      // queryClient.invalidateQueries({ queryKey: queryKeys.admin.betaSignups.all() });
    },
    onError: (error) => {
      console.error("Failed to send email:", error);
    },
  });
};

/**
 * Mutation for deleting a single beta signup
 */
export const useDeleteBetaSignupMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (signupId: string) => adminService.deleteBetaSignup(signupId),
    onSuccess: () => {
      // Invalidate all beta signup queries
      queryClient.invalidateQueries({
        queryKey: queryKeys.admin.betaSignups.all(),
      });
    },
    onError: (error) => {
      console.error("Failed to delete signup:", error);
    },
  });
};

/**
 * Mutation for deleting multiple beta signups
 */
export const useDeleteBetaSignupsMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (signupIds: string[]) =>
      adminService.deleteBetaSignups(signupIds),
    onSuccess: () => {
      // Invalidate all beta signup queries
      queryClient.invalidateQueries({
        queryKey: queryKeys.admin.betaSignups.all(),
      });
    },
    onError: (error) => {
      console.error("Failed to delete signups:", error);
    },
  });
};

/**
 * Mutation for exporting beta signups
 */
export const useExportBetaSignupsMutation = () => {
  return useMutation({
    mutationFn: async ({
      format,
      filter,
      filename,
    }: {
      format: "csv" | "json";
      filter?: Parameters<typeof adminService.exportBetaSignups>[1];
      filename?: string;
    }) => {
      const blob = await adminService.exportBetaSignups(format, filter);
      const defaultFilename = `beta-signups-${new Date().toISOString().split("T")[0]}.${format}`;
      adminService.downloadExport(blob, filename || defaultFilename);
      return blob;
    },
    onError: (error) => {
      console.error("Failed to export signups:", error);
    },
  });
};
