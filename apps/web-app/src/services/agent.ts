import { apiRequest } from '../utils/api';

export interface ChatRequest {
  message: string;
  user_id: string;
}

export interface ChatResponse {
  response: string;
  proof_used: boolean;
}

export const agentService = {
  /**
   * Send a message to the AI agent and get a response
   */
  async chat(request: ChatRequest): Promise<ChatResponse> {
    const response = await apiRequest<{
      data: ChatResponse;
      message: string;
      success: boolean;
    }>('/api/agent/chat', {
      method: 'POST',
      body: JSON.stringify(request),
    });
    
    return response.data;
  },
};