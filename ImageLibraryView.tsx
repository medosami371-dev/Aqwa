import { useMemo, useRef, useState } from 'react';
import {
  Download,
  FolderPlus,
  Images,
  Pencil,
  Search,
  Trash2,
  Upload,
  X,
  AlertCircle,
} from 'lucide-react';
import {
  IMAGE_CATEGORIES,
  type Folder,
  type ImageCategory,
  type Language,
  type MangaProject,
  type ReferenceImage,
} from '../types';
import { CATEGORY_LABELS, getTranslations } from '../lib/i18n';
import {
  formatBytes,
  formatRelativeDate,
  parseTagsInput,
  readImageDimensions,
  triggerFileDownload,
} from '../lib/urlUtils';

interface ImageLibraryViewProps {
  lang: Language;
  isCloudMode: boolean;
  images: ReferenceImage[];
  folders: Folder[];
  projects: MangaProject[];
  uploadModalOpen: boolean;
  onOpenUploadModal: (open: boolean) => void;
  onUploadImage: (
    file: File,
    meta: {
      title: string;
      description: string;
      category: ImageCategory;
      tags: string[];
      folderId: string | null;
      projectId: string | null;
      width: number | null;
      height: number | null;
    }
  ) => Promise<void>;
  onUpdateImage: (
    id: string,
    patch: Partial<Pick<ReferenceImage, 'title' | 'description' | 'category' | 'tags' | 'folderId' | 'projectId'>>
  ) => Promise<void>;
  onRequestDeleteImage: (image: ReferenceImage) => void;
  onCreateFolder: (name: string) => Promise<void>;
  onDeleteFolder: (id: string) => Promise<void>;
}

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
const MAX_FILE_BYTES = 10 * 1024 * 1024;

