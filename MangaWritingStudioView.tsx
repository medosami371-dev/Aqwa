import { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookmarkCheck,
  Check,
  Download,
  Loader2,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import type {
  Language,
  MangaProject,
  MangaScriptResult,
  StoryBibleEntry,
  StoryCritiqueResult,
  WriterMessage,
} from '../types';
import { formatRelativeDate, triggerFileDownload } from '../lib/urlUtils';
import { StoryBiblePanel } from './StoryBiblePanel';

type StudioSection = 'manga-writer' | 'story-critic' | 'fight-creator' | 'script-writer';
type WriterSubMode = 'plot' | 'character' | 'world';

interface MangaWritingStudioViewProps {
  lang: Language;
  section: StudioSection;
  projects: MangaProject[];
  storyBible: StoryBibleEntry[];
  messages: WriterMessage[];
  savedScripts: MangaScriptResult[];
  onAddBibleEntry: (entry: Omit<StoryBibleEntry, 'id' | 'updatedAt'>) => void;
  onUpdateBibleEntry: (id: string, patch: Pick<StoryBibleEntry, 'category' | 'title' | 'content'>) => void;
  onDeleteBibleEntry: (id: string) => void;
  onAppendMessage: (msg: WriterMessage) => void;
  onSaveScript: (script: MangaScriptResult) => void;
  onDeleteScript: (id: string) => void;
}

export function MangaWritingStudioView({
  lang,
  section,
  projects,
  storyBible,
  messages,
  savedScripts,
  onAddBibleEntry,
  onUpdateBibleEntry,
  onDeleteBibleEntry,
  onAppendMessage,
  onSaveScript,
  onDeleteScript,
}: MangaWritingStudioViewProps) {
  const isAr = lang === 'ar';
  const [selectedProjectId, setSelectedProjectId] = useState<string>(projects[0]?.id || '');
  const [subMode, setSubMode] = useState<WriterSubMode>('plot');
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [critique, setCritique] = useState<StoryCritiqueResult | null>(null);
  const [decisions, setDecisions] = useState<Record<number, 'accepted' | 'rejected'>>({});
  const [activeScript, setActiveScript] = useState<MangaScriptResult | null>(null);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) || null,
    [projects, selectedProjectId]
  );

  const projectBible = useMemo(
    () => (selectedProjectId ? storyBible.filter((e) => e.projectId === selectedProjectId) : []),
    [storyBible, selectedProjectId]
  );

  const effectiveMode = section === 'manga-writer' ? subMode : section;

  const projectMessages = useMemo(
    () =>
      messages.filter(
        (m) => m.projectId === (selectedProjectId || 'unassigned') && m.mode === effectiveMode
      ),
    [messages, selectedProjectId, effectiveMode]
  );

  const projectScripts = useMemo(
    () =>
      savedScripts.filter((s) =>
        selectedProjectId ? s.projectId === selectedProjectId : true
      ),
    [savedScripts, selectedProjectId]
  );

  const sectionMeta = {
    'manga-writer': {
      title: isAr ? 'كاتب المانجا الذكي' : 'AI Manga Writer',
      desc: isAr
        ? 'تطوير الحبكة، بناء الشخصيات، وبناء العالم بالاعتماد على ذاكرة Story Bible المعزولة للمشروع.'
        : 'Develop plots, character arcs, and worlds grounded in your project’s isolated Story Bible.',
      placeholder: isAr ? 'اكتب فكرة القصة أو الشخصية أو العالم...' : 'Describe your plot idea, character, or world rule...',
    },
    'story-critic': {
      title: isAr ? 'ناقد القصة المحترف' : 'Story Critic',
      desc: isAr
        ? 'كشف ثغرات الحبكة والتناقضات وضعف الدوافع — دون تعديل قصتك تلقائياً؛ القرار لك بقبول أو رفض كل اقتراح.'
        : 'Identify plot holes, inconsistencies, and weak pacing with explicit Accept / Reject suggestions.',
      placeholder: isAr ? 'الصق ملخص الفصل أو الحبكة لتحليلها نقدياً...' : 'Paste your plot outline or chapter draft for objective critique...',
    },
    'fight-creator': {
      title: isAr ? 'مصمم القتالات' : 'Fight Choreography',
      desc: isAr
        ? 'تصميم مواجهات تكتيكية متوازنة، استثمار البيئة، ونقاط تحول مشوقة مرتبطة بقواعد القوى في Story Bible.'
        : 'Build tactical battles, balanced abilities, tension escalation, and decisive turning points.',
      placeholder: isAr ? 'صف المقاتلين، قدراتهم، والمكان لابتكار قتال تكتيكي...' : 'Describe the fighters, abilities, and arena...',
    },
    'script-writer': {
      title: isAr ? 'كاتب سيناريو المانجا' : 'Manga Script Writer',
      desc: isAr
        ? 'تحويل المشهد إلى سيناريو احترافي منظم بالصفحات والكادرات وزوايا الكاميرا والتعابير والحوار والمؤثرات الصوتية.'
        : 'Convert ideas into structured manga scripts organized by pages, panels, angles, dialogue, and SFX.',
      placeholder: isAr ? 'صف المشهد وعدد الصفحات المطلوبة...' : 'Describe the scene and target page count...',
    },
  }[section];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (prompt.trim().length < 3) return;
    setLoading(true);
    setError(null);

    const projectKey = selectedProjectId || 'unassigned';
    const userPrompt = prompt.trim();

    if (section === 'manga-writer' || section === 'fight-creator') {
      onAppendMessage({
        id: crypto.randomUUID(),
        projectId: projectKey,
        mode: effectiveMode,
        role: 'user',
        text: userPrompt,
        createdAt: new Date().toISOString(),
      });
    }

    try {
      const res = await fetch('/api/ai/writing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: effectiveMode,
          prompt: userPrompt,
          lang,
          projectName: activeProject?.name || '',
          projectGenre: activeProject?.genre || '',
          storyBible: projectBible.map((entry) => ({
            category: entry.category,
            title: entry.title,
            content: entry.content,
          })),
          history: projectMessages.slice(-8).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || (isAr ? 'تعذّر تنفيذ طلب الكتابة.' : 'Writing request failed.'));
        return;
      }

      if (section === 'story-critic' && data.critique) {
        setCritique(data.critique as StoryCritiqueResult);
        setDecisions({});
      } else if (section === 'script-writer' && data.script) {
        const result: MangaScriptResult = {
          ...(data.script as MangaScriptResult),
          id: crypto.randomUUID(),
          projectId: selectedProjectId || undefined,
          createdAt: new Date().toISOString(),
        };
        setActiveScript(result);
      } else if (data.text) {
        onAppendMessage({
          id: crypto.randomUUID(),
          projectId: projectKey,
          mode: effectiveMode,
          role: 'assistant',
          text: String(data.text),
          createdAt: new Date().toISOString(),
        });
      }
      setPrompt('');
    } catch {
      setError(isAr ? 'تعذّر الاتصال بالخادم.' : 'Could not reach the server.');
    } finally {
      setLoading(false);
    }
  }

  function exportScriptMarkdown(script: MangaScriptResult) {
    const lines: string[] = [`# ${script.chapterTitle}\n`];
    for (const page of script.pages || []) {
      lines.push(`\n## ${isAr ? 'صفحة' : 'Page'} ${page.pageNumber}\n`);
      for (const panel of page.panels || []) {
        lines.push(`### ${isAr ? 'كادر' : 'Panel'} ${panel.panelNumber}`);
        lines.push(`- **Camera:** ${panel.cameraAngle}`);
        lines.push(`- **Positions:** ${panel.characterPositions}`);
        lines.push(`- **Expressions:** ${panel.expressions}`);
        lines.push(`- **Action:** ${panel.action}`);
        lines.push(`- **Dialogue:** ${panel.dialogue}`);
        lines.push(`- **SFX:** ${panel.sfx}\n`);
      }
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    triggerFileDownload(url, `${script.chapterTitle || 'manga-script'}.md`);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="space-y-6 pb-12 max-w-[1400px]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-[#F4F3EF]">{sectionMeta.title}</h2>
          <p className="text-xs text-[#A1A0AC]">{sectionMeta.desc}</p>
        </div>

        {/* Project Isolation Selector */}
        <div className="flex items-center gap-2 shrink-0">
          <label className="text-xs text-[#787784] whitespace-nowrap">
            {isAr ? 'المشروع النشط:' : 'Active Project:'}
          </label>
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="h-9 min-w-[180px] rounded-lg border border-white/[0.12] bg-[#141419] px-3 text-xs text-[#F4F3EF]"
          >
            <option value="">{isAr ? 'بدون ربط بمشروع' : 'No project selected'}</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Sub-mode tabs for Manga Writer */}
      {section === 'manga-writer' && (
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#141419] border border-white/[0.08]">
          {[
            { id: 'plot' as WriterSubMode, ar: 'تطوير الحبكة', en: 'Plot Development' },
            { id: 'character' as WriterSubMode, ar: 'تطوير الشخصيات', en: 'Characters' },
            { id: 'world' as WriterSubMode, ar: 'بناء العالم', en: 'World Building' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubMode(tab.id)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                subMode === tab.id ? 'bg-[#24242D] text-[#F4F3EF]' : 'text-[#A1A0AC] hover:text-[#F4F3EF]'
              }`}
            >
              {isAr ? tab.ar : tab.en}
            </button>
          ))}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Main Writing Workspace */}
        <section className="lg:col-span-8 space-y-4">
          <form onSubmit={handleSubmit} className="rounded-xl border border-white/[0.08] bg-[#141419] p-4 space-y-3">
            <textarea
              rows={section === 'story-critic' ? 6 : 3}
              required
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={sectionMeta.placeholder}
              className="w-full rounded-lg border border-white/[0.1] bg-[#0F0F13] px-3.5 py-2.5 text-sm text-[#F4F3EF] placeholder:text-[#787784] focus:border-[#E03E52]/60 focus:outline-none resize-y"
            />
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] text-[#787784]">
                {activeProject
                  ? isAr
                    ? `مرتبط بذاكرة ${activeProject.name} (${projectBible.length} مدخل)`
                    : `Connected to ${activeProject.name} (${projectBible.length} Bible entries)`
                  : isAr
                    ? 'اختر مشروعاً لحفظ الاستمرارية داخل Story Bible.'
                    : 'Select a project to keep Story Bible continuity.'}
              </span>
              <button
                type="submit"
                disabled={loading || prompt.trim().length < 3}
                className="h-9 px-4 inline-flex items-center gap-2 rounded-lg bg-[#E03E52] hover:bg-[#EB5265] text-white text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <Send className="w-3.5 h-3.5" aria-hidden="true" />}
                <span>{loading ? (isAr ? 'جاري التحرير...' : 'Writing...') : (isAr ? 'إرسال' : 'Generate')}</span>
              </button>
            </div>
          </form>

          {error && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl border border-[#E03E52]/30 bg-[#E03E52]/10 text-xs text-[#F4F3EF]">
              <AlertCircle className="w-4 h-4 text-[#E03E52] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {/* Writer / Fight Conversation Output */}
          {(section === 'manga-writer' || section === 'fight-creator') && (
            <div className="space-y-3">
              {projectMessages.length === 0 ? (
                <div className="p-10 rounded-xl border border-dashed border-white/[0.1] bg-[#0F0F13] text-center text-xs text-[#787784]">
                  {isAr
                    ? 'لا توجد محادثات بعد لهذا المشروع في هذا الوضع.'
                    : 'No conversations yet for this project and mode.'}
                </div>
              ) : (
                projectMessages.map((m) => (
                  <article
                    key={m.id}
                    className={`p-4 rounded-xl border text-sm leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'border-white/[0.08] bg-[#141419] text-[#F4F3EF]'
                        : 'border-[#E03E52]/20 bg-[#0F0F13] text-[#F4F3EF]'
                    }`}
                  >
                    <p className="text-[11px] font-medium text-[#787784] mb-1.5">
                      {m.role === 'user' ? (isAr ? 'المؤلف' : 'Author') : 'INKORA'}
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span className="tabular-nums">{formatRelativeDate(m.createdAt, lang)}</span>
                    </p>
                    <div>{m.text}</div>
                  </article>
                ))
              )}
            </div>
          )}

          {/* Story Critic Structured Non-Destructive Output */}
          {section === 'story-critic' && critique && (
            <div className="rounded-xl border border-white/[0.08] bg-[#141419] p-5 space-y-5">
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[#F4F3EF]">
                  {isAr ? 'الملخص النقدي' : 'Critique Summary'}
                </h3>
                <p className="text-xs leading-relaxed text-[#A1A0AC]">{critique.summary}</p>
              </div>

              {critique.strengths?.length > 0 && (
                <div className="space-y-1.5">
                  <h4 className="text-xs font-semibold text-[#16A34A]">
                    {isAr ? 'نقاط القوة' : 'Strengths'}
                  </h4>
                  <ul className="space-y-1 text-xs text-[#A1A0AC] list-disc list-inside">
                    {critique.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-[#F4F3EF]">
                  {isAr ? 'ملاحظات واقتراحات التحسين' : 'Suggested Improvements'}
                </h4>
                {critique.suggestions?.map((item, idx) => {
                  const decision = decisions[idx];
                  return (
                    <div
                      key={idx}
                      className="p-4 rounded-lg border border-white/[0.08] bg-[#0F0F13] space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-[#A1A0AC] font-medium">{item.category}</span>
                        <span
                          className={
                            item.severity === 'high'
                              ? 'text-[#E03E52]'
                              : item.severity === 'medium'
                                ? 'text-[#D97706]'
                                : 'text-[#787784]'
                          }
                        >
                          {item.severity}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-[#F4F3EF]">{item.issue}</p>
                      <p className="text-xs leading-relaxed text-[#A1A0AC]">{item.suggestion}</p>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setDecisions((d) => ({ ...d, [idx]: 'accepted' }));
                            if (selectedProjectId) {
                              onAddBibleEntry({
                                projectId: selectedProjectId,
                                category: 'chapter_summary',
                                title: `${item.category}: ${item.issue.slice(0, 60)}`,
                                content: item.suggestion,
                              });
                            }
                          }}
                          disabled={decision === 'accepted'}
                          className="h-7 px-3 inline-flex items-center gap-1 rounded-md bg-[#16A34A]/15 text-[#16A34A] text-[11px] font-medium disabled:opacity-60"
                        >
                          <Check className="w-3 h-3" aria-hidden="true" />
                          <span>{decision === 'accepted' ? (isAr ? 'مقبول' : 'Accepted') : (isAr ? 'قبول وحفظ' : 'Accept')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDecisions((d) => ({ ...d, [idx]: 'rejected' }))}
                          disabled={decision === 'rejected'}
                          className="h-7 px-3 inline-flex items-center gap-1 rounded-md border border-white/[0.1] text-[#787784] hover:text-[#F4F3EF] text-[11px] disabled:opacity-60"
                        >
                          <X className="w-3 h-3" aria-hidden="true" />
                          <span>{decision === 'rejected' ? (isAr ? 'مرفوض' : 'Rejected') : (isAr ? 'رفض' : 'Reject')}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Manga Script Writer Structured Output */}
          {section === 'script-writer' && (
            <div className="space-y-4">
              {activeScript && (
                <div className="rounded-xl border border-white/[0.08] bg-[#141419] p-5 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-base font-bold text-[#F4F3EF]">{activeScript.chapterTitle}</h3>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSaveScript(activeScript)}
                        className="h-8 px-3 inline-flex items-center gap-1.5 rounded-md bg-[#F4F3EF] hover:bg-white text-[#0A0A0C] text-xs font-semibold"
                      >
                        <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{isAr ? 'حفظ السيناريو' : 'Save Script'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => exportScriptMarkdown(activeScript)}
                        className="h-8 px-3 inline-flex items-center gap-1.5 rounded-md border border-white/[0.14] text-xs text-[#F4F3EF]"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{isAr ? 'تصدير Markdown' : 'Export MD'}</span>
                      </button>
                    </div>
                  </div>

                  {activeScript.pages?.map((page) => (
                    <div key={page.pageNumber} className="space-y-3 border-t border-white/[0.08] pt-4">
                      <h4 className="text-xs font-mono font-semibold text-[#E03E52]">
                        {isAr ? `صفحة ${page.pageNumber}` : `Page ${page.pageNumber}`}
                      </h4>
                      <div className="space-y-2.5">
                        {page.panels?.map((panel) => (
                          <div key={panel.panelNumber} className="p-3.5 rounded-lg bg-[#0F0F13] border border-white/[0.06] space-y-1.5 text-xs">
                            <p className="font-mono font-semibold text-[#F4F3EF]">
                              {isAr ? `كادر ${panel.panelNumber}` : `Panel ${panel.panelNumber}`}
                              <span aria-hidden="true" className="mx-2 text-[#787784]">·</span>
                              <span className="font-normal text-[#A1A0AC]">{panel.cameraAngle}</span>
                            </p>
                            <p className="text-[#A1A0AC]"><strong className="text-[#F4F3EF]">{isAr ? 'المواقع:' : 'Positions:'}</strong> {panel.characterPositions}</p>
                            <p className="text-[#A1A0AC]"><strong className="text-[#F4F3EF]">{isAr ? 'التعابير:' : 'Expressions:'}</strong> {panel.expressions}</p>
                            <p className="text-[#A1A0AC]"><strong className="text-[#F4F3EF]">{isAr ? 'الحدث:' : 'Action:'}</strong> {panel.action}</p>
                            {panel.dialogue && <p className="text-[#F4F3EF]"><strong>{isAr ? 'الحوار:' : 'Dialogue:'}</strong> {panel.dialogue}</p>}
                            {panel.sfx && <p className="text-[#D97706] font-mono"><strong>SFX:</strong> {panel.sfx}</p>}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {projectScripts.length > 0 && (
                <div className="rounded-xl border border-white/[0.08] bg-[#0F0F13] overflow-hidden">
                  <div className="px-4 py-3 border-b border-white/[0.06]">
                    <h4 className="text-xs font-semibold text-[#F4F3EF]">
                      {isAr ? 'السيناريوهات المحفوظة' : 'Saved Scripts'}
                    </h4>
                  </div>
                  <div className="divide-y divide-white/[0.06]">
                    {projectScripts.map((s) => (
                      <div key={s.id} className="px-4 py-3 flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setActiveScript(s)}
                          className="text-xs font-medium text-[#F4F3EF] hover:text-[#E03E52] text-start truncate flex-1"
                        >
                          {s.chapterTitle}
                        </button>
                        {s.id && (
                          <button type="button" onClick={() => onDeleteScript(s.id!)} className="text-[#787784] hover:text-[#E03E52]">
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Isolated Per-Project Story Bible Side Panel */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20">
          <StoryBiblePanel
            lang={lang}
            projectId={selectedProjectId || null}
            projectName={activeProject?.name || null}
            entries={storyBible}
            onAddEntry={onAddBibleEntry}
            onUpdateEntry={onUpdateBibleEntry}
            onDeleteEntry={onDeleteBibleEntry}
          />
        </aside>
      </div>
    </div>
  );
}
