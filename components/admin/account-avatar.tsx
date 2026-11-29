interface AccountAvatarProps {
  accountName: string;
  accountNumber: string | number;
  className?: string;
}

// Generate a consistent color based on account name
function getAvatarColor(name: string): string {
  const colors = [
    'bg-blue-500',
    'bg-green-500',
    'bg-purple-500',
    'bg-pink-500',
    'bg-orange-500',
    'bg-teal-500',
    'bg-cyan-500',
    'bg-indigo-500',
  ];

  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }

  return colors[Math.abs(hash) % colors.length];
}

// Get initials from account name
function getInitials(name: string): string {
  if (!name || name === 'Unnamed') {
    return '?';
  }

  const words = name.trim().split(' ');
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }

  return name.substring(0, 2).toUpperCase();
}

export function AccountAvatar({ accountName, accountNumber, className = '' }: AccountAvatarProps) {
  const initials = getInitials(accountName);
  const colorClass = getAvatarColor(accountName || accountNumber.toString());

  return (
    <div
      className={`flex items-center justify-center rounded-md text-white font-semibold text-sm ${colorClass} ${className}`}
      title={accountName}
    >
      {initials}
    </div>
  );
}
