import { useMutation } from "@tanstack/react-query";
import { adminService } from "../services/admin";

export const useSendEmailMutation = () => {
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
    onError: (error) => {
      console.error("Failed to send email:", error);
    },
  });
};
