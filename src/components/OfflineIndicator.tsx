import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../pwa/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg border border-[#E6B85C]/45 bg-[#1B132A]/95 px-3.5 py-2 text-xs font-medium text-[#FFD166] shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5 text-[#F25444] shrink-0" aria-hidden="true" />
      <span>Offline Mode — Playing with cached arcade assets</span>
    </div>
  );
};
