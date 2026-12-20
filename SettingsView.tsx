import { CheckCircle2, Clock, Globe, LogOut, Trash2, User } from 'lucide-react';
import type { Language, ProviderStatusMap, UserProfile } from '../types';
import { getTranslations } from '../lib/i18n';
import { isSupabaseConfigured } from '../lib/supabase';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  lang: Language;
  user: UserProfile;
  providers: ProviderStatusMap | null;
  onToggleLanguage: () => void;
  onSignOut: () => void;
  onRequestClearLocalData: () => void;
}

export function SettingsView({
  lang,
  user,
  providers,
  onToggleLanguage,
  onSignOut,
  onRequestClearLocalData,
}: SettingsViewProps) {
  const t = getTranslations(lang);

  const providerRows: { key: keyof ProviderStatusMap; stage: string; configured: boolean }[] = [
    { key: 'supabase', stage: t.common.stage1Badge, configured: Boolean(providers?.supabase.configured ?? isSupabaseConfigured) },
    { key: 'googleOAuth', stage: t.common.stage1Badge, configured: Boolean(providers?.googleOAuth.configured) },
    { key: 'googleImages', stage: t.common.stage2Badge, configured: Boolean(providers?.googleImages.configured) },
    { key: 'pinterest', stage: t.common.stage2Badge, configured: Boolean(providers?.pinterest.configured) },
    { key: 'visionAi', stage: t.common.stage2Badge, configured: Boolean(providers?.visionAi.configured) },
    { key: 'sketchToReference', stage: t.common.stage3Badge, configured: Boolean(providers?.sketchToReference.configured) },
    { key: 'imageGeneration', stage: t.common.stage3Badge, configured: Boolean(providers?.imageGeneration.configured) },
    { key: 'textAi', stage: t.common.stage4Badge, configured: Boolean(providers?.textAi.configured) },
  ];

  return (
    <div className="space-y-6 pb-12 max-w-4xl">
      <div className="space-y-1">
        <h2 className="text-xl font-bold text-[#F4F3EF]">{t.settings.title}</h2>
        <p className="text-xs text-[#A1A0AC]">{t.settings.subtitle}</p>
      </div>

      {/* Account & Session */}
      <section className="p-5 rounded-xl border border-white/[0.08] bg-[#141419] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-lg bg-[#191920] border border-white/[0.1] flex items-center justify-center overflow-hidden shrink-0">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.fullName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="w-5 h-5 text-[#A1A0AC]" aria-hidden="true" />
            )}
          </div>
          <div className="space-y-0.5">
            <h3 className="text-sm font-semibold text-[#F4F3EF]">{user.fullName}</h3>
            <p className="text-xs text-[#787784]">
              {user.email || (user.authMode === 'supabase_google' ? t.common.cloudModeLabel : t.common.localModeLabel)}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="h-9 px-4 inline-flex items-center justify-center gap-2 rounded-lg border border-[#E03E52]/30 text-[#E03E52] hover:bg-[#E03E52]/10 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t.common.logout}</span>
        </button>
      </section>

      {/* Install App (PWA) */}
      <section className="p-5 rounded-xl border border-white/[0.08] bg-[#141419] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-[#F4F3EF]">
            {lang === 'ar' ? 'تثبيت التطبيق على جهازك' : 'Install INKORA on Your Device'}
          </h3>
          <p className="text-xs text-[#A1A0AC] leading-relaxed">
            {lang === 'ar'
              ? 'ثبّت INKORA كتطبيق مستقل على الهاتف أو الكمبيوتر لفتحه مباشرة من الشاشة الرئيسية والعمل بسرعة.'
              : 'Install INKORA as a standalone app on your phone or desktop for fast home-screen access.'}
          </p>
        </div>
        <PWAInstallButton lang={lang} variant="card" showInstalledBadge />
      </section>

      {/* Language */}
      <section className="p-5 rounded-xl border border-white/[0.08] bg-[#141419] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-[#F4F3EF]">{t.settings.languageSection}</h3>
          <p className="text-xs text-[#A1A0AC]">{t.settings.languageDesc}</p>
        </div>
        <button
          type="button"
          onClick={onToggleLanguage}
          className="h-9 px-4 inline-flex items-center justify-center gap-2 rounded-lg border border-white/[0.14] hover:border-white/[0.28] bg-[#0F0F13] text-xs font-medium text-[#F4F3EF] transition-colors whitespace-nowrap shrink-0"
        >
          <Globe className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t.common.languageSwitch}</span>
        </button>
      </section>

      {/* Integration Readiness Table */}
      <section className="rounded-xl border border-white/[0.08] bg-[#141419] overflow-hidden">
        <div className="p-5 border-b border-white/[0.08] space-y-1">
          <h3 className="text-sm font-semibold text-[#F4F3EF]">{t.settings.providersSection}</h3>
          <p className="text-xs text-[#A1A0AC]">{t.settings.providersDesc}</p>
        </div>
        <div className="divide-y divide-white/[0.06]">
          {providerRows.map((row) => (
            <div
              key={row.key}
              className="px-5 py-3.5 flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#F4F3EF] truncate">
                  {t.settings.providerNames[row.key]}
                </p>
                <p className="text-[11px] font-mono text-[#787784]">{row.stage}</p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                  row.configured ? 'text-[#16A34A]' : 'text-[#D97706]'
                }`}
              >
                {row.configured ? (
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{row.configured ? t.settings.configured : t.settings.awaitingConfig}</span>
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Supabase & Google Cloud Setup Guide */}
      <section className="p-5 rounded-xl border border-white/[0.08] bg-[#141419] space-y-3">
        <h3 className="text-sm font-semibold text-[#F4F3EF]">{t.settings.setupDocTitle}</h3>
        <ol className="space-y-2 text-xs leading-relaxed text-[#A1A0AC] list-decimal list-inside">
          {t.auth.setupSteps.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
        <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-[#787784]">
          <span>supabase/schema.sql</span>
          <span aria-hidden="true">·</span>
          <span>.env.example</span>
        </div>
      </section>

      {/* Clear local data */}
      {user.authMode === 'local_workspace' && (
        <section className="p-5 rounded-xl border border-white/[0.08] bg-[#141419] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-[#F4F3EF]">{t.settings.dataManagementSection}</h3>
            <p className="text-xs text-[#A1A0AC]">{t.settings.clearLocalWarning}</p>
          </div>
          <button
            type="button"
            onClick={onRequestClearLocalData}
            className="h-9 px-4 inline-flex items-center justify-center gap-2 rounded-lg border border-[#E03E52]/30 text-[#E03E52] hover:bg-[#E03E52]/10 text-xs font-medium whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.settings.clearLocalData}</span>
          </button>
        </section>
      )}
    </div>
  );
}
