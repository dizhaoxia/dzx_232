'use client';

export default function MessageBubble({ message, visitorName }) {
  const isVisitor = (message.sender || message.senderType) === 'visitor';
  const time = message.createdAt || message.timestamp
    ? new Date(message.createdAt || message.timestamp).toLocaleTimeString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  return (
    <div className={`flex ${isVisitor ? 'justify-start' : 'justify-end'} mb-4`}>
      <div className={`flex max-w-[75%] ${isVisitor ? 'flex-row' : 'flex-row-reverse'}`}>
        <div
          className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 mx-2 shadow-sm ${
            isVisitor
              ? 'bg-gradient-to-br from-amber-400 to-orange-500'
              : 'bg-gradient-to-br from-primary-400 to-primary-600'
          }`}
        >
          <span className="text-white text-xs font-medium">
            {isVisitor ? (visitorName ? visitorName.charAt(0) : '访') : '我'}
          </span>
        </div>
        <div>
          <div
            className={`px-4 py-3 rounded-2xl shadow-sm ${
              isVisitor
                ? 'bg-white text-gray-800 border border-gray-100 rounded-tl-md'
                : 'bg-gradient-to-br from-primary-500 to-primary-600 text-white rounded-tr-md'
            }`}
          >
            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
              {message.content}
            </p>
          </div>
          <div
            className={`text-xs text-gray-400 mt-1 ${
              isVisitor ? 'text-left ml-3' : 'text-right mr-3'
            }`}
          >
            {time}
          </div>
        </div>
      </div>
    </div>
  );
}
