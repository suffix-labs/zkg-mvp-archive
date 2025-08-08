import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adminService } from "../services/admin";

export const useDeleteBetaSignupMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (signupId: string) => adminService.deleteBetaSignup(signupId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["queries", "admin", "beta-signups"],
      });
    },
    onError: (error) => {
      console.error("Failed to delete signup:", error);
    },
  });
};
