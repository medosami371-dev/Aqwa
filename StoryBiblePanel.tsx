import { useState } from 'react';
import { BookMarked, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { Language, StoryBibleCategory, StoryBibleEntry } from '../types';

export const BIBLE_CATEGORIES: { id: StoryBibleCategory; ar: string; en: string }[] = [
  { id: 'main_character', ar: 'شخصيات رئيسية', en: 'Main Characters' },
  { id: 'supporting_character', ar: 'شخصيات مساندة', en: 'Supporting Characters' },
  { id: 'relationship', ar: 'العلاقات', en: 'Relationships' },
  { id: 'world_history', ar: 'تاريخ العالم', en: 'World History' },
  { id: 'location', ar: 'المواقع', en: 'Locations' },
  { id: 'organization', ar: 'المنظمات والفصائل', en: 'Organizations' },
  { id: 'power_system', ar: 'نظام القوى', en: 'Power Systems' },
  { id: 'timeline', ar: 'الخط الزمني', en: 'Timeline' },
  { id: 'mystery', ar: 'ألغاز غير محلولة', en: 'Unresolved Mysteries' },
  { id: 'chapter_summary', ar: 'ملخصات الفصول', en: 'Chapter Summaries' },
];

interface StoryBiblePanelProps {
  lang: Language;
  projectId: string | null;
  projectName: string | null;
  entries: StoryBibleEntry[];
  onAddEntry: (entry: Omit<StoryBibleEntry, 'id' | 'updatedAt'>) => void;
  onUpdateEntry: (id: string, patch: Pick<StoryBibleEntry, 'category' | 'title' | 'content'>) => void;
  onDeleteEntry: (id: string) => void;
}

export function StoryBiblePanel({
  lang,
  projectId,
  projectName,
  entries,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
}: StoryBiblePanelProps) {
  const isAr = lang === 'ar';
  const [filter, setFilter] = useState<'all' | StoryBibleCategory>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<StoryBibleEntry | null>(null);
  const [category, setCategory] = useState<StoryBibleCategory>('main_character');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  if (!projectId) {
    return (
      <div className="p-5 rounded-xl border border-dashed border-white/[0.12] bg-[#0F0F13] text-center space-y-1.5">
        <BookMarked className="w-5 h-5 text-[#787784] mx-auto" aria-hidden="true" />
        <p className="text-xs font-medium text-[#F4F3EF]">
          {isAr ? 'اختر مشروع مانجا لتفعيل Story Bible' : 'Select a manga project for its Story Bible'}
        </p>
        <p className="text-[11px] text-[#787784]">
          {isAr
            ? 'ذاكرة كل مشروع منفصلة تماماً ولا تُخلط مع أي مشروع آخر.'
            : 'Each project has a completely isolated Story Bible memory.'}
        </p>
      </div>
    );
  }

  const projectEntries = entries.filter((e) => e.projectId === projectId);
  const visible = projectEntries.filter((e) => (filter === 'all' ? true : e.category === filter));

  function openNew() {
    setEditing(null);
    setCategory('main_character');
    setTitle('');
    setContent('');
    setFormOpen(true);
  }

  function openEdit(entry: StoryBibleEntry) {
    setEditing(entry);
    setCategory(entry.category);
    setTitle(entry.title);
    setContent(entry.content);
    setFormOpen(true);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !content.trim() || !projectId) return;
    if (editing) {
      onUpdateEntry(editing.id, { category, title: title.trim(), content: content.trim() });
    } else {
      onAddEntry({ projectId, category, title: title.trim(), content: content.trim() });
    }
    setFormOpen(false);
    setEditing(null);
  }

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#141419] flex flex-col overflow-hidden">
      <div className="px-4 py-3.5 border-b border-white/[0.08] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-xs font-semibold text-[#F4F3EF] flex items-center gap-2 truncate">
            <BookMarked className="w-3.5 h-3.5 text-[#E03E52] shrink-0" aria-hidden="true" />
            <span className="truncate">Story Bible · {projectName}</span>
          </h3>
          <p className="text-[11px] text-[#787784] tabular-nums">
            {projectEntries.length} {isAr ? 'مدخل محفوظ' : 'entries'}
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="h-8 px-2.5 inline-flex items-center gap-1 rounded-md bg-[#F4F3EF] hover:bg-white text-[#0A0A0C] text-[11px] font-semibold shrink-0"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{isAr ? 'إضافة' : 'Add'}</span>
        </button>
      </div>

      {/* Category Filter */}
      <div className="px-3 py-2 border-b border-white/[0.06]">
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as 'all' | StoryBibleCategory)}
          className="w-full h-8 rounded-md border border-white/[0.08] bg-[#0F0F13] px-2 text-xs text-[#F4F3EF]"
        >
          <option value="all">{isAr ? 'كل الأقسام' : 'All Categories'}</option>
          {BIBLE_CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {isAr ? c.ar : c.en}
            </option>
          ))}
        </select>
      </div>

      {formOpen && (
        <form onSubmit={handleSave} className="p-3.5 border-b border-white/[0.08] bg-[#0F0F13] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#F4F3EF]">
              {editing ? (isAr ? 'تعديل مدخل' : 'Edit Entry') : (isAr ? 'مدخل جديد' : 'New Entry')}
            </span>
            <button type="button" onClick={() => setFormOpen(false)} className="text-[#787784] hover:text-[#F4F3EF]">
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as StoryBibleCategory)}
            className="w-full h-8 rounded-md border border-white/[0.1] bg-[#141419] px-2 text-xs text-[#F4F3EF]"
          >
            {BIBLE_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {isAr ? c.ar : c.en}
              </option>
            ))}
          </select>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={isAr ? 'العنوان (مثال: اسم الشخصية أو القدرة)' : 'Title (e.g. Character or rule)'}
            className="w-full h-8 rounded-md border border-white/[0.1] bg-[#141419] px-2.5 text-xs text-[#F4F3EF] placeholder:text-[#787784]"
          />
          <textarea
            required
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={isAr ? 'التفاصيل الثابتة التي يجب على الذكاء الاصطناعي تذكّرها...' : 'Canon facts the AI must remember...'}
            className="w-full rounded-md border border-white/[0.1] bg-[#141419] px-2.5 py-1.5 text-xs text-[#F4F3EF] placeholder:text-[#787784] resize-none"
          />
          <button
            type="submit"
            className="w-full h-8 rounded-md bg-[#E03E52] hover:bg-[#EB5265] text-xs font-semibold text-white"
          >
            {isAr ? 'حفظ في Story Bible' : 'Save to Story Bible'}
          </button>
        </form>
      )}

      <div className="max-h-[460px] overflow-y-auto divide-y divide-white/[0.06]">
        {visible.length === 0 ? (
          <p className="p-5 text-xs text-[#787784] text-center">
            {isAr ? 'لا توجد مدخلات بعد في هذا المشروع.' : 'No entries saved for this project yet.'}
          </p>
        ) : (
          visible.map((entry) => {
            const catLabel = BIBLE_CATEGORIES.find((c) => c.id === entry.category);
            return (
              <div key={entry.id} className="p-3.5 space-y-1.5 hover:bg-white/[0.02]">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] text-[#787784]">{catLabel ? (isAr ? catLabel.ar : catLabel.en) : entry.category}</p>
                    <p className="text-xs font-semibold text-[#F4F3EF] truncate">{entry.title}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button type="button" onClick={() => openEdit(entry)} aria-label="Edit" className="text-[#787784] hover:text-[#F4F3EF]">
                      <Pencil className="w-3 h-3" aria-hidden="true" />
                    </button>
                    <button type="button" onClick={() => onDeleteEntry(entry.id)} aria-label="Delete" className="text-[#787784] hover:text-[#E03E52]">
                      <Trash2 className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <p className="text-[11px] leading-relaxed text-[#A1A0AC] whitespace-pre-wrap">{entry.content}</p>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
