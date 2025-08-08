import { useMutation } from "@tanstack/react-query";
import { adminService } from "../services/admin";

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
