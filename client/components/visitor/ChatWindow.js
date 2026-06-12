'use client';

import { useState, useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble';
import useVisitorStore from '@/store/visitorStore';

export default function ChatWindow({ onEndConversation }) {
  const messagesRef = useRef(null);
  const inputRef = useRef(null);
  const {
    conversation,
    messages,
    socketConnected,
    agentOnline,
    isTyping,
  } = useVisitorStore();

  const [inputValue, setInputValue] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSend = async () => {
    const content = inputValue.trim();
    if (!content || sending || !socketConnected) return;

    setSending(true);
    const tempId = `temp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const tempMessage = {
      _id: tempId,
      tempId,
      sender: 'visitor',
      content,
      createdAt: new Date().toISOString(),
    };

    useVisitorStore.getState().addMessage(tempMessage);
    setInputValue('');

    try {
      const socket = require('@/lib/socket').getVisitorSocket();
      if (socket) {
        socket.emit('visitor:message', { content, tempId });
      }
    } catch (error) {
      console.error('发送消息失败:', error);
    } finally {
      setSending(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatTime = (dateStr) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="flex flex-col h-full bg-gradient-to-b from-gray-50 to-white rounded-2xl shadow-xl overflow-hidden">
      <div className="bg-gradient-to-r from-primary-500 to-primary-600 px-6 py-4 flex items-center justify-between shadow-md">
        <div className="flex items-center">
          <div className="w-10 h-10 bg-white/20 backdrop-blur rounded-full flex items-center justify-center mr-3">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6 text-white"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
              />
            </svg>
          </div>
          <div>
            <h2 className="text-white font-semibold text-lg">在线客服</h2>
            <div className="flex items-center text-white/80 text-sm">
              <div
                className={`w-2 h-2 rounded-full mr-2 ${
                  agentOnline ? 'bg-green-400 animate-pulse' : 'bg-yellow-400'
                }`}
              ></div>
              {agentOnline ? '客服在线' : '正在排队中，请稍候...'}
            </div>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <div
            className={`flex items-center text-white/80 text-xs px-2 py-1 rounded-full ${
              socketConnected ? 'bg-green-500/30' : 'bg-red-500/30'
            }`}
          >
            <div
              className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                socketConnected ? 'bg-green-400' : 'bg-red-400'
              }`}
            ></div>
            {socketConnected ? '已连接' : '断开中'}
          </div>
          <button
            onClick={onEndConversation}
            className="text-white/80 hover:text-white hover:bg-white/20 p-2 rounded-lg transition-colors"
            title="结束对话"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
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
          </button>
        </div>
      </div>

      {conversation && (
        <div className="bg-primary-50 border-b border-primary-100 px-6 py-2 text-xs text-primary-700 flex items-center justify-between">
          <span>会话ID: {conversation._id?.slice(-8) || conversation.id?.slice(-8) || '---'}</span>
          {conversation.createdAt && <span>开始于: {formatTime(conversation.createdAt)}</span>}
        </div>
      )}

      <div ref={messagesRef} className="flex-1 overflow-y-auto px-6 py-4 space-y-1">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-gray-400 py-12">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-10 w-10 text-gray-300"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                />
              </svg>
            </div>
            <p className="text-base">
              {agentOnline ? '客服已接入，开始咨询吧！' : '正在为您分配客服...'}
            </p>
          </div>
        )}

        {messages.map((message) => (
          <MessageBubble key={message._id || message.tempId} message={message} />
        ))}

        {isTyping && (
          <div className="flex justify-start mb-4">
            <div className="flex">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-gray-400 to-gray-600 flex items-center justify-center flex-shrink-0 mx-2 shadow-sm">
                <span className="text-white text-sm font-medium">客</span>
              </div>
              <div className="px-4 py-3 rounded-2xl rounded-tl-md bg-white border border-gray-100 shadow-sm">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-gray-200 bg-white px-6 py-4">
        <div className="flex items-end space-x-3">
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={agentOnline ? '输入消息，按 Enter 发送...' : '等待客服接入中...'}
              disabled={!agentOnline}
              rows={2}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm transition-all disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed"
            />
          </div>
          <button
            onClick={handleSend}
            disabled={!inputValue.trim() || sending || !agentOnline}
            className="bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 disabled:from-gray-300 disabled:to-gray-400 text-white px-6 py-3 rounded-xl font-medium transition-all duration-200 flex items-center space-x-2 shadow-md disabled:shadow-none disabled:cursor-not-allowed"
          >
            <span>发送</span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
