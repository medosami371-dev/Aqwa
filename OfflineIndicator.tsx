import { WifiOff } from 'lucide-react';
import type { Language } from '../types';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface OfflineIndicatorProps {
  lang: Language;
}

export function OfflineIndicator({ lang }: OfflineIndicatorProps) {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 start-5 z-[65] max-w-[90vw] px-4 py-2.5 rounded-lg border border-[#D97706]/40 bg-[#1B1610] text-xs font-medium text-[#F4F3EF] shadow-xl flex items-center gap-2"
    >
      <WifiOff className="w-4 h-4 text-[#D97706] shrink-0" aria-hidden="true" />
      <span>
        {lang === 'ar'
          ? 'أنت غير متصل بالإنترنت — مساحة العمل المحلية متاحة'
          : 'You are offline — local workspace remains available'}
      </span>
    </div>
  );
}
