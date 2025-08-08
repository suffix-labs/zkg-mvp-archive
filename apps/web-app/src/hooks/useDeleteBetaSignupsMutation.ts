import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adminService } from "../services/admin";

export const useDeleteBetaSignupsMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (signupIds: string[]) =>
      adminService.deleteBetaSignups(signupIds),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["queries", "admin", "beta-signups"],
      });
    },
    onError: (error) => {
      console.error("Failed to delete signups:", error);
    },
  });
};
