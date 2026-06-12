'use client';

import Link from 'next/link';
import StatusSelector from './StatusSelector';
import useAgentStore from '@/store/agentStore';

export default function ConversationList({
  conversations,
  currentConversationId,
  onSelect,
  status,
  onStatusChange,
  onLogout,
  agentInfo,
  socketConnected,
}) {
  const formatTime = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return '刚刚';
    if (diffMins < 60) return `${diffMins}分钟前`;
    if (diffHours < 24) return `${diffHours}小时前`;
    if (diffDays < 7) return `${diffDays}天前`;
    return date.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' });
  };

  const getVisitorDisplay = (conv) => {
    if (conv.visitorName) return conv.visitorName;
    if (conv.visitorId) {
      const parts = conv.visitorId.split('_');
      return '访客_' + (parts[1] ? parts[1].slice(0, 6) : conv.visitorId.slice(-6));
    }
    return '未知访客';
  };

  return (
    <div className="flex flex-col h-full bg-white border-r border-gray-200">
      <div className="bg-gradient-to-r from-gray-800 to-gray-900 text-white px-5 py-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-gradient-to-br from-primary-400 to-primary-600 rounded-full flex items-center justify-center mr-3 shadow-lg">
              <span className="text-white font-bold text-lg">
                {agentInfo?.name ? agentInfo.name.charAt(0) : '客'}
              </span>
            </div>
            <div>
              <div className="font-semibold">{agentInfo?.name || '客服'}</div>
              <div className="text-xs text-gray-400 flex items-center">
                <div
                  className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                    socketConnected ? 'bg-green-400 animate-pulse' : 'bg-red-400'
                  }`}
                ></div>
                {socketConnected ? '已连接' : '断开中'}
              </div>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="text-gray-400 hover:text-white p-2 rounded-lg hover:bg-white/10 transition-colors"
            title="退出登录"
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
        <div className="flex items-center justify-between">
          <StatusSelector
            currentStatus={status}
            onChange={onStatusChange}
            disabled={!socketConnected}
          />
          <Link
            href="/agent/history"
            className="text-xs px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg transition-colors flex items-center space-x-1"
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
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span>历史</span>
          </Link>
        </div>
      </div>

      <div className="px-5 py-3 border-b border-gray-100 bg-gray-50">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-gray-700">会话列表</h3>
          <span className="text-xs text-gray-500 bg-white px-2 py-0.5 rounded-full border border-gray-200">
            共 {conversations.length} 个
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {conversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-400 p-8">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-3">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-8 w-8 text-gray-300"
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
            <p className="text-sm">暂无会话</p>
            <p className="text-xs mt-1">等待访客接入...</p>
          </div>
        ) : (
          conversations.map((conv) => {
            const isActive = conv._id === currentConversationId;
            const isQueueing = conv.status === 'queueing' || conv.status === 'pending';
            const isEnded = conv.status === 'ended';
            const unreadCount = conv.unreadCount || 0;
            const visitorDisplay = getVisitorDisplay(conv);

            return (
              <div
                key={conv._id}
                onClick={() => onSelect(conv._id)}
                className={`px-5 py-4 cursor-pointer border-b border-gray-50 transition-all duration-150 group ${
                  isActive
                    ? 'bg-primary-50 border-l-4 border-l-primary-500'
                    : 'hover:bg-gray-50 border-l-4 border-l-transparent'
                } ${isEnded ? 'opacity-60' : ''}`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center">
                    <div className="w-9 h-9 bg-gradient-to-br from-amber-400 to-orange-500 rounded-full flex items-center justify-center shadow-sm mr-3 flex-shrink-0">
                      <span className="text-white text-xs font-medium">
                        {visitorDisplay.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <div
                        className={`font-medium text-sm ${
                          isActive ? 'text-primary-700' : 'text-gray-800'
                        }`}
                      >
                        {visitorDisplay}
                      </div>
                      {isQueueing && (
                        <div className="text-xs text-orange-600 flex items-center mt-0.5">
                          <div className="w-1.5 h-1.5 rounded-full bg-orange-500 mr-1 animate-pulse"></div>
                          排队中
                        </div>
                      )}
                      {isEnded && (
                        <div className="text-xs text-gray-400 flex items-center mt-0.5">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-3 w-3 mr-1"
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
                          已结束
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-xs text-gray-400 mb-1">
                      {formatTime(conv.lastMessageTime || conv.updatedAt || conv.createdAt)}
                    </span>
                    {unreadCount > 0 && (
                      <span className="bg-red-500 text-white text-xs font-medium rounded-full min-w-[20px] h-5 px-1.5 flex items-center justify-center">
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-xs text-gray-500 truncate pl-12">
                  {conv.lastMessage
                    ? conv.lastMessage.length > 30
                      ? conv.lastMessage.slice(0, 30) + '...'
                      : conv.lastMessage
                    : '暂无消息'}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
