'use client';

export default function StatusSelector({ currentStatus, onChange, disabled }) {
  const statuses = [
    { value: 'online', label: '在线', color: 'green', icon: 'M5 13l4 4L19 7' },
    { value: 'busy', label: '忙碌', color: 'yellow', icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z' },
    { value: 'offline', label: '离线', color: 'gray', icon: 'M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636' },
  ];

  const colorMap = {
    green: {
      bg: 'bg-green-100 hover:bg-green-200',
      active: 'bg-green-500 text-white hover:bg-green-600',
      dot: 'bg-green-500',
      ring: 'ring-green-400',
    },
    yellow: {
      bg: 'bg-yellow-100 hover:bg-yellow-200',
      active: 'bg-yellow-500 text-white hover:bg-yellow-600',
      dot: 'bg-yellow-500',
      ring: 'ring-yellow-400',
    },
    gray: {
      bg: 'bg-gray-100 hover:bg-gray-200',
      active: 'bg-gray-500 text-white hover:bg-gray-600',
      dot: 'bg-gray-500',
      ring: 'ring-gray-400',
    },
  };

  return (
    <div className="flex items-center space-x-2">
      {statuses.map((status) => {
        const colors = colorMap[status.color];
        const isActive = currentStatus === status.value;
        return (
          <button
            key={status.value}
            onClick={() => !disabled && onChange(status.value)}
            disabled={disabled}
            className={`relative flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${
              isActive ? colors.active : colors.bg + ' text-gray-700'
            } ${disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
          >
            <span
              className={`w-2 h-2 rounded-full ${isActive ? 'bg-white' : colors.dot}`}
            ></span>
            <span>{status.label}</span>
          </button>
        );
      })}
    </div>
  );
}
