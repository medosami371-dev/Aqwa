import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Globe,
  LogOut,
  Menu,
  Search,
  Settings,
  User,
  CheckCheck,
} from 'lucide-react';
import type { Language, NavSection, NotificationItem, UserProfile } from '../types';
import { getTranslations, NAV_LABELS } from '../lib/i18n';
import { formatRelativeDate } from '../lib/urlUtils';
import { PWAInstallButton } from './PWAInstallButton';

interface TopHeaderProps {
  lang: Language;
  activeSection: NavSection;
  user: UserProfile;
  notifications: NotificationItem[];
  onOpenMobileMenu: () => void;
  onOpenSearch: () => void;
  onToggleLanguage: () => void;
  onMarkAllRead: () => void;
  onNavigateSettings: () => void;
  onSignOut: () => void;
}

export function TopHeader({
  lang,
  activeSection,
  user,
  notifications,
  onOpenMobileMenu,
  onOpenSearch,
  onToggleLanguage,
  onMarkAllRead,
  onNavigateSettings,
  onSignOut,
}: TopHeaderProps) {
  const t = getTranslations(lang);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <header className="h-16 sticky top-0 z-30 bg-[#0A0A0C]/90 backdrop-blur-md border-b border-white/[0.08] px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
      {/* Start Zone: Mobile trigger + current section breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label={t.common.menu}
          className="lg:hidden w-10 h-10 inline-flex items-center justify-center rounded-lg text-[#A1A0AC] hover:text-[#F4F3EF] hover:bg-white/[0.05] transition-colors shrink-0"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <span className="hidden sm:inline text-xs text-[#787784] whitespace-nowrap shrink-0">
            INKORA
          </span>
          <span className="hidden sm:inline text-xs text-[#787784]" aria-hidden="true">
            /
          </span>
          <h1 className="text-sm sm:text-[15px] font-semibold text-[#F4F3EF] truncate whitespace-nowrap">
            {NAV_LABELS[activeSection][lang]}
          </h1>
        </div>
      </div>

      {/* End Zone: Global search + notifications + language + profile */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenSearch}
          className="h-9 px-3 inline-flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#141419] hover:border-white/[0.18] text-xs text-[#A1A0AC] hover:text-[#F4F3EF] transition-colors whitespace-nowrap shrink-0"
        >
          <Search className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden md:inline">{t.common.search}</span>
          <kbd className="hidden xl:inline text-[10px] font-mono text-[#787784] ms-2">
            Ctrl K
          </kbd>
        </button>

        <PWAInstallButton lang={lang} variant="header" />

        <button
          type="button"
          onClick={onToggleLanguage}
          className="h-9 px-2.5 sm:px-3 inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] hover:border-white/[0.18] text-xs font-medium text-[#A1A0AC] hover:text-[#F4F3EF] transition-colors whitespace-nowrap shrink-0"
          aria-label={t.common.languageSwitch}
        >
          <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">{t.common.languageSwitch}</span>
        </button>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            aria-label={t.common.notifications}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-white/[0.08] hover:border-white/[0.18] text-[#A1A0AC] hover:text-[#F4F3EF] transition-colors relative shrink-0"
          >
            <Bell className="w-4 h-4" aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="sr-only">{unreadCount}</span>
            )}
            {unreadCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute -top-1 -end-1 min-w-[16px] h-4 px-1 rounded bg-[#E03E52] text-[10px] font-mono tabular-nums font-medium text-white flex items-center justify-center"
              >
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute end-0 mt-2 w-80 max-w-[90vw] rounded-xl border border-white/[0.1] bg-[#141419] shadow-2xl overflow-hidden z-40">
              <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#F4F3EF]">
                  {t.common.notifications}
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="inline-flex items-center gap-1 text-[11px] text-[#A1A0AC] hover:text-[#F4F3EF] transition-colors"
                  >
                    <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.common.markAllRead}</span>
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-white/[0.06]">
                {notifications.length === 0 ? (
                  <p className="px-4 py-6 text-xs text-[#787784] text-center">
                    {t.common.noNotifications}
                  </p>
                ) : (
                  notifications.map((item) => (
                    <div
                      key={item.id}
                      className={`px-4 py-3 space-y-1 ${item.read ? 'opacity-70' : 'bg-white/[0.02]'}`}
                    >
                      <p className="text-xs font-medium text-[#F4F3EF]">
                        {lang === 'ar' ? item.titleAr : item.titleEn}
                      </p>
                      <p className="text-[11px] leading-relaxed text-[#A1A0AC]">
                        {lang === 'ar' ? item.detailAr : item.detailEn}
                      </p>
                      <p className="text-[10px] font-mono tabular-nums text-[#787784]">
                        {formatRelativeDate(item.createdAt, lang)}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile menu */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            aria-label={user.fullName}
            className="w-9 h-9 rounded-lg border border-white/[0.1] bg-[#141419] hover:border-white/[0.2] inline-flex items-center justify-center overflow-hidden shrink-0 transition-colors"
          >
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.fullName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="w-4 h-4 text-[#A1A0AC]" aria-hidden="true" />
            )}
          </button>

          {profileOpen && (
            <div className="absolute end-0 mt-2 w-60 rounded-xl border border-white/[0.1] bg-[#141419] shadow-2xl overflow-hidden z-40">
              <div className="px-4 py-3 border-b border-white/[0.08] space-y-0.5">
                <p className="text-xs font-semibold text-[#F4F3EF] truncate">
                  {user.fullName}
                </p>
                {user.email && (
                  <p className="text-[11px] text-[#787784] truncate">
                    {user.email}
                  </p>
                )}
                <p className="text-[11px] text-[#A1A0AC] pt-1">
                  {user.authMode === 'supabase_google'
                    ? t.common.cloudModeLabel
                    : t.common.localModeLabel}
                </p>
              </div>
              <div className="p-1.5 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onNavigateSettings();
                  }}
                  className="w-full h-9 px-3 flex items-center gap-2.5 rounded-lg text-xs text-[#A1A0AC] hover:text-[#F4F3EF] hover:bg-white/[0.05] transition-colors"
                >
                  <Settings className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{NAV_LABELS.settings[lang]}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onSignOut();
                  }}
                  className="w-full h-9 px-3 flex items-center gap-2.5 rounded-lg text-xs text-[#E03E52] hover:bg-[#E03E52]/10 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.common.logout}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
