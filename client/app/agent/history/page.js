'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Cookies from 'js-cookie';
import api from '@/lib/api';
import MessageBubble from '@/components/agent/MessageBubble';

export default function HistoryPage() {
  const router = useRouter();
  const [searchVisitorId, setSearchVisitorId] = useState('');
  const [loading, setLoading] = useState(false);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [expandedConversationId, setExpandedConversationId] = useState(null);
  const [conversationMessages, setConversationMessages] = useState({});
  const [error, setError] = useState('');
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const token = Cookies.get('token');
    if (!token) {
      router.replace('/agent/login');
      return;
    }
    setAuthorized(true);
  }, [router]);

  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    const vid = searchVisitorId.trim();
    if (!vid) {
      setError('请输入访客ID');
      return;
    }

    setError('');
    setLoading(true);
    setConversations([]);
    setExpandedConversationId(null);
    setConversationMessages({});

    try {
      const res = await api.get(`/conversations/visitor/${encodeURIComponent(vid)}`);
      const convs =
        res.data?.conversations ||
        res.data?.data?.conversations ||
        res.data?.history ||
        res.data?.data?.history ||
        res.data?.data ||
        [];
      setConversations(Array.isArray(convs) ? convs : []);
    } catch (err) {
      console.error('搜索历史记录失败:', err);
      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        '搜索失败，请稍后重试';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleExpandConversation = async (convId) => {
    if (expandedConversationId === convId) {
      setExpandedConversationId(null);
      return;
    }

    setExpandedConversationId(convId);

    if (conversationMessages[convId]) {
      return;
    }

    setMessagesLoading(true);
    try {
      const res = await api.get(`/conversations/${convId}/messages`);
      const msgs =
        res.data?.messages ||
        res.data?.data?.messages ||
        res.data?.data ||
        [];
      setConversationMessages((prev) => ({
        ...prev,
        [convId]: Array.isArray(msgs) ? msgs : [],
      }));
    } catch (err) {
      console.error('加载会话消息失败:', err);
      setConversationMessages((prev) => ({
        ...prev,
        [convId]: [],
      }));
    } finally {
      setMessagesLoading(false);
    }
  };

  const getVisitorDisplay = (conv) => {
    if (conv.visitorName) return conv.visitorName;
    if (conv.visitorId) {
      const parts = conv.visitorId.split('_');
      return '访客_' + (parts[1] ? parts[1].slice(0, 6) : conv.visitorId.slice(-6));
    }
    return '未知访客';
  };

  const formatTime = (dateStr) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const getStatusLabel = (status) => {
    const map = {
      active: { text: '进行中', color: 'bg-green-100 text-green-700' },
      queueing: { text: '排队中', color: 'bg-orange-100 text-orange-700' },
      pending: { text: '等待中', color: 'bg-yellow-100 text-yellow-700' },
      ended: { text: '已结束', color: 'bg-gray-100 text-gray-600' },
      closed: { text: '已关闭', color: 'bg-gray-100 text-gray-600' },
    };
    return map[status] || { text: status || '未知', color: 'bg-gray-100 text-gray-600' };
  };

  if (!authorized) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center">
            <Link
              href="/agent/dashboard"
              className="flex items-center text-gray-600 hover:text-primary-600 transition-colors mr-6"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 mr-2"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M10 19l-7-7m0 0l7-7m-7 7h18"
                />
              </svg>
              <span className="font-medium">返回控制台</span>
            </Link>
            <div className="flex items-center">
              <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center mr-3 shadow-md">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-800">历史记录查询</h1>
                <p className="text-xs text-gray-500">按访客ID查询历史会话记录</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="card p-6 mb-8 shadow-lg">
          <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5 text-gray-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </div>
              <input
                type="text"
                value={searchVisitorId}
                onChange={(e) => setSearchVisitorId(e.target.value)}
                placeholder="请输入访客ID，例如：visitor_xxxxx123456"
                className="input-field pl-12 text-base"
                disabled={loading}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 disabled:from-gray-300 disabled:to-gray-400 text-white font-medium px-8 py-3 rounded-xl transition-all duration-200 shadow-md hover:shadow-lg disabled:shadow-none disabled:cursor-not-allowed flex items-center justify-center space-x-2 min-w-[140px]"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  <span>搜索中...</span>
                </>
              ) : (
                <>
                  <span>搜索</span>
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
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                </>
              )}
            </button>
          </form>
          {error && (
            <div className="flex items-start p-3 mt-4 bg-red-50 border border-red-100 rounded-lg text-sm text-red-700">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 mr-2 flex-shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <span>{error}</span>
            </div>
          )}
        </div>

        {!loading && !error && searchVisitorId.trim() && (
          <div className="mb-4 flex items-center justify-between">
            <p className="text-gray-600">
              共找到 <span className="font-semibold text-primary-600">{conversations.length}</span> 个会话
            </p>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-16 h-16 border-4 border-primary-200 border-t-primary-500 rounded-full animate-spin mb-4"></div>
            <p className="text-gray-500">正在搜索历史记录...</p>
          </div>
        ) : conversations.length === 0 ? (
          searchVisitorId.trim() && !error ? (
            <div className="card p-12 text-center shadow-lg">
              <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-12 w-12 text-gray-300"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.5}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-700 mb-2">未找到历史会话</h3>
              <p className="text-gray-500 text-sm">该访客ID下暂无历史会话记录</p>
            </div>
          ) : null
        ) : (
          <div className="space-y-4">
            {conversations.map((conv) => {
              const visitorDisplay = getVisitorDisplay(conv);
              const isExpanded = expandedConversationId === conv._id;
              const messages = conversationMessages[conv._id] || [];
              const statusInfo = getStatusLabel(conv.status);

              return (
                <div
                  key={conv._id}
                  className="card shadow-lg overflow-hidden border border-gray-100"
                >
                  <div
                    className={`px-6 py-4 cursor-pointer transition-all duration-200 ${
                      isExpanded
                        ? 'bg-primary-50 border-b border-primary-100'
                        : 'hover:bg-gray-50'
                    }`}
                    onClick={() => handleExpandConversation(conv._id)}
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="flex items-center">
                        <div className="w-11 h-11 bg-gradient-to-br from-amber-400 to-orange-500 rounded-full flex items-center justify-center shadow-md mr-4">
                          <span className="text-white font-bold">
                            {visitorDisplay.charAt(0)}
                          </span>
                        </div>
                        <div>
                          <div className="flex items-center space-x-3 mb-1">
                            <h3 className="font-semibold text-gray-800 text-lg">
                              {visitorDisplay}
                            </h3>
                            <span
                              className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${statusInfo.color}`}
                            >
                              {statusInfo.text}
                            </span>
                          </div>
                          <div className="text-xs text-gray-500 flex flex-wrap items-center gap-x-4 gap-y-1">
                            <span>会话ID: {conv._id?.slice(-12)}</span>
                            {conv.createdAt && (
                              <span>开始: {formatTime(conv.createdAt)}</span>
                            )}
                            {conv.endedAt && (
                              <span>结束: {formatTime(conv.endedAt)}</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-4">
                        <div className="text-right">
                          <div className="text-sm text-gray-600">消息数</div>
                          <div className="font-bold text-primary-600 text-lg">
                            {conv.messageCount || messages.length || 0}
                          </div>
                        </div>
                        <div
                          className={`w-10 h-10 rounded-full bg-white border border-gray-200 flex items-center justify-center transition-transform duration-200 shadow-sm ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-5 w-5 text-gray-500"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M19 9l-7 7-7-7"
                            />
                          </svg>
                        </div>
                      </div>
                    </div>
                    {conv.lastMessage && (
                      <div className="mt-3 ml-15 pl-16">
                        <p className="text-sm text-gray-500 bg-white/60 rounded-lg px-3 py-2 inline-block max-w-full truncate">
                          最新消息: {conv.lastMessage}
                        </p>
                      </div>
                    )}
                  </div>

                  {isExpanded && (
                    <div className="border-t border-gray-100">
                      <div className="px-6 py-3 bg-gray-50 border-b border-gray-100">
                        <h4 className="text-sm font-semibold text-gray-700 flex items-center">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-4 w-4 mr-2"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
                            />
                          </svg>
                          会话消息 ({messages.length})
                        </h4>
                      </div>
                      <div className="px-6 py-4 max-h-[500px] overflow-y-auto bg-gradient-to-b from-white to-gray-50">
                        {messagesLoading && !messages.length ? (
                          <div className="flex flex-col items-center justify-center py-12">
                            <div className="w-10 h-10 border-3 border-primary-200 border-t-primary-500 rounded-full animate-spin mb-3"></div>
                            <p className="text-sm text-gray-500">加载消息中...</p>
                          </div>
                        ) : messages.length === 0 ? (
                          <div className="text-center py-12">
                            <p className="text-gray-400 text-sm">该会话暂无消息记录</p>
                          </div>
                        ) : (
                          messages.map((msg) => (
                            <MessageBubble
                              key={msg._id || msg.tempId}
                              message={msg}
                              visitorName={visitorDisplay}
                            />
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
