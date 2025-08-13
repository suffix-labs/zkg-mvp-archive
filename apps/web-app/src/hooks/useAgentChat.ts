import { useMutation } from "@tanstack/react-query";
import { agentService, type ChatRequest } from "../services/agent";

export const useAgentChat = () => {
  return useMutation({
    mutationFn: (request: ChatRequest) => agentService.chat(request),
    onError: (error) => {
      console.error("Failed to send message to agent:", error);
    },
  });
};
