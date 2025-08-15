import React, { useState } from "react";
import { AppLayout } from "../components/AppLayout";
import { useAuth } from "../hooks/useAuth";
import { useAgentChat } from "../hooks/useAgentChat";

interface Message {
  role: "user" | "agent";
  content: string;
  proof_used?: boolean;
}

const ChatPage: React.FC = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const chatMutation = useAgentChat();

  const sendMessage = () => {
    if (!input.trim() || !user) return;

    // Add user message
    const userMessage: Message = { role: "user", content: input };
    setMessages((prev) => [...prev, userMessage]);

    // Send to backend
    chatMutation.mutate(
      {
        message: input,
        user_id: user.id,
      },
      {
        onSuccess: (response) => {
          const agentMessage: Message = {
            role: "agent",
            content: response.response,
            proof_used: response.proof_used,
          };
          setMessages((prev) => [...prev, agentMessage]);
        },
        onError: () => {
          const errorMessage: Message = {
            role: "agent",
            content:
              "I encountered an error processing your message. Please try again.",
          };
          setMessages((prev) => [...prev, errorMessage]);
        },
      },
    );

    setInput("");
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto p-4">
        <div className="bg-white rounded-lg shadow-md h-[600px] flex flex-col">
          {/* Header */}
          <div className="border-b border-gray-200 p-4">
            <h2 className="text-xl font-bold text-gray-900">ZK Agent</h2>
            <p className="text-sm text-gray-600">
              Ask questions about your genetic data. All responses are backed by
              zero-knowledge proofs.
            </p>
          </div>

          {/* Chat messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 && (
              <div className="text-center text-gray-500 mt-8">
                <div className="w-16 h-16 mx-auto mb-4 text-gray-400">
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                    />
                  </svg>
                </div>
                <p>
                  Start a conversation! Try asking: "Do I have BRCA1 variants?"
                </p>
              </div>
            )}

            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] p-3 rounded-lg ${
                    msg.role === "user"
                      ? "bg-blue-500 text-white"
                      : "bg-gray-100 text-gray-900"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <strong className="text-sm">
                        {msg.role === "user" ? "You" : "ZK Agent"}
                      </strong>
                      <div className="mt-1 whitespace-pre-wrap">
                        {msg.content}
                      </div>
                    </div>
                  </div>
                  {msg.proof_used && (
                    <div className="mt-2 text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                      ✅ Cryptographically Verified
                    </div>
                  )}
                </div>
              </div>
            ))}

            {chatMutation.isPending && (
              <div className="flex justify-start">
                <div className="bg-gray-100 text-gray-900 p-3 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-500"></div>
                    <span>ZK Agent is thinking...</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="border-t border-gray-200 p-4">
            <div className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyPress}
                placeholder="Ask about your BRCA1 variants, genetic data, or health information..."
                className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                disabled={chatMutation.isPending}
              />
              <button
                onClick={sendMessage}
                disabled={!input.trim() || chatMutation.isPending}
                className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Send
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Currently supports BRCA1 analysis. Your raw genetic data never
              leaves our secure environment.
            </p>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default ChatPage;
