'use client';

import { useState, useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble';

export default function AgentChatWindow({
  conversation,
  messages,
  onSendMessage,
  onEndConversation,
  isTyping,
  disabled,
}) {
  const messagesRef = useRef(null);
  const inputRef = useRef(null);
  const [inputValue, setInputValue] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setInputValue('');
  }, [conversation?._id]);

  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSend = async () => {
    const content = inputValue.trim();
    if (!content || sending || disabled || !conversation) return;

    setSending(true);
    try {
      await onSendMessage(content);
      setInputValue('');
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

  const getVisitorDisplay = () => {
    if (!conversation) return '访客';
    if (conversation.visitorName) return conversation.visitorName;
    if (conversation.visitorId) {
      const parts = conversation.visitorId.split('_');
      return '访客_' + (parts[1] ? parts[1].slice(0, 6) : conversation.visitorId.slice(-6));
    }
    return '未知访客';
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

  if (!conversation) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-gradient-to-br from-gray-50 to-white">
        <div className="w-32 h-32 bg-gray-100 rounded-full flex items-center justify-center mb-6">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-16 w-16 text-gray-300"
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
        <h3 className="text-xl font-semibold text-gray-700 mb-2">选择一个会话</h3>
        <p className="text-gray-400 text-sm">从左侧列表中选择会话开始回复</p>
      </div>
    );
  }

  const visitorDisplay = getVisitorDisplay();
  const isEnded = conversation.status === 'ended';
  const isQueueing = conversation.status === 'queueing' || conversation.status === 'pending';

  return (
    <div className="flex flex-col h-full bg-gradient-to-b from-gray-50 to-white">
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center">
          <div className="w-11 h-11 bg-gradient-to-br from-amber-400 to-orange-500 rounded-full flex items-center justify-center shadow-md mr-4">
            <span className="text-white font-bold">
              {visitorDisplay.charAt(0)}
            </span>
          </div>
          <div>
            <h2 className="font-semibold text-gray-800 text-lg">{visitorDisplay}</h2>
            <div className="flex items-center text-sm text-gray-500">
              {isEnded ? (
                <>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4 mr-1 text-gray-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  会话已结束
                </>
              ) : isQueueing ? (
                <>
                  <div className="w-2 h-2 rounded-full bg-orange-500 mr-1.5 animate-pulse"></div>
                  排队等待中
                </>
              ) : (
                <>
                  <div className="w-2 h-2 rounded-full bg-green-500 mr-1.5"></div>
                  会话进行中
                </>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <span className="text-xs text-gray-400">
            ID: {conversation._id?.slice(-8) || ''}
          </span>
          {!isEnded && (
            <button
              onClick={() => onEndConversation && onEndConversation(conversation._id)}
              className="flex items-center space-x-1.5 px-4 py-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg text-sm font-medium transition-colors"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
              </svg>
              <span>结束会话</span>
            </button>
          )}
        </div>
      </div>

      {conversation.createdAt && (
        <div className="bg-gray-50 border-b border-gray-100 px-6 py-2 text-xs text-gray-500 flex items-center justify-between">
          <span>开始于: {formatTime(conversation.createdAt)}</span>
          {conversation.endedAt && <span>结束于: {formatTime(conversation.endedAt)}</span>}
        </div>
      )}

      <div ref={messagesRef} className="flex-1 overflow-y-auto px-6 py-4 space-y-1">
        {messages.length === 0 ? (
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
              {isEnded ? '该会话无消息记录' : '等待访客发送消息...'}
            </p>
          </div>
        ) : (
          messages.map((message) => (
            <MessageBubble
              key={message._id || message.tempId}
              message={message}
              visitorName={visitorDisplay}
            />
          ))
        )}

        {isTyping && !isEnded && (
          <div className="flex justify-start mb-4">
            <div className="flex">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center flex-shrink-0 mx-2 shadow-sm">
                <span className="text-white text-xs font-medium">
                  {visitorDisplay.charAt(0)}
                </span>
              </div>
              <div className="px-4 py-3 rounded-2xl rounded-tl-md bg-white border border-gray-100 shadow-sm">
                <div className="flex space-x-1">
                  <div
                    className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                    style={{ animationDelay: '0ms' }}
                  ></div>
                  <div
                    className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                    style={{ animationDelay: '150ms' }}
                  ></div>
                  <div
                    className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                    style={{ animationDelay: '300ms' }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-gray-200 bg-white px-6 py-4">
        {isEnded ? (
          <div className="text-center py-3 text-gray-400 text-sm">
            会话已结束，无法发送消息
          </div>
        ) : (
          <div className="flex items-end space-x-3">
            <div className="flex-1 relative">
              <textarea
                ref={inputRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder={disabled ? '连接断开，请稍后...' : '输入消息，按 Enter 发送，Shift+Enter 换行...'}
                disabled={disabled}
                rows={2}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm transition-all disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed"
              />
            </div>
            <button
              onClick={handleSend}
              disabled={!inputValue.trim() || sending || disabled}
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
        )}
      </div>
    </div>
  );
}
