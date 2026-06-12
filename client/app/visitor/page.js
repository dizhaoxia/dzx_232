'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import ChatWindow from '@/components/visitor/ChatWindow';
import useVisitorStore from '@/store/visitorStore';
import { createVisitorSocket, disconnectVisitorSocket, getVisitorSocket } from '@/lib/socket';
import api from '@/lib/api';

export default function VisitorPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const {
    initVisitor,
    setConversation,
    addMessage,
    setMessages,
    setSocketConnected,
    setAgentOnline,
    setTyping,
    conversation,
    visitorId,
    reset,
  } = useVisitorStore();

  useEffect(() => {
    const vid = initVisitor();

    const socket = createVisitorSocket(vid);

    socket.on('connect', () => {
      setSocketConnected(true);
      socket.emit('visitor:join', { visitorId: vid });
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
    });

    socket.on('visitor:joined', (data) => {
      if (data.conversation) {
        setConversation(data.conversation);
        if (data.conversation.status === 'active') {
          setAgentOnline(true);
        }
      }
    });

    socket.on('conversation:current', (data) => {
      if (data.conversation) {
        setConversation(data.conversation);
        if (data.conversation.status === 'active') {
          setAgentOnline(true);
        }
      }
      if (data.messages) {
        setMessages(data.messages);
      }
    });

    socket.on('conversation:assigned', (data) => {
      setConversation(data.conversation);
      setAgentOnline(true);
      setTyping(false);
    });

    socket.on('message:new', (data) => {
      if (data.message) {
        addMessage(data.message);
      }
    });

    socket.on('message:sent', (data) => {
      if (data.message) {
        addMessage(data.message);
      }
    });

    socket.on('agent:typing', (data) => {
      setTyping(data?.isTyping ?? true);
      if (data?.isTyping) {
        setTimeout(() => setTyping(false), 3000);
      }
    });

    socket.on('conversation:ended', (data) => {
      setAgentOnline(false);
      setTyping(false);
      if (data?.conversation) {
        setConversation(data.conversation);
      }
    });

    const loadConversation = async () => {
      try {
        const res = await api.get(`/conversations/visitor/${vid}/conversation`);
        if (res.data?.conversation) {
          setConversation(res.data.conversation);
          if (res.data.conversation.status === 'active') {
            setAgentOnline(true);
          }
        }
        if (res.data?.messages) {
          setMessages(res.data.messages);
        }
      } catch (err) {
        console.error('加载会话失败:', err);
      } finally {
        setLoading(false);
      }
    };

    loadConversation();

    return () => {
      disconnectVisitorSocket();
    };
  }, []);

  const handleEndConversation = () => {
    setShowEndConfirm(true);
  };

  const confirmEndConversation = async () => {
    try {
      const socket = getVisitorSocket();
      if (socket && conversation) {
        socket.emit('visitor:endConversation', {
          conversationId: conversation._id || conversation.id,
        });
      }
    } catch (err) {
      console.error('结束会话失败:', err);
    } finally {
      setShowEndConfirm(false);
      setTimeout(() => {
        reset();
        router.push('/');
      }, 500);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-indigo-50">
        <div className="flex flex-col items-center">
          <div className="w-16 h-16 border-4 border-primary-200 border-t-primary-500 rounded-full animate-spin mb-4"></div>
          <p className="text-gray-500">正在连接客服...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto h-[calc(100vh-4rem)] md:h-[calc(100vh-4rem)]">
        <ChatWindow onEndConversation={handleEndConversation} />
      </div>

      {showEndConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 animate-in">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-8 w-8 text-yellow-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">确认结束对话？</h3>
              <p className="text-gray-500 text-sm">
                结束后将无法继续本次对话，如有需要可重新发起咨询
              </p>
            </div>
            <div className="flex space-x-3">
              <button
                onClick={() => setShowEndConfirm(false)}
                className="flex-1 btn-secondary"
              >
                继续对话
              </button>
              <button
                onClick={confirmEndConversation}
                className="flex-1 btn-danger"
              >
                确认结束
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
