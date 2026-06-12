'use client';

import { create } from 'zustand';
import { getVisitorId, resetVisitorId } from '@/utils/visitorId';

const useVisitorStore = create((set) => ({
  visitorId: '',
  conversation: null,
  messages: [],
  socketConnected: false,
  agentOnline: false,
  isTyping: false,

  initVisitor: () => {
    const visitorId = getVisitorId();
    set({ visitorId });
    return visitorId;
  },

  setConversation: (conv) => set({ conversation: conv }),

  addMessage: (msg) =>
    set((state) => {
      const normalizedMsg = {
        ...msg,
        sender: msg.sender || msg.senderType,
        createdAt: msg.createdAt || msg.timestamp,
      };
      const exists = state.messages.some((m) => m._id === normalizedMsg._id || m.tempId === normalizedMsg.tempId);
      if (exists) {
        return {
          messages: state.messages.map((m) =>
            (m._id === normalizedMsg._id || m.tempId === normalizedMsg.tempId) ? { ...m, ...normalizedMsg, tempId: undefined } : m
          ),
        };
      }
      return { messages: [...state.messages, normalizedMsg] };
    }),

  setMessages: (msgs) => set({ messages: msgs }),

  setSocketConnected: (bool) => set({ socketConnected: bool }),

  setAgentOnline: (bool) => set({ agentOnline: bool }),

  setTyping: (bool) => set({ isTyping: bool }),

  reset: () => {
    resetVisitorId();
    set({
      visitorId: '',
      conversation: null,
      messages: [],
      socketConnected: false,
      agentOnline: false,
      isTyping: false,
    });
  },
}));

export default useVisitorStore;
