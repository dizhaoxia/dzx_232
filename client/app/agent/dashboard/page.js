'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import ConversationList from '@/components/agent/ConversationList';
import AgentChatWindow from '@/components/agent/AgentChatWindow';
import useAgentStore from '@/store/agentStore';
import { createAgentSocket, disconnectAgentSocket, getAgentSocket } from '@/lib/socket';
import api from '@/lib/api';

export default function AgentDashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('online');
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const {
    agent,
    token,
    conversations,
    currentConversationId,
    messages,
    socketConnected,
    typingVisitorId,
    setConversations,
    addConversation,
    updateConversation,
    removeConversation,
    setCurrentConversation,
    addMessage,
    setMessages,
    setSocketConnected,
    setTypingVisitor,
    login,
    logout,
  } = useAgentStore();

  useEffect(() => {
    const existingToken = Cookies.get('token');
    const currentToken = token || existingToken;

    if (!currentToken) {
      router.replace('/agent/login');
      return;
    }

    const init = async () => {
      try {
        const meRes = await api.get('/auth/me');
        if (meRes.data?.success || meRes.data?.agent) {
          const agentData = meRes.data.data?.agent || meRes.data.agent || meRes.data;
          if (!agent) {
            login(agentData, currentToken);
          }
        }
      } catch (err) {
        console.error('获取用户信息失败:', err);
        if (err.response?.status === 401) {
          logout();
          router.replace('/agent/login');
          return;
        }
      }

      try {
        const convRes = await api.get('/conversations');
        if (convRes.data?.conversations || convRes.data?.data?.conversations) {
          const convs = convRes.data.conversations || convRes.data.data?.conversations || [];
          setConversations(convs);
        }
      } catch (err) {
        console.error('加载会话列表失败:', err);
      }

      const socket = createAgentSocket(currentToken);

      socket.on('connect', () => {
        setSocketConnected(true);
        socket.emit('agent:join', {});
      });

      socket.on('disconnect', () => {
        setSocketConnected(false);
      });

      socket.on('agent:joined', (data) => {
        if (data?.conversations) {
          setConversations(data.conversations);
        }
      });

      socket.on('conversation:new', (data) => {
        if (data?.conversation) {
          addConversation(data.conversation);
        }
      });

      socket.on('conversation:assigned', (data) => {
        if (data?.conversation) {
          addConversation(data.conversation);
        }
      });

      socket.on('message:new', (data) => {
        if (data?.message) {
          addMessage(data.message);
        }
      });

      socket.on('message:sent', (data) => {
        if (data?.message) {
          addMessage(data.message);
        }
      });

      socket.on('conversation:updated', (data) => {
        if (data?.conversation) {
          updateConversation(data.conversation);
        }
      });

      socket.on('conversation:ended', (data) => {
        if (data?.conversation) {
          updateConversation(data.conversation);
          if (data.conversation._id === currentConversationId || data.conversation.id === currentConversationId) {
            setTypingVisitor(null);
          }
        }
      });

      socket.on('visitor:typing', (data) => {
        if (data?.conversationId === currentConversationId) {
          setTypingVisitor(data?.isTyping ? data.visitorId : null);
          if (data?.isTyping) {
            setTimeout(() => {
              setTypingVisitor((prev) =>
                prev === data.visitorId ? null : prev
              );
            }, 3000);
          }
        }
      });

      setLoading(false);
    };

    init();

    return () => {
      disconnectAgentSocket();
    };
  }, []);

  const handleSelectConversation = async (id) => {
    if (currentConversationId === id) return;

    setCurrentConversation(id);
    setTypingVisitor(null);
    setMessages([]);

    try {
      const res = await api.get(`/conversations/${id}/messages`);
      if (res.data?.messages || res.data?.data?.messages) {
        const msgs = res.data.messages || res.data.data?.messages || [];
        setMessages(msgs);
      }
    } catch (err) {
      console.error('加载消息失败:', err);
    }
  };

  const handleSendMessage = async (content) => {
    if (!currentConversationId) return;

    const tempId = `temp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const tempMessage = {
      _id: tempId,
      tempId,
      conversationId: currentConversationId,
      sender: 'agent',
      senderId: agent?._id || agent?.id,
      senderName: agent?.name,
      content,
      createdAt: new Date().toISOString(),
    };

    addMessage(tempMessage);

    const socket = getAgentSocket();
    const currentToken = token || Cookies.get('token');
    if (socket) {
      socket.emit('agent:sendMessage', {
        conversationId: currentConversationId,
        content,
        tempId,
        auth: { token: currentToken },
      });
    }
  };

  const handleEndConversation = (id) => {
    const socket = getAgentSocket();
    if (socket) {
      socket.emit('agent:endConversation', {
        conversationId: id,
        auth: { token: Cookies.get('token') },
      });
    }
  };

  const handleStatusChange = async (newStatus) => {
    setStatus(newStatus);
    const socket = getAgentSocket();
    if (socket) {
      socket.emit('agent:updateStatus', {
        status: newStatus,
        auth: { token: Cookies.get('token') },
      });
    }
  };

  const handleLogout = () => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = () => {
    disconnectAgentSocket();
    logout();
    setShowLogoutConfirm(false);
    router.push('/agent/login');
  };

  const currentConversation = conversations.find((c) => c._id === currentConversationId);
  const isTyping = typingVisitorId && typingVisitorId === currentConversation?.visitorId;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center">
          <div className="w-16 h-16 border-4 border-primary-200 border-t-primary-500 rounded-full animate-spin mb-4"></div>
          <p className="text-gray-500">正在加载工作台...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex bg-gray-100 overflow-hidden">
      <div className="w-80 flex-shrink-0">
        <ConversationList
          conversations={conversations}
          currentConversationId={currentConversationId}
          onSelect={handleSelectConversation}
          status={status}
          onStatusChange={handleStatusChange}
          onLogout={handleLogout}
          agentInfo={agent}
          socketConnected={socketConnected}
        />
      </div>

      <div className="flex-1">
        <AgentChatWindow
          conversation={currentConversation}
          messages={messages}
          onSendMessage={handleSendMessage}
          onEndConversation={handleEndConversation}
          isTyping={!!isTyping}
          disabled={!socketConnected || currentConversation?.status === 'ended'}
        />
      </div>

      {showLogoutConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-8 w-8 text-gray-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">确认退出登录？</h3>
              <p className="text-gray-500 text-sm">
                退出后将断开当前连接，需要重新登录才能使用
              </p>
            </div>
            <div className="flex space-x-3">
              <button
                onClick={() => setShowLogoutConfirm(false)}
                className="flex-1 btn-secondary"
              >
                取消
              </button>
              <button
                onClick={confirmLogout}
                className="flex-1 btn-danger"
              >
                确认退出
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
