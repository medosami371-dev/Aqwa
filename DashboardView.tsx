import { useState } from 'react';
import {
  ArrowUpRight,
  BookOpenText,
  ExternalLink,
  FolderKanban,
  ImagePlus,
  Images,
  Link2,
  PenTool,
  Plus,
  ScanEye,
  Search,
  Upload,
} from 'lucide-react';
import {
  ARTWORK_ASSETS,
  type Language,
  type MangaProject,
  type NavSection,
  type ReferenceImage,
  type ReferenceLink,
  type UserProfile,
} from '../types';
import { CATEGORY_LABELS, GENRE_LABELS, getTranslations, NAV_LABELS } from '../lib/i18n';
import { formatRelativeDate, sanitizeExternalUrl } from '../lib/urlUtils';

interface DashboardViewProps {
  lang: Language;
  user: UserProfile;
  projects: MangaProject[];
  images: ReferenceImage[];
  links: ReferenceLink[];
  onNavigate: (section: NavSection) => void;
  onCreateProject: () => void;
  onOpenProject: (projectId: string) => void;
  onOpenUploadImage: () => void;
  onOpenAddLink: () => void;
}

export function DashboardView({
  lang,
  user,
  projects,
  images,
  links,
  onNavigate,
  onCreateProject,
  onOpenProject,
  onOpenUploadImage,
  onOpenAddLink,
}: DashboardViewProps) {
  const t = getTranslations(lang);
  const [heroError, setHeroError] = useState(false);

  const activeProjects = projects.filter((p) => p.status === 'active');
  const archivedProjects = projects.filter((p) => p.status === 'archived');
  const generatedImages = images.filter((i) => i.sourceType === 'generated');
  const recentProjects = activeProjects.slice(0, 4);
  const recentImages = images.slice(0, 6);
  const recentLinks = links.slice(0, 4);

  const quickTools = [
    { id: 'reference-finder' as NavSection, icon: Search, stage: t.common.stage2Badge },
    { id: 'image-analyzer' as NavSection, icon: ScanEye, stage: t.common.stage2Badge },
    { id: 'sketch-to-reference' as NavSection, icon: PenTool, stage: t.common.stage3Badge },
    { id: 'image-generator' as NavSection, icon: ImagePlus, stage: t.common.stage3Badge },
    { id: 'manga-writer' as NavSection, icon: BookOpenText, stage: t.common.stage4Badge },
  ];

  const stats = [
    { label: t.dashboard.stats.projects, value: activeProjects.length },
    { label: t.dashboard.stats.images, value: images.length },
    { label: t.dashboard.stats.links, value: links.length },
    { label: t.dashboard.stats.archived, value: archivedProjects.length },
  ];

  return (
    <div className="space-y-8 pb-12">
      {/* Hero Banner with Editorial Ink Desk Photography */}
      <section className="relative overflow-hidden rounded-xl border border-white/[0.08] bg-[#141419] min-h-[240px] flex items-end">
        {!heroError ? (
          <img
            src={ARTWORK_ASSETS.dashboardHero}
            alt="INKORA manga studio desk with G-pen and sumi ink"
            referrerPolicy="no-referrer"
            onError={() => setHeroError(true)}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-50"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#1C1C24] via-[#141419] to-[#0A0A0C]" />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C] via-[#0A0A0C]/65 to-[#0A0A0C]/25"
        />

        <div className="relative z-10 w-full p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-[#A1A0AC]">
              {t.dashboard.welcomeTitle}
              <span aria-hidden="true" className="mx-2 text-[#787784]">·</span>
              <span>
                {user.authMode === 'supabase_google'
                  ? t.common.cloudModeLabel
                  : t.common.localModeLabel}
              </span>
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#F4F3EF] tracking-tight [text-wrap:balance]">
              {t.dashboard.heroTitle}
            </h2>
            <p className="text-sm text-[#A1A0AC] leading-relaxed max-w-xl">
              {user.authMode === 'supabase_google'
                ? t.dashboard.welcomeCloud
                : t.dashboard.welcomeLocal}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onCreateProject}
              className="h-10 px-4 inline-flex items-center gap-2 rounded-lg bg-[#E03E52] hover:bg-[#EB5265] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{t.dashboard.newProjectCta}</span>
            </button>
            <button
              type="button"
              onClick={onOpenUploadImage}
              className="h-10 px-4 inline-flex items-center gap-2 rounded-lg border border-white/[0.14] bg-[#0A0A0C]/70 hover:bg-[#191920] text-[#F4F3EF] text-xs font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.dashboard.uploadImageCta}</span>
            </button>
            <button
              type="button"
              onClick={onOpenAddLink}
              className="h-10 px-4 inline-flex items-center gap-2 rounded-lg border border-white/[0.14] bg-[#0A0A0C]/70 hover:bg-[#191920] text-[#F4F3EF] text-xs font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.dashboard.saveLinkCta}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Usage Statistics — Clean single-level tabular strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-white/[0.08] rounded-xl bg-[#0F0F13] divide-y lg:divide-y-0 lg:divide-x lg:rtl:divide-x-reverse divide-white/[0.08] overflow-hidden">
        {stats.map((stat) => (
          <div key={stat.label} className="px-5 py-4 space-y-1">
            <p className="text-xs text-[#A1A0AC]">{stat.label}</p>
            <p className="text-2xl font-mono tabular-nums font-medium text-[#F4F3EF]">
              {stat.value}
            </p>
          </div>
        ))}
      </section>

      {/* Quick Access to AI Tools */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-[#F4F3EF]">
            {t.dashboard.quickToolsTitle}
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {quickTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onNavigate(tool.id)}
                className="group p-4 rounded-xl border border-white/[0.08] bg-[#141419] hover:border-white/[0.2] hover:bg-[#191920] text-start transition-colors flex flex-col justify-between gap-4"
              >
                <div className="flex items-center justify-between">
                  <Icon className="w-4 h-4 text-[#A1A0AC] group-hover:text-[#E03E52] transition-colors" aria-hidden="true" />
                  <span className="text-[11px] font-mono text-[#787784]">
                    {tool.stage}
                  </span>
                </div>
                <span className="text-sm font-medium text-[#F4F3EF] leading-snug">
                  {NAV_LABELS[tool.id][lang]}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Projects & Recently Saved Links */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#F4F3EF]">
              {t.dashboard.recentProjectsTitle}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('projects')}
              className="text-xs font-medium text-[#A1A0AC] hover:text-[#F4F3EF] transition-colors"
            >
              {t.dashboard.viewAll}
            </button>
          </div>

          {recentProjects.length === 0 ? (
            <div className="p-8 rounded-xl border border-dashed border-white/[0.12] bg-[#0F0F13] text-center space-y-3">
              <FolderKanban className="w-7 h-7 text-[#787784] mx-auto" aria-hidden="true" />
              <p className="text-sm text-[#A1A0AC]">{t.dashboard.emptyProjects}</p>
              <button
                type="button"
                onClick={onCreateProject}
                className="h-9 px-4 inline-flex items-center gap-2 rounded-lg bg-[#F4F3EF] hover:bg-white text-[#0A0A0C] text-xs font-semibold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.dashboard.newProjectCta}</span>
              </button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              {recentProjects.map((project) => (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => onOpenProject(project.id)}
                  className="group rounded-xl border border-white/[0.08] bg-[#141419] hover:border-white/[0.2] overflow-hidden text-start transition-colors flex flex-col"
                >
                  <div className="h-28 bg-[#191920] overflow-hidden relative">
                    {project.coverUrl ? (
                      <img
                        src={project.coverUrl}
                        alt={project.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover opacity-85 group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#191920] to-[#0F0F13]">
                        <FolderKanban className="w-6 h-6 text-[#787784]" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                  <div className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-semibold text-[#F4F3EF] truncate">
                        {project.name}
                      </h4>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#787784] group-hover:text-[#F4F3EF] shrink-0 transition-colors" aria-hidden="true" />
                    </div>
                    <p className="text-xs text-[#787784]">
                      <span>{GENRE_LABELS[project.genre]?.[lang] || project.genre}</span>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span className="tabular-nums">{formatRelativeDate(project.updatedAt, lang)}</span>
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Recent Saved Links */}
        <section className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#F4F3EF]">
              {t.dashboard.recentLinksTitle}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('link-library')}
              className="text-xs font-medium text-[#A1A0AC] hover:text-[#F4F3EF] transition-colors"
            >
              {t.dashboard.viewAll}
            </button>
          </div>

          {recentLinks.length === 0 ? (
            <div className="p-8 rounded-xl border border-dashed border-white/[0.12] bg-[#0F0F13] text-center space-y-3">
              <Link2 className="w-7 h-7 text-[#787784] mx-auto" aria-hidden="true" />
              <p className="text-sm text-[#A1A0AC]">{t.dashboard.emptyLinks}</p>
              <button
                type="button"
                onClick={onOpenAddLink}
                className="h-9 px-4 inline-flex items-center gap-2 rounded-lg border border-white/[0.14] hover:border-white/[0.28] text-[#F4F3EF] text-xs font-medium transition-colors"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.dashboard.saveLinkCta}</span>
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-white/[0.08] bg-[#141419] divide-y divide-white/[0.06] overflow-hidden">
              {recentLinks.map((lnk) => {
                const safeHref = sanitizeExternalUrl(lnk.url);
                return (
                  <div key={lnk.id} className="p-3.5 flex items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors">
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-sm font-medium text-[#F4F3EF] truncate">{lnk.title}</p>
                      <p className="text-xs text-[#787784] truncate">
                        {lnk.siteName || lnk.url}
                      </p>
                    </div>
                    {safeHref && (
                      <a
                        href={safeHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={t.common.openOriginal}
                        className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#A1A0AC] hover:text-[#F4F3EF] hover:bg-white/[0.06] shrink-0 transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Recently Saved Images */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-[#F4F3EF]">
            {t.dashboard.recentImagesTitle}
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('image-library')}
            className="text-xs font-medium text-[#A1A0AC] hover:text-[#F4F3EF] transition-colors"
          >
            {t.dashboard.viewAll}
          </button>
        </div>

        {recentImages.length === 0 ? (
          <div className="p-8 rounded-xl border border-dashed border-white/[0.12] bg-[#0F0F13] text-center space-y-3">
            <Images className="w-7 h-7 text-[#787784] mx-auto" aria-hidden="true" />
            <p className="text-sm text-[#A1A0AC]">{t.dashboard.emptyImages}</p>
            <button
              type="button"
              onClick={onOpenUploadImage}
              className="h-9 px-4 inline-flex items-center gap-2 rounded-lg bg-[#F4F3EF] hover:bg-white text-[#0A0A0C] text-xs font-semibold transition-colors"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.dashboard.uploadImageCta}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {recentImages.map((img) => (
              <button
                key={img.id}
                type="button"
                onClick={() => onNavigate('image-library')}
                className="group rounded-xl border border-white/[0.08] bg-[#141419] overflow-hidden text-start hover:border-white/[0.2] transition-colors"
              >
                <div className="aspect-[4/5] bg-[#191920] overflow-hidden">
                  {img.imageUrl ? (
                    <img
                      src={img.imageUrl}
                      alt={img.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Images className="w-5 h-5 text-[#787784]" aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div className="p-2.5 space-y-0.5">
                  <p className="text-xs font-medium text-[#F4F3EF] truncate">{img.title}</p>
                  <p className="text-[11px] text-[#787784] truncate">
                    {CATEGORY_LABELS[img.category][lang]}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Stage 3 & Stage 4 empty state anchors */}
      <div className="grid md:grid-cols-2 gap-6">
        <section className="p-5 rounded-xl border border-white/[0.08] bg-[#0F0F13] space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#F4F3EF]">
              {t.dashboard.recentGeneratedTitle}
            </h3>
            <span className="text-[11px] font-mono text-[#787784]">{t.common.stage3Badge}</span>
          </div>
          <p className="text-xs leading-relaxed text-[#787784]">
            {generatedImages.length > 0
              ? `${generatedImages.length}`
              : t.dashboard.emptyGenerated}
          </p>
        </section>

        <section className="p-5 rounded-xl border border-white/[0.08] bg-[#0F0F13] space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#F4F3EF]">
              {t.dashboard.recentWritingTitle}
            </h3>
            <span className="text-[11px] font-mono text-[#787784]">{t.common.stage4Badge}</span>
          </div>
          <p className="text-xs leading-relaxed text-[#787784]">
            {t.dashboard.emptyWriting}
          </p>
        </section>
      </div>
    </div>
  );
}
