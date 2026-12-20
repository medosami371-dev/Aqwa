import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Download,
  Monitor,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import type { Language } from '../types';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  lang: Language;
  variant?: 'header' | 'card' | 'ghost';
  showInstalledBadge?: boolean;
}

export function PWAInstallButton({
  lang,
  variant = 'header',
  showInstalledBadge = false,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isInIframe, triggerInstall } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  const isAr = lang === 'ar';

  useEffect(() => {
    if (!showGuide) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowGuide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showGuide]);

  const handleClick = async () => {
    if (isInstallable) {
      await triggerInstall();
      return;
    }
    setShowGuide(true);
  };

  if (isInstalled) {
    if (!showInstalledBadge) return null;
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#16A34A] whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{isAr ? 'مثبّت على هذا الجهاز' : 'Installed on this device'}</span>
      </span>
    );
  }

  const label = isAr ? 'تثبيت التطبيق' : 'Install App';

  const buttonClass =
    variant === 'card'
      ? 'h-9 px-4 inline-flex items-center justify-center gap-2 rounded-lg bg-[#E03E52] hover:bg-[#c93446] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0'
      : variant === 'ghost'
        ? 'h-9 px-3 inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/[0.1] hover:border-white/[0.22] bg-[#141419] text-xs font-medium text-[#F4F3EF] transition-colors whitespace-nowrap shrink-0'
        : 'h-9 px-2.5 sm:px-3 inline-flex items-center gap-1.5 rounded-lg border border-[#E03E52]/35 bg-[#E03E52]/12 hover:bg-[#E03E52]/22 text-xs font-medium text-[#F4F3EF] transition-colors whitespace-nowrap shrink-0';

  const iconClass =
    variant === 'card' ? 'w-3.5 h-3.5 shrink-0 text-white' : 'w-3.5 h-3.5 shrink-0 text-[#E03E52]';

  const modal =
    showGuide && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowGuide(false)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="inkora-install-title"
          >
          <div
            className="w-full max-w-md rounded-2xl border border-white/[0.12] bg-[#141419] shadow-2xl overflow-hidden text-start"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <img
                  src="/pwa-192x192.png"
                  alt="INKORA"
                  className="w-8 h-8 rounded-lg border border-white/[0.1] shrink-0"
                />
                <div>
                  <h2 id="inkora-install-title" className="text-sm font-semibold text-[#F4F3EF]">
                    {isAr ? 'تثبيت تطبيق INKORA' : 'Install INKORA App'}
                  </h2>
                  <p className="text-[11px] text-[#787784]">
                    {isAr ? 'تطبيق ويب مستقل للهاتف والكمبيوتر' : 'Standalone app for mobile and desktop'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label={isAr ? 'إغلاق' : 'Close'}
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#A1A0AC] hover:text-[#F4F3EF] hover:bg-white/[0.06] transition-colors shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {isInIframe && (
                <div className="rounded-xl border border-[#D97706]/30 bg-[#D97706]/10 p-3.5 text-xs leading-relaxed text-[#F4F3EF]">
                  {isAr
                    ? 'أنت تتصفح التطبيق حالياً داخل نافذة المعاينة. لتثبيته على جهازك، انشر التطبيق أولاً ثم افتح الرابط المنشور في Chrome أو Edge أو Safari.'
                    : 'You are viewing the app inside the preview frame. To install it on your device, publish the app first and open the live URL in Chrome, Edge, or Safari.'}
                </div>
              )}

              {isIOS ? (
                <ol className="space-y-3 text-xs leading-relaxed text-[#A1A0AC]">
                  <li className="flex items-start gap-3">
                    <Share className="w-4 h-4 text-[#F4F3EF] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      {isAr
                        ? '1. افتح رابط INKORA في متصفح Safari واضغط على زر المشاركة في الأسفل.'
                        : '1. Open the INKORA link in Safari and tap the Share button at the bottom.'}
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <PlusSquare className="w-4 h-4 text-[#F4F3EF] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      {isAr
                        ? '2. مرّر للأسفل واختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen).'
                        : '2. Scroll down and select "Add to Home Screen".'}
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <Smartphone className="w-4 h-4 text-[#E03E52] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      {isAr
                        ? '3. اضغط «إضافة» ليظهر تطبيق INKORA على شاشة جهازك كأي تطبيق عادي.'
                        : '3. Tap "Add" to place INKORA right on your home screen.'}
                    </span>
                  </li>
                </ol>
              ) : (
                <div className="space-y-3.5 text-xs leading-relaxed text-[#A1A0AC]">
                  <div className="flex items-start gap-3">
                    <Smartphone className="w-4 h-4 text-[#F4F3EF] shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="space-y-1">
                      <p className="font-semibold text-[#F4F3EF]">
                        {isAr ? 'على أندرويد (Chrome)' : 'On Android (Chrome)'}
                      </p>
                      <p>
                        {isAr
                          ? 'افتح قائمة المتصفح (⋮) ثم اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».'
                          : 'Open the browser menu (⋮) and choose "Install app" or "Add to Home screen".'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Monitor className="w-4 h-4 text-[#F4F3EF] shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="space-y-1">
                      <p className="font-semibold text-[#F4F3EF]">
                        {isAr ? 'على الكمبيوتر (Chrome / Edge)' : 'On Desktop (Chrome / Edge)'}
                      </p>
                      <p>
                        {isAr
                          ? 'اضغط على أيقونة التثبيت داخل شريط العنوان في الأعلى لإضافة INKORA كبرنامج مستقل.'
                          : 'Click the install icon inside the browser address bar to install INKORA as a standalone desktop app.'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Share className="w-4 h-4 text-[#F4F3EF] shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="space-y-1">
                      <p className="font-semibold text-[#F4F3EF]">
                        {isAr ? 'على آيفون وآيباد (Safari)' : 'On iPhone / iPad (Safari)'}
                      </p>
                      <p>
                        {isAr
                          ? 'اضغط زر المشاركة ثم اختر «إضافة إلى الشاشة الرئيسية».'
                          : 'Tap Share, then select "Add to Home Screen".'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full h-10 rounded-lg bg-[#F4F3EF] hover:bg-white text-[#0A0A0C] text-xs font-semibold transition-colors"
              >
                {isAr ? 'حسناً' : 'Got it'}
              </button>
            </div>
          </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button type="button" onClick={handleClick} className={buttonClass} aria-label={label}>
        <Download className={iconClass} aria-hidden="true" />
        <span className={variant === 'header' ? 'hidden sm:inline' : 'inline'}>{label}</span>
      </button>
      {modal}
    </>
  );
}
