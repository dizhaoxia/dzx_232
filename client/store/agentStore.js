'use client';

import { create } from 'zustand';
import Cookies from 'js-cookie';

const useAgentStore = create((set, get) => ({
  agent: null,
  token: '',
  conversations: [],
  currentConversationId: null,
  messages: [],
  socketConnected: false,
  typingVisitorId: null,

  login: (agent, token) => {
    Cookies.set('token', token, { expires: 7, path: '/' });
    set({ agent, token });
  },

  logout: () => {
    Cookies.remove('token');
    set({
      agent: null,
      token: '',
      conversations: [],
      currentConversationId: null,
      messages: [],
      socketConnected: false,
      typingVisitorId: null,
    });
  },

  setConversations: (convs) => set({ conversations: convs }),

  addConversation: (conv) =>
    set((state) => {
      const exists = state.conversations.some((c) => c._id === conv._id);
      if (exists) {
        return {
          conversations: state.conversations.map((c) =>
            c._id === conv._id ? { ...c, ...conv } : c
          ),
        };
      }
      return { conversations: [conv, ...state.conversations] };
    }),

  updateConversation: (conv) =>
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c._id === conv._id ? { ...c, ...conv } : c
      ),
    })),

  removeConversation: (id) =>
    set((state) => ({
      conversations: state.conversations.filter((c) => c._id !== id),
      currentConversationId:
        state.currentConversationId === id ? null : state.currentConversationId,
      messages: state.currentConversationId === id ? [] : state.messages,
    })),

  setCurrentConversation: (id) =>
    set((state) => {
      const conv = state.conversations.find((c) => c._id === id);
      if (conv && conv.unreadCount) {
        return {
          currentConversationId: id,
          conversations: state.conversations.map((c) =>
            c._id === id ? { ...c, unreadCount: 0 } : c
          ),
        };
      }
      return { currentConversationId: id };
    }),

  addMessage: (msg) =>
    set((state) => {
      const isCurrent = msg.conversationId === state.currentConversationId;

      let messages = state.messages;
      if (isCurrent) {
        const exists = state.messages.some(
          (m) => m._id === msg._id || m.tempId === msg.tempId
        );
        if (exists) {
          messages = state.messages.map((m) =>
            m._id === msg._id || m.tempId === msg.tempId
              ? { ...m, ...msg, tempId: undefined }
              : m
          );
        } else {
          messages = [...state.messages, msg];
        }
      }

      const conversations = state.conversations.map((c) => {
        if (c._id === msg.conversationId) {
          return {
            ...c,
            lastMessage: msg.content,
            lastMessageTime: msg.createdAt || msg.timestamp || new Date().toISOString(),
            unreadCount: isCurrent ? 0 : (c.unreadCount || 0) + ((msg.sender || msg.senderType) === 'visitor' ? 1 : 0),
          };
        }
        return c;
      });

      conversations.sort((a, b) => {
        const timeA = new Date(a.lastMessageTime || a.createdAt).getTime();
        const timeB = new Date(b.lastMessageTime || b.createdAt).getTime();
        return timeB - timeA;
      });

      return { messages, conversations };
    }),

  setMessages: (msgs) => set({ messages: msgs }),

  setSocketConnected: (bool) => set({ socketConnected: bool }),

  setTypingVisitor: (id) => set({ typingVisitorId: id }),
}));

export default useAgentStore;
