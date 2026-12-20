import { useEffect, useMemo, useRef, useState } from 'react';
import { FolderKanban, Images, Link2, Search, X } from 'lucide-react';
import type { Language, MangaProject, NavSection, ReferenceImage, ReferenceLink } from '../types';
import { CATEGORY_LABELS, GENRE_LABELS, getTranslations } from '../lib/i18n';

interface GlobalSearchModalProps {
  open: boolean;
  lang: Language;
  projects: MangaProject[];
  images: ReferenceImage[];
  links: ReferenceLink[];
  onClose: () => void;
  onSelectProject: (projectId: string) => void;
  onNavigate: (section: NavSection) => void;
}

export function GlobalSearchModal({
  open,
  lang,
  projects,
  images,
  links,
  onClose,
  onSelectProject,
  onNavigate,
}: GlobalSearchModalProps) {
  const t = getTranslations(lang);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const normalized = query.trim().toLowerCase();

  const results = useMemo(() => {
    if (!normalized) {
      return { projects: [], images: [], links: [] };
    }
    return {
      projects: projects
        .filter((p) =>
          `${p.name} ${p.description} ${p.genre} ${p.notes}`.toLowerCase().includes(normalized)
        )
        .slice(0, 5),
      images: images
        .filter((img) =>
          `${img.title} ${img.description} ${img.category} ${img.tags.join(' ')}`
            .toLowerCase()
            .includes(normalized)
        )
        .slice(0, 6),
      links: links
        .filter((lnk) =>
          `${lnk.title} ${lnk.url} ${lnk.siteName} ${lnk.notes} ${lnk.tags.join(' ')}`
            .toLowerCase()
            .includes(normalized)
        )
        .slice(0, 6),
    };
  }, [normalized, projects, images, links]);

  if (!open) return null;

  const hasResults =
    results.projects.length > 0 || results.images.length > 0 || results.links.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4">
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.searchModal.title}
        className="relative z-10 w-full max-w-xl rounded-xl border border-white/[0.12] bg-[#141419] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center gap-3 px-4 h-14 border-b border-white/[0.08]">
          <Search className="w-4 h-4 text-[#787784] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchModal.placeholder}
            className="flex-1 bg-transparent text-sm text-[#F4F3EF] placeholder:text-[#787784] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#787784] hover:text-[#F4F3EF] hover:bg-white/[0.05] transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
          {!normalized && (
            <p className="py-8 text-xs text-center text-[#787784]">
              {t.searchModal.hint}
            </p>
          )}

          {normalized && !hasResults && (
            <p className="py-8 text-xs text-center text-[#787784]">
              {t.searchModal.noResults}
            </p>
          )}

          {results.projects.length > 0 && (
            <section className="space-y-1">
              <h3 className="px-2.5 text-[11px] font-medium text-[#787784]">
                {t.searchModal.projectsGroup}
              </h3>
              {results.projects.map((project) => (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => {
                    onSelectProject(project.id);
                    onClose();
                  }}
                  className="w-full px-2.5 py-2 rounded-lg flex items-center gap-3 text-start hover:bg-white/[0.05] transition-colors"
                >
                  <FolderKanban className="w-4 h-4 text-[#E03E52] shrink-0" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#F4F3EF] truncate">{project.name}</p>
                    <p className="text-[11px] text-[#787784] truncate">
                      {GENRE_LABELS[project.genre]?.[lang] || project.genre}
                    </p>
                  </div>
                </button>
              ))}
            </section>
          )}

          {results.images.length > 0 && (
            <section className="space-y-1">
              <h3 className="px-2.5 text-[11px] font-medium text-[#787784]">
                {t.searchModal.imagesGroup}
              </h3>
              {results.images.map((image) => (
                <button
                  key={image.id}
                  type="button"
                  onClick={() => {
                    onNavigate('image-library');
                    onClose();
                  }}
                  className="w-full px-2.5 py-2 rounded-lg flex items-center gap-3 text-start hover:bg-white/[0.05] transition-colors"
                >
                  {image.imageUrl ? (
                    <img
                      src={image.imageUrl}
                      alt={image.title}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded object-cover shrink-0 bg-[#191920]"
                    />
                  ) : (
                    <Images className="w-4 h-4 text-[#A1A0AC] shrink-0" aria-hidden="true" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#F4F3EF] truncate">{image.title}</p>
                    <p className="text-[11px] text-[#787784] truncate">
                      {CATEGORY_LABELS[image.category][lang]}
                    </p>
                  </div>
                </button>
              ))}
            </section>
          )}

          {results.links.length > 0 && (
            <section className="space-y-1">
              <h3 className="px-2.5 text-[11px] font-medium text-[#787784]">
                {t.searchModal.linksGroup}
              </h3>
              {results.links.map((link) => (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => {
                    onNavigate('link-library');
                    onClose();
                  }}
                  className="w-full px-2.5 py-2 rounded-lg flex items-center gap-3 text-start hover:bg-white/[0.05] transition-colors"
                >
                  <Link2 className="w-4 h-4 text-[#A1A0AC] shrink-0" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#F4F3EF] truncate">{link.title}</p>
                    <p className="text-[11px] text-[#787784] truncate">{link.siteName || link.url}</p>
                  </div>
                </button>
              ))}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
