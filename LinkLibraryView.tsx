import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  FolderPlus,
  Globe,
  Link2,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
  AlertCircle,
} from 'lucide-react';
import type {
  Folder,
  Language,
  LinkPreviewResponse,
  MangaProject,
  ReferenceLink,
} from '../types';
import { getTranslations } from '../lib/i18n';
import { extractSiteName, formatRelativeDate, parseTagsInput, sanitizeExternalUrl } from '../lib/urlUtils';

export interface LinkFormValues {
  url: string;
  title: string;
  description: string;
  notes: string;
  tags: string[];
  siteName: string;
  thumbnailUrl: string | null;
  folderId: string | null;
  projectId: string | null;
}

interface LinkLibraryViewProps {
  lang: Language;
  links: ReferenceLink[];
  folders: Folder[];
  projects: MangaProject[];
  addModalOpen: boolean;
  onOpenAddModal: (open: boolean) => void;
  onCreateLink: (values: LinkFormValues) => Promise<void>;
  onUpdateLink: (id: string, patch: Partial<LinkFormValues>) => Promise<void>;
  onRequestDeleteLink: (link: ReferenceLink) => void;
  onCreateFolder: (name: string) => Promise<void>;
  onDeleteFolder: (id: string) => Promise<void>;
}

export function LinkLibraryView({
  lang,
  links,
  folders,
  projects,
  addModalOpen,
  onOpenAddModal,
  onCreateLink,
  onUpdateLink,
  onRequestDeleteLink,
  onCreateFolder,
  onDeleteFolder,
}: LinkLibraryViewProps) {
  const t = getTranslations(lang);

  const [folderFilter, setFolderFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showFolderForm, setShowFolderForm] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>({});

  // Modal form state
  const [editingLink, setEditingLink] = useState<ReferenceLink | null>(null);
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');
  const [siteName, setSiteName] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [folderId, setFolderId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [fetchingPreview, setFetchingPreview] = useState(false);
  const [previewNotice, setPreviewNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const linkFolders = useMemo(
    () => folders.filter((f) => f.libraryType === 'links'),
    [folders]
  );

  const filteredLinks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return links
      .filter((lnk) => (folderFilter === 'all' ? true : lnk.folderId === folderFilter))
      .filter((lnk) =>
        !q
          ? true
          : `${lnk.title} ${lnk.url} ${lnk.siteName} ${lnk.description} ${lnk.notes} ${lnk.tags.join(' ')}`
              .toLowerCase()
              .includes(q)
      );
  }, [links, folderFilter, search]);

  function resetForm() {
    setEditingLink(null);
    setUrl('');
    setTitle('');
    setDescription('');
    setNotes('');
    setTagsRaw('');
    setSiteName('');
    setThumbnailUrl('');
    setFolderId('');
    setProjectId('');
    setPreviewNotice(null);
    setFormError(null);
  }

  function openEditModal(lnk: ReferenceLink) {
    resetForm();
    setEditingLink(lnk);
    setUrl(lnk.url);
    setTitle(lnk.title);
    setDescription(lnk.description);
    setNotes(lnk.notes);
    setTagsRaw(lnk.tags.join(', '));
    setSiteName(lnk.siteName);
    setThumbnailUrl(lnk.thumbnailUrl || '');
    setFolderId(lnk.folderId || '');
    setProjectId(lnk.projectId || '');
    onOpenAddModal(true);
  }

  async function handleFetchPreview() {
    const safeUrl = sanitizeExternalUrl(url);
    if (!safeUrl) {
      setFormError(t.linkLibrary.invalidUrl);
      return;
    }
    setFormError(null);
    setPreviewNotice(null);
    setFetchingPreview(true);
    try {
      const res = await fetch('/api/link-preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: safeUrl }),
      });
      if (!res.ok) {
        setPreviewNotice({ ok: false, text: t.linkLibrary.fetchUnavailable });
        if (!siteName) setSiteName(extractSiteName(safeUrl));
        return;
      }
      const data = (await res.json()) as LinkPreviewResponse;
      if (data.retrieved) {
        if (!title.trim() && data.title) setTitle(data.title);
        if (!description.trim() && data.description) setDescription(data.description);
        if (!siteName.trim() && data.siteName) setSiteName(data.siteName);
        if (!thumbnailUrl.trim() && data.thumbnailUrl) setThumbnailUrl(data.thumbnailUrl);
        setPreviewNotice({ ok: true, text: t.linkLibrary.fetchSuccess });
      } else {
        if (!siteName.trim()) setSiteName(data.siteName || extractSiteName(safeUrl));
        setPreviewNotice({ ok: false, text: t.linkLibrary.fetchUnavailable });
      }
    } catch {
      setPreviewNotice({ ok: false, text: t.linkLibrary.fetchUnavailable });
    } finally {
      setFetchingPreview(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const safeUrl = sanitizeExternalUrl(url);
    if (!safeUrl) {
      setFormError(t.linkLibrary.invalidUrl);
      return;
    }
    const safeThumb = thumbnailUrl.trim() ? sanitizeExternalUrl(thumbnailUrl.trim()) : null;
    if (thumbnailUrl.trim() && !safeThumb) {
      setFormError(t.linkLibrary.invalidUrl);
      return;
    }

    const finalSite = siteName.trim() || extractSiteName(safeUrl);
    const finalTitle = title.trim() || finalSite || safeUrl;
    const payload: LinkFormValues = {
      url: safeUrl,
      title: finalTitle.slice(0, 200),
      description: description.trim(),
      notes: notes.trim(),
      tags: parseTagsInput(tagsRaw),
      siteName: finalSite,
      thumbnailUrl: safeThumb,
      folderId: folderId || null,
      projectId: projectId || null,
    };

    setSaving(true);
    try {
      if (editingLink) {
        await onUpdateLink(editingLink.id, payload);
      } else {
        await onCreateLink(payload);
      }
      onOpenAddModal(false);
      resetForm();
    } finally {
      setSaving(false);
    }
  }

  async function handleCopy(lnk: ReferenceLink) {
    try {
      await navigator.clipboard.writeText(lnk.url);
      setCopiedId(lnk.id);
      setTimeout(() => setCopiedId((prev) => (prev === lnk.id ? null : prev)), 1800);
    } catch {
      // Clipboard API restricted
    }
  }

  async function handleAddFolder(e: React.FormEvent) {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    await onCreateFolder(newFolderName.trim());
    setNewFolderName('');
    setShowFolderForm(false);
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-[#F4F3EF]">{t.linkLibrary.title}</h2>
          <p className="text-xs text-[#A1A0AC]">{t.linkLibrary.subtitle}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowFolderForm((v) => !v)}
            className="h-10 px-3.5 inline-flex items-center gap-2 rounded-lg border border-white/[0.12] hover:border-white/[0.24] text-xs font-medium text-[#F4F3EF] transition-colors whitespace-nowrap"
          >
            <FolderPlus className="w-4 h-4 text-[#A1A0AC]" aria-hidden="true" />
            <span>{t.common.newFolder}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              resetForm();
              onOpenAddModal(true);
            }}
            className="h-10 px-4 inline-flex items-center gap-2 rounded-lg bg-[#E03E52] hover:bg-[#EB5265] text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{t.linkLibrary.addLink}</span>
          </button>
        </div>
      </div>

      {/* Inline Folder Form */}
      {showFolderForm && (
        <form
          onSubmit={handleAddFolder}
          className="p-4 rounded-xl border border-white/[0.08] bg-[#141419] flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
        >
          <input
            type="text"
            required
            maxLength={80}
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder={t.common.folderName}
            className="flex-1 h-9 rounded-lg border border-white/[0.1] bg-[#0F0F13] px-3 text-xs text-[#F4F3EF] placeholder:text-[#787784] focus:outline-none focus:border-[#E03E52]/60"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-[#F4F3EF] hover:bg-white text-[#0A0A0C] text-xs font-semibold"
            >
              {t.common.create}
            </button>
            <button
              type="button"
              onClick={() => setShowFolderForm(false)}
              className="h-9 px-3 rounded-lg border border-white/[0.1] text-xs text-[#A1A0AC] hover:text-[#F4F3EF]"
            >
              {t.common.cancel}
            </button>
          </div>
        </form>
      )}

      {/* Search + Folder Filter */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFolderFilter('all')}
            className={`h-8 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              folderFilter === 'all'
                ? 'bg-[#24242D] text-[#F4F3EF]'
                : 'text-[#A1A0AC] hover:text-[#F4F3EF] hover:bg-white/[0.04]'
            }`}
          >
            {t.common.allFolders}
          </button>
          {linkFolders.map((folder) => (
            <div key={folder.id} className="inline-flex items-center rounded-md bg-[#141419] border border-white/[0.06]">
              <button
                type="button"
                onClick={() => setFolderFilter(folder.id)}
                className={`h-8 px-3 text-xs font-medium rounded-s-md transition-colors whitespace-nowrap ${
                  folderFilter === folder.id
                    ? 'bg-[#24242D] text-[#F4F3EF]'
                    : 'text-[#A1A0AC] hover:text-[#F4F3EF]'
                }`}
              >
                {folder.name}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (folderFilter === folder.id) setFolderFilter('all');
                  onDeleteFolder(folder.id);
                }}
                aria-label={t.common.delete}
                className="h-8 px-1.5 text-[#787784] hover:text-[#E03E52]"
              >
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="w-4 h-4 text-[#787784] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.linkLibrary.searchPlaceholder}
            className="w-full h-9 ps-9 pe-3 rounded-lg border border-white/[0.08] bg-[#141419] text-xs text-[#F4F3EF] placeholder:text-[#787784] focus:border-[#E03E52]/60 focus:outline-none"
          />
        </div>
      </div>

      {/* Links Grid */}
      {filteredLinks.length === 0 ? (
        <div className="py-16 px-6 rounded-xl border border-dashed border-white/[0.12] bg-[#0F0F13] text-center space-y-3">
          <Link2 className="w-9 h-9 text-[#787784] mx-auto" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-[#F4F3EF]">{t.linkLibrary.emptyTitle}</h3>
          <p className="text-xs text-[#787784] max-w-sm mx-auto">{t.linkLibrary.emptyBody}</p>
          <button
            type="button"
            onClick={() => {
              resetForm();
              onOpenAddModal(true);
            }}
            className="mt-2 h-9 px-4 inline-flex items-center gap-2 rounded-lg bg-[#F4F3EF] hover:bg-white text-[#0A0A0C] text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.linkLibrary.addLink}</span>
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredLinks.map((lnk) => {
            const safeHref = sanitizeExternalUrl(lnk.url);
            const safeThumb = lnk.thumbnailUrl ? sanitizeExternalUrl(lnk.thumbnailUrl) : null;
            const folderName = linkFolders.find((f) => f.id === lnk.folderId)?.name;
            const projectName = projects.find((p) => p.id === lnk.projectId)?.name;

            return (
              <article
                key={lnk.id}
                className="rounded-xl border border-white/[0.08] bg-[#141419] hover:border-white/[0.18] overflow-hidden flex flex-col transition-colors"
              >
                <div className="h-36 bg-[#191920] overflow-hidden relative">
                  {safeThumb && !failedThumbIds[lnk.id] ? (
                    <img
                      src={safeThumb}
                      alt={lnk.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedThumbIds((prev) => ({ ...prev, [lnk.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-[#191920] to-[#0F0F13] px-4 text-center">
                      <Link2 className="w-5 h-5 text-[#787784]" aria-hidden="true" />
                      <span className="text-[11px] font-mono text-[#787784] truncate max-w-full">
                        {lnk.siteName || extractSiteName(lnk.url)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <p className="text-[11px] text-[#787784] truncate">
                      <span>{lnk.siteName || extractSiteName(lnk.url)}</span>
                      {folderName && (
                        <>
                          <span aria-hidden="true" className="mx-1.5">·</span>
                          <span>{folderName}</span>
                        </>
                      )}
                      {projectName && (
                        <>
                          <span aria-hidden="true" className="mx-1.5">·</span>
                          <span>{projectName}</span>
                        </>
                      )}
                    </p>
                    <h3 className="text-sm font-semibold text-[#F4F3EF] line-clamp-1">
                      {lnk.title}
                    </h3>
                    {(lnk.notes || lnk.description) && (
                      <p className="text-xs text-[#A1A0AC] line-clamp-2 leading-relaxed">
                        {lnk.notes || lnk.description}
                      </p>
                    )}
                    {lnk.tags.length > 0 && (
                      <p className="text-[11px] text-[#787784] truncate">
                        {lnk.tags.join(' · ')}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                    <span className="text-[11px] tabular-nums text-[#787784]">
                      {formatRelativeDate(lnk.createdAt, lang)}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleCopy(lnk)}
                        aria-label={t.common.copyLink}
                        title={copiedId === lnk.id ? t.common.copied : t.common.copyLink}
                        className="w-7 h-7 inline-flex items-center justify-center rounded-md text-[#A1A0AC] hover:text-[#F4F3EF] hover:bg-white/[0.06]"
                      >
                        {copiedId === lnk.id ? (
                          <Check className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </button>
                      {safeHref && (
                        <a
                          href={safeHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={t.common.openOriginal}
                          className="w-7 h-7 inline-flex items-center justify-center rounded-md text-[#A1A0AC] hover:text-[#F4F3EF] hover:bg-white/[0.06]"
                        >
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditModal(lnk)}
                        aria-label={t.common.edit}
                        className="w-7 h-7 inline-flex items-center justify-center rounded-md text-[#A1A0AC] hover:text-[#F4F3EF] hover:bg-white/[0.06]"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestDeleteLink(lnk)}
                        aria-label={t.common.delete}
                        className="w-7 h-7 inline-flex items-center justify-center rounded-md text-[#A1A0AC] hover:text-[#E03E52] hover:bg-[#E03E52]/10"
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

      {/* Save / Edit Link Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6 overflow-y-auto">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-[2px]"
            onClick={() => {
              onOpenAddModal(false);
              resetForm();
            }}
            aria-hidden="true"
          />
          <form
            onSubmit={handleSubmit}
            className="relative z-10 w-full max-w-lg rounded-xl border border-white/[0.12] bg-[#141419] p-6 space-y-4 shadow-2xl my-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#F4F3EF]">
                {editingLink ? t.linkLibrary.editLink : t.linkLibrary.addLink}
              </h3>
              <button
                type="button"
                onClick={() => {
                  onOpenAddModal(false);
                  resetForm();
                }}
                aria-label={t.common.close}
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#787784] hover:text-[#F4F3EF] hover:bg-white/[0.05]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#A1A0AC]">
                  {t.linkLibrary.urlLabel}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    required
                    type="url"
                    value={url}
                    onChange={(e) => {
                      setUrl(e.target.value);
                      setFormError(null);
                    }}
                    placeholder={t.linkLibrary.urlPlaceholder}
                    dir="ltr"
                    className="flex-1 h-10 rounded-lg border border-white/[0.1] bg-[#0F0F13] px-3 text-sm text-[#F4F3EF] placeholder:text-[#787784] focus:outline-none focus:border-[#E03E52]/60"
                  />
                  <button
                    type="button"
                    onClick={handleFetchPreview}
                    disabled={fetchingPreview || !url.trim()}
                    className="h-10 px-3 inline-flex items-center gap-1.5 rounded-lg border border-white/[0.14] hover:border-white/[0.26] bg-[#191920] text-xs font-medium text-[#F4F3EF] whitespace-nowrap shrink-0 disabled:opacity-50"
                  >
                    {fetchingPreview ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Globe className="w-3.5 h-3.5 text-[#A1A0AC]" aria-hidden="true" />
                    )}
                    <span className="hidden sm:inline">
                      {fetchingPreview ? t.linkLibrary.fetchingPreview : t.linkLibrary.fetchPreview}
                    </span>
                  </button>
                </div>
              </div>

              {formError && (
                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-[#E03E52]/10 border border-[#E03E52]/30 text-xs text-[#F4F3EF]">
                  <AlertCircle className="w-3.5 h-3.5 text-[#E03E52] shrink-0" aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              )}

              {previewNotice && (
                <p
                  className={`text-xs leading-relaxed ${
                    previewNotice.ok ? 'text-[#16A34A]' : 'text-[#D97706]'
                  }`}
                >
                  {previewNotice.text}
                </p>
              )}

              <div className="space-y-1">
                <label className="text-xs font-medium text-[#A1A0AC]">{t.linkLibrary.titleLabel}</label>
                <input
                  maxLength={200}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t.linkLibrary.titlePlaceholder}
                  className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#0F0F13] px-3 text-sm text-[#F4F3EF] placeholder:text-[#787784] focus:outline-none focus:border-[#E03E52]/60"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#A1A0AC]">
                    {t.linkLibrary.siteNameLabel}
                  </label>
                  <input
                    value={siteName}
                    onChange={(e) => setSiteName(e.target.value)}
                    placeholder={t.linkLibrary.siteNamePlaceholder}
                    className="w-full h-9 rounded-lg border border-white/[0.1] bg-[#0F0F13] px-3 text-xs text-[#F4F3EF] placeholder:text-[#787784] focus:outline-none focus:border-[#E03E52]/60"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#A1A0AC]">
                    {t.linkLibrary.thumbnailLabel}
                  </label>
                  <input
                    type="url"
                    dir="ltr"
                    value={thumbnailUrl}
                    onChange={(e) => setThumbnailUrl(e.target.value)}
                    placeholder={t.linkLibrary.thumbnailPlaceholder}
                    className="w-full h-9 rounded-lg border border-white/[0.1] bg-[#0F0F13] px-3 text-xs text-[#F4F3EF] placeholder:text-[#787784] focus:outline-none focus:border-[#E03E52]/60"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#A1A0AC]">{t.common.allFolders}</label>
                  <select
                    value={folderId}
                    onChange={(e) => setFolderId(e.target.value)}
                    className="w-full h-9 rounded-lg border border-white/[0.1] bg-[#0F0F13] px-3 text-xs text-[#F4F3EF] focus:outline-none focus:border-[#E03E52]/60"
                  >
                    <option value="">{t.common.uncategorized}</option>
                    {linkFolders.map((f) => (
                      <option key={f.id} value={f.id}>{f.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#A1A0AC]">{t.common.project}</label>
                  <select
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    className="w-full h-9 rounded-lg border border-white/[0.1] bg-[#0F0F13] px-3 text-xs text-[#F4F3EF] focus:outline-none focus:border-[#E03E52]/60"
                  >
                    <option value="">{t.common.noProject}</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-[#A1A0AC]">{t.common.tags}</label>
                <input
                  value={tagsRaw}
                  onChange={(e) => setTagsRaw(e.target.value)}
                  placeholder={t.common.tagsPlaceholder}
                  className="w-full h-9 rounded-lg border border-white/[0.1] bg-[#0F0F13] px-3 text-xs text-[#F4F3EF] placeholder:text-[#787784] focus:outline-none focus:border-[#E03E52]/60"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-[#A1A0AC]">{t.common.notes}</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t.linkLibrary.notesPlaceholder}
                  className="w-full rounded-lg border border-white/[0.1] bg-[#0F0F13] px-3 py-2 text-xs text-[#F4F3EF] placeholder:text-[#787784] focus:outline-none focus:border-[#E03E52]/60 resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  onOpenAddModal(false);
                  resetForm();
                }}
                className="h-9 px-4 rounded-lg border border-white/[0.1] text-xs font-medium text-[#A1A0AC] hover:text-[#F4F3EF]"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={saving || !url.trim()}
                className="h-9 px-5 rounded-lg bg-[#E03E52] hover:bg-[#EB5265] text-xs font-semibold text-white disabled:opacity-50"
              >
                {saving ? t.common.saving : t.common.save}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