export function ImageLibraryView({
  lang,
  isCloudMode,
  images,
  folders,
  projects,
  uploadModalOpen,
  onOpenUploadModal,
  onUploadImage,
  onUpdateImage,
  onRequestDeleteImage,
  onCreateFolder,
  onDeleteFolder,
}: ImageLibraryViewProps) {
  const t = getTranslations(lang);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [categoryFilter, setCategoryFilter] = useState<'all' | ImageCategory>('all');
  const [folderFilter, setFolderFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [newFolderName, setNewFolderName] = useState('');
  const [showFolderForm, setShowFolderForm] = useState(false);

  const [previewImage, setPreviewImage] = useState<ReferenceImage | null>(null);
  const [editingImage, setEditingImage] = useState<ReferenceImage | null>(null);

  // Upload form state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ImageCategory>('Poses');
  const [tagsRaw, setTagsRaw] = useState('');
  const [folderId, setFolderId] = useState<string>('');
  const [projectId, setProjectId] = useState<string>('');

  const imageFolders = useMemo(
    () => folders.filter((f) => f.libraryType === 'images'),
    [folders]
  );

  const filteredImages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return images
      .filter((img) => (categoryFilter === 'all' ? true : img.category === categoryFilter))
      .filter((img) => {
        if (folderFilter === 'all') return true;
        if (folderFilter === 'none') return !img.folderId;
        return img.folderId === folderFilter;
      })
      .filter((img) =>
        !q
          ? true
          : `${img.title} ${img.description} ${img.category} ${img.tags.join(' ')}`
              .toLowerCase()
              .includes(q)
      );
  }, [images, categoryFilter, folderFilter, search]);

  function resetModal() {
    if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
    setSelectedFile(null);
    setFilePreviewUrl(null);
    setEditingImage(null);
    setFormError(null);
    setTitle('');
    setDescription('');
    setCategory('Poses');
    setTagsRaw('');
    setFolderId('');
    setProjectId('');
  }

  function handleChooseFile(file: File | undefined) {
    if (!file) return;
    setFormError(null);
    if (!ALLOWED_TYPES.includes(file.type)) {
      setFormError(t.imageLibrary.invalidFileType);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setFormError(t.imageLibrary.fileTooLarge);
      return;
    }
    if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
    setSelectedFile(file);
    setFilePreviewUrl(URL.createObjectURL(file));
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, '').slice(0, 120));
    }
  }

  function openEditModal(img: ReferenceImage) {
    resetModal();
    setEditingImage(img);
    setTitle(img.title);
    setDescription(img.description);
    setCategory(img.category);
    setTagsRaw(img.tags.join(', '));
    setFolderId(img.folderId || '');
    setProjectId(img.projectId || '');
    onOpenUploadModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!editingImage && !selectedFile) {
      setFormError(t.imageLibrary.fileRequired);
      return;
    }
    if (!title.trim()) return;

    setSubmitting(true);
    try {
      const parsedTags = parseTagsInput(tagsRaw);
      if (editingImage) {
        await onUpdateImage(editingImage.id, {
          title: title.trim(),
          description: description.trim(),
          category,
          tags: parsedTags,
          folderId: folderId || null,
          projectId: projectId || null,
        });
      } else if (selectedFile) {
        const dims = await readImageDimensions(selectedFile);
        await onUploadImage(selectedFile, {
          title: title.trim(),
          description: description.trim(),
          category,
          tags: parsedTags,
          folderId: folderId || null,
          projectId: projectId || null,
          width: dims.width,
          height: dims.height,
        });
      }
      onOpenUploadModal(false);
      resetModal();
    } catch {
      setFormError(t.imageLibrary.fileRequired);
    } finally {
      setSubmitting(false);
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
          <h2 className="text-xl font-bold text-[#F4F3EF]">{t.imageLibrary.title}</h2>
          <p className="text-xs text-[#A1A0AC]">
            {isCloudMode ? t.imageLibrary.subtitleCloud : t.imageLibrary.subtitleLocal}
          </p>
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
              resetModal();
              onOpenUploadModal(true);
            }}
            className="h-10 px-4 inline-flex items-center gap-2 rounded-lg bg-[#E03E52] hover:bg-[#EB5265] text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>{t.imageLibrary.uploadImage}</span>
          </button>
        </div>
      </div>

      {/* Inline create folder form */}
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

      {/* Search + Folder Bar */}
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
          {imageFolders.map((folder) => (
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
                className="h-8 px-1.5 text-[#787784] hover:text-[#E03E52] transition-colors"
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
            placeholder={t.imageLibrary.searchPlaceholder}
            className="w-full h-9 ps-9 pe-3 rounded-lg border border-white/[0.08] bg-[#141419] text-xs text-[#F4F3EF] placeholder:text-[#787784] focus:border-[#E03E52]/60 focus:outline-none"
          />
        </div>
      </div>

      {/* Category Filter Row */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`h-8 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            categoryFilter === 'all'
              ? 'bg-[#E03E52]/16 text-[#F4F3EF]'
              : 'text-[#787784] hover:text-[#F4F3EF]'
          }`}
        >
          {t.common.all}
        </button>
        {IMAGE_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`h-8 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              categoryFilter === cat
                ? 'bg-[#E03E52]/16 text-[#F4F3EF]'
                : 'text-[#787784] hover:text-[#F4F3EF]'
            }`}
          >
            {CATEGORY_LABELS[cat][lang]}
          </button>
        ))}
      </div>

      {/* Gallery */}
      {filteredImages.length === 0 ? (
        <div className="py-16 px-6 rounded-xl border border-dashed border-white/[0.12] bg-[#0F0F13] text-center space-y-3">
          <Images className="w-9 h-9 text-[#787784] mx-auto" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-[#F4F3EF]">{t.imageLibrary.emptyTitle}</h3>
          <p className="text-xs text-[#787784] max-w-sm mx-auto">{t.imageLibrary.emptyBody}</p>
          <button
            type="button"
            onClick={() => {
              resetModal();
              onOpenUploadModal(true);
            }}
            className="mt-2 h-9 px-4 inline-flex items-center gap-2 rounded-lg bg-[#F4F3EF] hover:bg-white text-[#0A0A0C] text-xs font-semibold"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.imageLibrary.uploadImage}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredImages.map((img) => {
            const folderName = imageFolders.find((f) => f.id === img.folderId)?.name;
            return (
              <article
                key={img.id}
                className="group rounded-xl border border-white/[0.08] bg-[#141419] hover:border-white/[0.18] overflow-hidden flex flex-col transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setPreviewImage(img)}
                  className="aspect-[4/3] bg-[#191920] overflow-hidden w-full relative"
                >
                  {img.imageUrl ? (
                    <img
                      src={img.imageUrl}
                      alt={img.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Images className="w-6 h-6 text-[#787784]" aria-hidden="true" />
                    </div>
                  )}
                </button>
                <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
                  <div className="space-y-1">
                    <p className="text-[11px] text-[#787784] truncate">
                      <span>{CATEGORY_LABELS[img.category][lang]}</span>
                      {folderName && (
                        <>
                          <span aria-hidden="true" className="mx-1.5">·</span>
                          <span>{folderName}</span>
                        </>
                      )}
                    </p>
                    <h3 className="text-sm font-medium text-[#F4F3EF] truncate">{img.title}</h3>
                    {img.tags.length > 0 && (
                      <p className="text-[11px] text-[#787784] truncate">
                        {img.tags.join(' · ')}
                      </p>
                    )}
                  </div>

                  <div className="pt-2.5 border-t border-white/[0.06] flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono tabular-nums text-[#787784]">
                      {img.width && img.height ? `${img.width}×${img.height}` : formatBytes(img.fileSizeBytes)}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(img)}
                        aria-label={t.common.edit}
                        className="w-7 h-7 inline-flex items-center justify-center rounded-md text-[#A1A0AC] hover:text-[#F4F3EF] hover:bg-white/[0.06]"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      {img.imageUrl && (
                        <button
                          type="button"
                          onClick={() => triggerFileDownload(img.imageUrl, img.title)}
                          aria-label={t.common.download}
                          className="w-7 h-7 inline-flex items-center justify-center rounded-md text-[#A1A0AC] hover:text-[#F4F3EF] hover:bg-white/[0.06]"
                        >
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onRequestDeleteImage(img)}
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

      {/* Upload / Edit Modal */}
      {uploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6 overflow-y-auto">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-[2px]"
            onClick={() => {
              onOpenUploadModal(false);
              resetModal();
            }}
            aria-hidden="true"
          />
          <form
            onSubmit={handleSubmit}
            className="relative z-10 w-full max-w-lg rounded-xl border border-white/[0.12] bg-[#141419] p-6 space-y-4 shadow-2xl my-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#F4F3EF]">
                {editingImage ? t.imageLibrary.editImage : t.imageLibrary.uploadImage}
              </h3>
              <button
                type="button"
                onClick={() => {
                  onOpenUploadModal(false);
                  resetModal();
                }}
                aria-label={t.common.close}
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#787784] hover:text-[#F4F3EF] hover:bg-white/[0.05]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {!editingImage && (
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleChooseFile(e.dataTransfer.files?.[0]);
                }}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                }}
                className="rounded-xl border border-dashed border-white/[0.18] hover:border-[#E03E52]/60 bg-[#0F0F13] p-5 text-center transition-colors"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={(e) => handleChooseFile(e.target.files?.[0])}
                  className="hidden"
                />
                {filePreviewUrl ? (
                  <img
                    src={filePreviewUrl}
                    alt="Selected reference preview"
                    className="max-h-44 mx-auto rounded-lg object-contain"
                  />
                ) : (
                  <div className="space-y-2 py-2">
                    <Upload className="w-6 h-6 text-[#A1A0AC] mx-auto" aria-hidden="true" />
                    <p className="text-xs text-[#A1A0AC]">{t.imageLibrary.dropHint}</p>
                  </div>
                )}
              </div>
            )}

            {formError && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-[#E03E52]/10 border border-[#E03E52]/30 text-xs text-[#F4F3EF]">
                <AlertCircle className="w-4 h-4 text-[#E03E52] shrink-0" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#A1A0AC]">{t.imageLibrary.titleLabel}</label>
                <input
                  required
                  maxLength={160}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t.imageLibrary.titlePlaceholder}
                  className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#0F0F13] px-3 text-sm text-[#F4F3EF] placeholder:text-[#787784] focus:outline-none focus:border-[#E03E52]/60"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#A1A0AC]">{t.common.category}</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ImageCategory)}
                    className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#0F0F13] px-3 text-xs text-[#F4F3EF] focus:outline-none focus:border-[#E03E52]/60"
                  >
                    {IMAGE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {CATEGORY_LABELS[cat][lang]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#A1A0AC]">{t.common.allFolders}</label>
                  <select
                    value={folderId}
                    onChange={(e) => setFolderId(e.target.value)}
                    className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#0F0F13] px-3 text-xs text-[#F4F3EF] focus:outline-none focus:border-[#E03E52]/60"
                  >
                    <option value="">{t.common.uncategorized}</option>
                    {imageFolders.map((f) => (
                      <option key={f.id} value={f.id}>{f.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-[#A1A0AC]">{t.common.project}</label>
                <select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#0F0F13] px-3 text-xs text-[#F4F3EF] focus:outline-none focus:border-[#E03E52]/60"
                >
                  <option value="">{t.common.noProject}</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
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
                <label className="text-xs font-medium text-[#A1A0AC]">{t.common.description}</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-lg border border-white/[0.1] bg-[#0F0F13] px-3 py-2 text-xs text-[#F4F3EF] placeholder:text-[#787784] focus:outline-none focus:border-[#E03E52]/60 resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  onOpenUploadModal(false);
                  resetModal();
                }}
                className="h-9 px-4 rounded-lg border border-white/[0.1] text-xs font-medium text-[#A1A0AC] hover:text-[#F4F3EF]"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting || !title.trim()}
                className="h-9 px-5 rounded-lg bg-[#E03E52] hover:bg-[#EB5265] text-xs font-semibold text-white disabled:opacity-50"
              >
                {submitting ? t.common.saving : t.common.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lightbox Preview Modal */}
      {previewImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/85 backdrop-blur-sm"
            onClick={() => setPreviewImage(null)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-4xl rounded-xl border border-white/[0.12] bg-[#141419] overflow-hidden shadow-2xl grid md:grid-cols-12 max-h-[90vh]">
            <div className="md:col-span-8 bg-[#0A0A0C] flex items-center justify-center p-4 max-h-[65vh] md:max-h-[85vh]">
              {previewImage.imageUrl && (
                <img
                  src={previewImage.imageUrl}
                  alt={previewImage.title}
                  referrerPolicy="no-referrer"
                  className="max-w-full max-h-full object-contain rounded"
                />
              )}
            </div>
            <div className="md:col-span-4 p-5 flex flex-col justify-between gap-4 border-t md:border-t-0 md:border-s border-white/[0.08] overflow-y-auto">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-semibold text-[#F4F3EF] leading-snug">
                    {previewImage.title}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setPreviewImage(null)}
                    aria-label={t.common.close}
                    className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#787784] hover:text-[#F4F3EF] hover:bg-white/[0.06] shrink-0"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                {previewImage.description && (
                  <p className="text-xs leading-relaxed text-[#A1A0AC]">
                    {previewImage.description}
                  </p>
                )}

                <dl className="space-y-2 text-xs border-t border-white/[0.06] pt-3">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#787784]">{t.common.category}</dt>
                    <dd className="text-[#F4F3EF]">{CATEGORY_LABELS[previewImage.category][lang]}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#787784]">{t.imageLibrary.dimensions}</dt>
                    <dd className="font-mono tabular-nums text-[#F4F3EF]">
                      {previewImage.width && previewImage.height
                        ? `${previewImage.width} × ${previewImage.height}`
                        : '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#787784]">{t.imageLibrary.size}</dt>
                    <dd className="font-mono tabular-nums text-[#F4F3EF]">
                      {formatBytes(previewImage.fileSizeBytes)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#787784]">{t.projects.updatedAt}</dt>
                    <dd className="tabular-nums text-[#F4F3EF]">
                      {formatRelativeDate(previewImage.createdAt, lang)}
                    </dd>
                  </div>
                </dl>

                {previewImage.tags.length > 0 && (
                  <p className="text-xs text-[#A1A0AC] pt-2 border-t border-white/[0.06]">
                    {previewImage.tags.join(' · ')}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-white/[0.06]">
                {previewImage.imageUrl && (
                  <button
                    type="button"
                    onClick={() => triggerFileDownload(previewImage.imageUrl, previewImage.title)}
                    className="flex-1 h-9 px-3 inline-flex items-center justify-center gap-2 rounded-lg bg-[#F4F3EF] hover:bg-white text-[#0A0A0C] text-xs font-semibold"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.common.download}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const img = previewImage;
                    setPreviewImage(null);
                    onRequestDeleteImage(img);
                  }}
                  aria-label={t.common.delete}
                  className="h-9 px-3 inline-flex items-center justify-center rounded-lg border border-[#E03E52]/30 text-[#E03E52] hover:bg-[#E03E52]/10"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
