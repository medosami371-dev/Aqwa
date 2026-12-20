import { useState } from 'react';
import { Globe, AlertCircle, ArrowLeft, ArrowRight, FolderOpen, ChevronDown, ChevronUp } from 'lucide-react';
import { ARTWORK_ASSETS, type Language } from '../types';
import { getTranslations } from '../lib/i18n';
import { isSupabaseConfigured, signInWithGoogleOAuth } from '../lib/supabase';
import { InkoraLogo } from './InkoraLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface LoginViewProps {
  lang: Language;
  onToggleLanguage: () => void;
  onEnterLocalWorkspace: () => void;
}

export function LoginView({
  lang,
  onToggleLanguage,
  onEnterLocalWorkspace,
}: LoginViewProps) {
  const t = getTranslations(lang);
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showSetupSteps, setShowSetupSteps] = useState(false);
  const [imageError, setImageError] = useState(false);

  const isRtl = lang === 'ar';
  const DirectionalArrow = isRtl ? ArrowLeft : ArrowRight;

  async function handleGoogleLogin() {
    if (!isSupabaseConfigured) {
      setShowSetupSteps(true);
      return;
    }
    setSigningIn(true);
    setErrorMsg(null);
    try {
      const result = await signInWithGoogleOAuth();
      if (result.error) {
        setErrorMsg(t.auth.errorRedirect);
        setSigningIn(false);
      }
    } catch {
      setErrorMsg(t.auth.errorRedirect);
      setSigningIn(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-[#F4F3EF] grid lg:grid-cols-12 items-stretch">
      {/* Auth Column */}
      <section className="lg:col-span-6 xl:col-span-5 flex flex-col justify-between px-6 py-8 sm:px-12 lg:px-14">
        <header className="flex items-center justify-between gap-4">
          <InkoraLogo />
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton lang={lang} variant="header" />
            <button
              type="button"
              onClick={onToggleLanguage}
              className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#A1A0AC] hover:text-[#F4F3EF] border border-white/[0.08] hover:border-white/[0.18] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.common.languageSwitch}</span>
            </button>
          </div>
        </header>

        <main className="w-full max-w-md mx-auto my-12 space-y-8">
          <div className="space-y-4">
            <p className="text-xs font-medium text-[#E03E52] tracking-wide">
              {t.tagline}
            </p>
            <h1 className="text-3xl sm:text-[2.25rem] font-bold leading-[1.2] tracking-tight text-[#F4F3EF] [text-wrap:balance]">
              {t.auth.headline}
            </h1>
            <p className="text-sm sm:text-[15px] leading-relaxed text-[#A1A0AC]">
              {t.auth.subheadline}
            </p>
          </div>

          <div className="space-y-4">
            {/* Single Google-Only Authentication Action */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={signingIn}
              className="w-full h-12 px-5 flex items-center justify-center gap-3 rounded-lg bg-[#F4F3EF] hover:bg-white text-[#0A0A0C] text-sm font-semibold transition-colors disabled:opacity-60"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>{signingIn ? t.auth.checkingSession : t.auth.continueWithGoogle}</span>
            </button>

            <p className="text-xs leading-relaxed text-[#787784] text-center">
              {t.auth.googleOnlyNote}
            </p>

            {errorMsg && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-lg border border-[#E03E52]/30 bg-[#E03E52]/10 text-xs text-[#F4F3EF]">
                <AlertCircle className="w-4 h-4 text-[#E03E52] shrink-0 mt-0.5" aria-hidden="true" />
                <span className="leading-relaxed">{errorMsg}</span>
              </div>
            )}

            {!isSupabaseConfigured && (
              <div className="pt-4 border-t border-white/[0.08] space-y-4">
                <div className="rounded-lg border border-white/[0.08] bg-[#141419] p-4 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="space-y-1">
                      <h2 className="text-xs font-semibold text-[#F4F3EF]">
                        {t.auth.configPendingTitle}
                      </h2>
                      <p className="text-xs leading-relaxed text-[#A1A0AC]">
                        {t.auth.configPendingBody}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowSetupSteps((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F4F3EF] hover:text-[#E03E52] transition-colors"
                  >
                    <span>{t.auth.setupStepsTitle}</span>
                    {showSetupSteps ? (
                      <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>

                  {showSetupSteps && (
                    <ol className="space-y-2 pt-1 text-xs leading-relaxed text-[#A1A0AC] list-decimal list-inside">
                      {t.auth.setupSteps.map((step, idx) => (
                        <li key={idx}>{step}</li>
                      ))}
                    </ol>
                  )}
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={onEnterLocalWorkspace}
                    className="w-full h-11 px-4 flex items-center justify-between rounded-lg border border-white/[0.12] hover:border-white/[0.26] bg-[#141419] hover:bg-[#191920] text-[#F4F3EF] text-sm font-medium transition-colors"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <FolderOpen className="w-4 h-4 text-[#A1A0AC]" aria-hidden="true" />
                      <span>{t.auth.openLocalWorkspace}</span>
                    </span>
                    <DirectionalArrow className="w-4 h-4 text-[#A1A0AC]" aria-hidden="true" />
                  </button>
                  <p className="text-[11px] leading-relaxed text-[#787784]">
                    {t.auth.localWorkspaceHint}
                  </p>
                </div>
              </div>
            )}
          </div>
        </main>

        <footer className="flex items-center justify-between text-xs text-[#787784] pt-6 border-t border-white/[0.06]">
          <span>INKORA Studio</span>
          <span>{t.common.stage1Badge}</span>
        </footer>
      </section>

      {/* Monochrome Manga Artwork Column */}
      <aside className="hidden lg:block lg:col-span-6 xl:col-span-7 relative bg-[#0F0F13] overflow-hidden border-s border-white/[0.06]">
        {!imageError ? (
          <img
            src={ARTWORK_ASSETS.loginArtwork}
            alt="INKORA monochrome manga rooftop ink illustration"
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="w-full h-full object-cover object-center opacity-90"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#191920] via-[#0F0F13] to-[#0A0A0C]" />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C] via-[#0A0A0C]/25 to-transparent"
        />
        <div className="absolute bottom-10 inset-x-10 flex items-end justify-between gap-6">
          <div className="space-y-1.5 max-w-md">
            <p className="text-lg font-semibold text-[#F4F3EF]">
              {t.dashboard.heroTitle}
            </p>
            <p className="text-xs text-[#A1A0AC] leading-relaxed">
              {t.dashboard.heroSubtitle}
            </p>
          </div>
          <span className="text-xs font-mono text-[#787784] whitespace-nowrap shrink-0">
            Sumi · Ink · Story
          </span>
        </div>
      </aside>
    </div>
  );
}
