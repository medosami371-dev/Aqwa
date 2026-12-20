import { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  FolderKanban,
  Images,
  Link2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  ARTWORK_ASSETS,
  MANGA_GENRES,
  type Language,
  type MangaProject,
  type ReferenceImage,
  type ReferenceLink,
} from '../types';
import { CATEGORY_LABELS, GENRE_LABELS, getTranslations } from '../lib/i18n';
import { formatRelativeDate, sanitizeExternalUrl } from '../lib/urlUtils';

export interface ProjectFormValues {
  name: string;
  description: string;
  genre: string;
  coverUrl: string | null;
  notes: string;
}

interface ProjectsViewProps {
  lang: Language;
  projects: MangaProject[];
  images: ReferenceImage[];
  links: ReferenceLink[];
  selectedProjectId: string | null;
  createModalOpen: boolean;
  onSelectProject: (id: string | null) => void;
  onOpenCreateModal: (open: boolean) => void;
  onCreateProject: (values: ProjectFormValues) => Promise<void>;
  onUpdateProject: (id: string, patch: Partial<ProjectFormValues & { status: 'active' | 'archived' }>) => Promise<void>;
  onRequestDeleteProject: (project: MangaProject) => void;
}

export function ProjectsView({
  lang,
  projects,
  images,
  links,
  selectedProjectId,
  createModalOpen,
  onSelectProject,
  onOpenCreateModal,
  onCreateProject,
  onUpdateProject,
  onRequestDeleteProject,
}: ProjectsViewProps) {
  const t = getTranslations(lang);
  const isRtl = lang === 'ar';
  const BackArrow = isRtl ? ArrowRight : ArrowLeft;

  const [tab, setTab] = useState<'active' | 'archived'>('active');
  const [search, setSearch] = useState('');
  const [editingProject, setEditingProject] = useState<MangaProject | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState<ProjectFormValues>({
    name: '',
    description: '',
    genre: 'Shonen',
    coverUrl: ARTWORK_ASSETS.coverClouds,
    notes: '',
  });
  const [notesDraft, setNotesDraft] = useState<string | null>(null);

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) || null,
    [projects, selectedProjectId]
  );

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects
      .filter((p) => p.status === tab)
      .filter((p) =>
        !q
          ? true
          : `${p.name} ${p.description} ${p.genre} ${p.notes}`.toLowerCase().includes(q)
      );
  }, [projects, tab, search]);

  const activeCount = projects.filter((p) => p.status === 'active').length;
  const archivedCount = projects.filter((p) => p.status === 'archived').length;

  function openNewModal() {
    setEditingProject(null);
    setForm({
      name: '',
      description: '',
      genre: 'Shonen',
      coverUrl: ARTWORK_ASSETS.coverClouds,
      notes: '',
    });
    onOpenCreateModal(true);
  }

  function openEditModal(project: MangaProject) {
    setEditingProject(project);
    setForm({
      name: project.name,
      description: project.description,
      genre: project.genre,
      coverUrl: project.coverUrl,
      notes: project.notes,
    });
    onOpenCreateModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      if (editingProject) {
        await onUpdateProject(editingProject.id, {
          name: form.name.trim(),
          description: form.description.trim(),
          genre: form.genre,
          coverUrl: form.coverUrl,
          notes: form.notes,
        });
      } else {
        await onCreateProject({
          name: form.name.trim(),
          description: form.description.trim(),
          genre: form.genre,
          coverUrl: form.coverUrl,
          notes: form.notes,
        });
      }
      onOpenCreateModal(false);
      setEditingProject(null);
    } finally {
      setSaving(false);
    }
  }

  // Dedicated Project Workspace View
  if (selectedProject) {
    const projectImages = images.filter((i) => i.projectId === selectedProject.id);
    const projectLinks = links.filter((l) => l.projectId === selectedProject.id);
    const currentNotes = notesDraft !== null ? notesDraft : selectedProject.notes;

    return (
      <div className="space-y-6 pb-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              setNotesDraft(null);
              onSelectProject(null);
            }}
            className="inline-flex items-center gap-2 text-xs font-medium text-[#A1A0AC] hover:text-[#F4F3EF] transition-colors"
          >
            <BackArrow className="w-4 h-4" aria-hidden="true" />
            <span>{t.projects.backToProjects}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openEditModal(selectedProject)}
              className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] hover:border-white/[0.24] text-xs font-medium text-[#F4F3EF] transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.common.edit}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateProject(selectedProject.id, {
                  status: selectedProject.status === 'active' ? 'archived' : 'active',
                })
              }
              className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] hover:border-white/[0.24] text-xs font-medium text-[#A1A0AC] hover:text-[#F4F3EF] transition-colors"
            >
              {selectedProject.status === 'active' ? (
                <>
                  <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.common.archive}</span>
                </>
              ) : (
                <>
                  <ArchiveRestore className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.common.restore}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onRequestDeleteProject(selectedProject)}
              className="h-9 px-3 inline-flex items-center justify-center rounded-lg border border-[#E03E52]/30 text-[#E03E52] hover:bg-[#E03E52]/10 transition-colors"
              aria-label={t.common.delete}
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Project Hero */}
        <section className="rounded-xl border border-white/[0.08] bg-[#141419] overflow-hidden grid md:grid-cols-12">
          <div className="md:col-span-4 h-52 md:h-auto bg-[#191920] overflow-hidden">
            {selectedProject.coverUrl ? (
              <img
                src={selectedProject.coverUrl}
                alt={selectedProject.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <FolderKanban className="w-10 h-10 text-[#787784]" aria-hidden="true" />
              </div>
            )}
          </div>
          <div className="md:col-span-8 p-6 space-y-4 flex flex-col justify-between">
            <div className="space-y-2">
              <p className="text-xs text-[#A1A0AC]">
                <span>{GENRE_LABELS[selectedProject.genre]?.[lang] || selectedProject.genre}</span>
                <span aria-hidden="true" className="mx-2 text-[#787784]">·</span>
                <span>{selectedProject.status === 'active' ? t.common.active : t.common.archived}</span>
                <span aria-hidden="true" className="mx-2 text-[#787784]">·</span>
                <span className="tabular-nums">
                  {t.projects.updatedAt}: {formatRelativeDate(selectedProject.updatedAt, lang)}
                </span>
              </p>
              <h2 className="text-2xl font-bold text-[#F4F3EF]">{selectedProject.name}</h2>
              {selectedProject.description && (
                <p className="text-sm leading-relaxed text-[#A1A0AC]">
                  {selectedProject.description}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-white/[0.08]">
              <div>
                <p className="text-[11px] text-[#787784]">{t.projects.savedImages}</p>
                <p className="text-lg font-mono tabular-nums text-[#F4F3EF]">{projectImages.length}</p>
              </div>
              <div>
                <p className="text-[11px] text-[#787784]">{t.projects.savedLinks}</p>
                <p className="text-lg font-mono tabular-nums text-[#F4F3EF]">{projectLinks.length}</p>
              </div>
              <div>
                <p className="text-[11px] text-[#787784]">{t.projects.chapters}</p>
                <p className="text-lg font-mono tabular-nums text-[#F4F3EF]">{selectedProject.chaptersCount}</p>
              </div>
              <div>
                <p className="text-[11px] text-[#787784]">{t.projects.characters}</p>
                <p className="text-lg font-mono tabular-nums text-[#F4F3EF]">{selectedProject.charactersCount}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Project Notes */}
        <section className="p-5 rounded-xl border border-white/[0.08] bg-[#141419] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#F4F3EF]">{t.projects.notesLabel}</h3>
            {notesDraft !== null && notesDraft !== selectedProject.notes && (
              <button
                type="button"
                onClick={async () => {
                  await onUpdateProject(selectedProject.id, { notes: notesDraft });
                  setNotesDraft(null);
                }}
                className="h-8 px-3 rounded-lg bg-[#E03E52] hover:bg-[#EB5265] text-xs font-semibold text-white transition-colors"
              >
                {t.common.save}
              </button>
            )}
          </div>
          <textarea
            value={currentNotes}
            onChange={(e) => setNotesDraft(e.target.value)}
            rows={4}
            placeholder={t.projects.notesPlaceholder}
            className="w-full rounded-lg border border-white/[0.08] bg-[#0F0F13] px-3.5 py-2.5 text-sm text-[#F4F3EF] placeholder:text-[#787784] focus:border-[#E03E52]/60 focus:outline-none resize-y"
          />
          <p className="text-xs text-[#787784]">{t.projects.storyBibleNote}</p>
        </section>

        {/* Linked References */}
        <div className="grid lg:grid-cols-2 gap-6">
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-[#F4F3EF] flex items-center gap-2">
              <Images className="w-4 h-4 text-[#A1A0AC]" aria-hidden="true" />
              <span>{t.projects.savedImages}</span>
            </h3>
            {projectImages.length === 0 ? (
              <p className="p-6 rounded-xl border border-dashed border-white/[0.1] text-xs text-[#787784] text-center">
                {t.dashboard.emptyImages}
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {projectImages.map((img) => (
                  <div key={img.id} className="rounded-xl border border-white/[0.08] bg-[#141419] overflow-hidden">
                    <div className="aspect-square bg-[#191920]">
                      {img.imageUrl && (
                        <img
                          src={img.imageUrl}
                          alt={img.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="p-2.5">
                      <p className="text-xs font-medium text-[#F4F3EF] truncate">{img.title}</p>
                      <p className="text-[11px] text-[#787784] truncate">
                        {CATEGORY_LABELS[img.category][lang]}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-[#F4F3EF] flex items-center gap-2">
              <Link2 className="w-4 h-4 text-[#A1A0AC]" aria-hidden="true" />
              <span>{t.projects.savedLinks}</span>
            </h3>
            {projectLinks.length === 0 ? (
              <p className="p-6 rounded-xl border border-dashed border-white/[0.1] text-xs text-[#787784] text-center">
                {t.dashboard.emptyLinks}
              </p>
            ) : (
              <div className="rounded-xl border border-white/[0.08] bg-[#141419] divide-y divide-white/[0.06]">
                {projectLinks.map((lnk) => {
                  const safeHref = sanitizeExternalUrl(lnk.url);
                  return (
                    <div key={lnk.id} className="p-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#F4F3EF] truncate">{lnk.title}</p>
                        <p className="text-xs text-[#787784] truncate">{lnk.siteName || lnk.url}</p>
                      </div>
                      {safeHref && (
                        <a
                          href={safeHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#A1A0AC] hover:text-[#F4F3EF] hover:bg-white/[0.06]"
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

        {/* Keep Edit Modal reachable from workspace */}
        {renderProjectModal()}
      </div>
    );
  }

  function renderProjectModal() {
    if (!createModalOpen) return null;
    const coverOptions = [
      { label: t.projects.coverNone, value: null },
      { label: t.projects.coverClouds, value: ARTWORK_ASSETS.coverClouds },
      { label: t.projects.coverAlley, value: ARTWORK_ASSETS.coverAlley },
    ];

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6 overflow-y-auto">
        <div
          className="fixed inset-0 bg-black/75 backdrop-blur-[2px]"
          onClick={() => onOpenCreateModal(false)}
          aria-hidden="true"
        />
        <form
          onSubmit={handleSubmit}
          className="relative z-10 w-full max-w-lg rounded-xl border border-white/[0.12] bg-[#141419] p-6 space-y-5 shadow-2xl"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#F4F3EF]">
              {editingProject ? t.projects.editProject : t.projects.newProject}
            </h3>
            <button
              type="button"
              onClick={() => onOpenCreateModal(false)}
              aria-label={t.common.close}
              className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#787784] hover:text-[#F4F3EF] hover:bg-white/[0.05]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#A1A0AC]">
                {t.projects.nameLabel}
              </label>
              <input
                required
                maxLength={140}
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder={t.projects.namePlaceholder}
                className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#0F0F13] px-3 text-sm text-[#F4F3EF] placeholder:text-[#787784] focus:border-[#E03E52]/60 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#A1A0AC]">
                {t.projects.genreLabel}
              </label>
              <select
                value={form.genre}
                onChange={(e) => setForm((f) => ({ ...f, genre: e.target.value }))}
                className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#0F0F13] px-3 text-sm text-[#F4F3EF] focus:border-[#E03E52]/60 focus:outline-none"
              >
                {MANGA_GENRES.map((genre) => (
                  <option key={genre} value={genre}>
                    {GENRE_LABELS[genre]?.[lang] || genre}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#A1A0AC]">
                {t.projects.descriptionLabel}
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder={t.projects.descriptionPlaceholder}
                className="w-full rounded-lg border border-white/[0.1] bg-[#0F0F13] px-3 py-2 text-sm text-[#F4F3EF] placeholder:text-[#787784] focus:border-[#E03E52]/60 focus:outline-none resize-none"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-[#A1A0AC]">
                {t.projects.coverLabel}
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                {coverOptions.map((opt) => {
                  const active = form.coverUrl === opt.value;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, coverUrl: opt.value }))}
                      className={`rounded-lg border overflow-hidden text-start transition-colors ${
                        active
                          ? 'border-[#E03E52] bg-[#E03E52]/10'
                          : 'border-white/[0.1] bg-[#0F0F13] hover:border-white/[0.22]'
                      }`}
                    >
                      <div className="h-20 bg-[#191920] overflow-hidden">
                        {opt.value ? (
                          <img
                            src={opt.value}
                            alt={opt.label}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <FolderKanban className="w-5 h-5 text-[#787784]" aria-hidden="true" />
                          </div>
                        )}
                      </div>
                      <p className="px-2 py-1.5 text-[11px] text-[#A1A0AC] truncate">
                        {opt.label}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => onOpenCreateModal(false)}
              className="h-9 px-4 rounded-lg border border-white/[0.1] hover:border-white/[0.2] text-xs font-medium text-[#A1A0AC] hover:text-[#F4F3EF]"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={saving || !form.name.trim()}
              className="h-9 px-5 rounded-lg bg-[#E03E52] hover:bg-[#EB5265] text-xs font-semibold text-white transition-colors disabled:opacity-50"
            >
              {saving ? t.common.saving : editingProject ? t.common.save : t.common.create}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-[#F4F3EF]">{t.projects.title}</h2>
          <p className="text-xs text-[#A1A0AC]">{t.projects.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={openNewModal}
          className="h-10 px-4 inline-flex items-center justify-center gap-2 rounded-lg bg-[#E03E52] hover:bg-[#EB5265] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{t.projects.newProject}</span>
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#141419] border border-white/[0.08] self-start">
          <button
            type="button"
            onClick={() => setTab('active')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'active'
                ? 'bg-[#24242D] text-[#F4F3EF]'
                : 'text-[#A1A0AC] hover:text-[#F4F3EF]'
            }`}
          >
            {t.projects.activeTab} ({activeCount})
          </button>
          <button
            type="button"
            onClick={() => setTab('archived')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'archived'
                ? 'bg-[#24242D] text-[#F4F3EF]'
                : 'text-[#A1A0AC] hover:text-[#F4F3EF]'
            }`}
          >
            {t.projects.archivedTab} ({archivedCount})
          </button>
        </div>

        <div className="relative flex-1 max-w-sm">
          <Search
            className="w-4 h-4 text-[#787784] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.projects.searchPlaceholder}
            className="w-full h-9 ps-9 pe-3 rounded-lg border border-white/[0.08] bg-[#141419] text-xs text-[#F4F3EF] placeholder:text-[#787784] focus:border-[#E03E52]/60 focus:outline-none"
          />
        </div>
      </div>

      {/* Projects Grid */}
      {filteredProjects.length === 0 ? (
        <div className="py-16 px-6 rounded-xl border border-dashed border-white/[0.12] bg-[#0F0F13] text-center space-y-3">
          <FolderKanban className="w-9 h-9 text-[#787784] mx-auto" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-[#F4F3EF]">{t.projects.emptyTitle}</h3>
          <p className="text-xs text-[#787784] max-w-sm mx-auto">{t.projects.emptyBody}</p>
          {tab === 'active' && (
            <button
              type="button"
              onClick={openNewModal}
              className="mt-2 h-9 px-4 inline-flex items-center gap-2 rounded-lg bg-[#F4F3EF] hover:bg-white text-[#0A0A0C] text-xs font-semibold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.projects.newProject}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProjects.map((project) => {
            const linkedImgCount = images.filter((i) => i.projectId === project.id).length;
            const linkedLnkCount = links.filter((l) => l.projectId === project.id).length;
            return (
              <article
                key={project.id}
                className="group rounded-xl border border-white/[0.08] bg-[#141419] hover:border-white/[0.18] overflow-hidden flex flex-col transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onSelectProject(project.id)}
                  className="h-40 bg-[#191920] overflow-hidden w-full text-start"
                >
                  {project.coverUrl ? (
                    <img
                      src={project.coverUrl}
                      alt={project.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover opacity-90 group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#191920] to-[#0F0F13]">
                      <FolderKanban className="w-8 h-8 text-[#787784]" aria-hidden="true" />
                    </div>
                  )}
                </button>
                <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <p className="text-[11px] text-[#787784]">
                      <span>{GENRE_LABELS[project.genre]?.[lang] || project.genre}</span>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span className="tabular-nums">{formatRelativeDate(project.updatedAt, lang)}</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => onSelectProject(project.id)}
                      className="text-base font-semibold text-[#F4F3EF] hover:text-[#E03E52] transition-colors text-start block truncate w-full"
                    >
                      {project.name}
                    </button>
                    {project.description && (
                      <p className="text-xs text-[#A1A0AC] line-clamp-2 leading-relaxed">
                        {project.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono tabular-nums text-[#787784]">
                      {linkedImgCount} IMG · {linkedLnkCount} URL
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(project)}
                        aria-label={t.common.edit}
                        className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#A1A0AC] hover:text-[#F4F3EF] hover:bg-white/[0.06]"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateProject(project.id, {
                            status: project.status === 'active' ? 'archived' : 'active',
                          })
                        }
                        aria-label={project.status === 'active' ? t.common.archive : t.common.restore}
                        className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#A1A0AC] hover:text-[#F4F3EF] hover:bg-white/[0.06]"
                      >
                        {project.status === 'active' ? (
                          <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <ArchiveRestore className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestDeleteProject(project)}
                        aria-label={t.common.delete}
                        className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#A1A0AC] hover:text-[#E03E52] hover:bg-[#E03E52]/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {renderProjectModal()}
    </div>
  );
}
