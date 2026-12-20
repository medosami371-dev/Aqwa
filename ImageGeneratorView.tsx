import { useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  Download,
  ImagePlus,
  Loader2,
  Wand2,
} from 'lucide-react';
import type { GenerationStyle, Language } from '../types';
import { triggerFileDownload } from '../lib/urlUtils';

interface ImageGeneratorViewProps {
  lang: Language;
  onSaveToLibrary: (dataUrl: string, title: string, description: string, sourceType: 'generated') => Promise<void>;
}

const STYLES: { id: GenerationStyle; labelAr: string; labelEn: string }[] = [
  { id: '3d_anatomy', labelAr: 'مرجع تشريح 3D', labelEn: '3D Anatomy Reference' },
  { id: 'manga_bw', labelAr: 'مانجا أبيض وأسود', labelEn: 'Manga Black and White' },
  { id: 'realistic_ref', labelAr: 'مرجع واقعي', labelEn: 'Realistic Reference' },
  { id: 'clean_line_art', labelAr: 'خط نظيف (Line Art)', labelEn: 'Clean Line Art' },
  { id: 'anatomical_study', labelAr: 'دراسة تشريحية', labelEn: 'Anatomical Study' },
  { id: 'cinematic_comp', labelAr: 'تكوين سينمائي', labelEn: 'Cinematic Composition' },
];

const ASPECT_RATIOS = ['1:1', '3:4', '4:3', '9:16', '16:9', '2:3', '3:2'] as const;

export function ImageGeneratorView({ lang, onSaveToLibrary }: ImageGeneratorViewProps) {
  const isAr = lang === 'ar';
  const [description, setDescription] = useState('');
  const [style, setStyle] = useState<GenerationStyle>('3d_anatomy');
  const [aspectRatio, setAspectRatio] = useState<string>('3:4');
  const [detailLevel, setDetailLevel] = useState<'standard' | 'high' | 'ultra'>('high');
  const [count, setCount] = useState<1 | 2>(1);
  const [instructions, setInstructions] = useState('');

  const [enhancing, setEnhancing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<string[]>([]);
  const [savedIndexes, setSavedIndexes] = useState<Record<number, boolean>>({});

  async function handleEnhance() {
    if (description.trim().length < 3) return;
    setEnhancing(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/enhance-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: description.trim(), style }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data?.code === 'GEMINI_NOT_CONFIGURED' || res.status === 503) {
          setError(
            isAr
              ? 'مفتاح الذكاء الاصطناعي (GEMINI_API_KEY) غير مُعرّف على الخادم. يرجى إضافته في ملف البيئة (.env).'
              : 'GEMINI_API_KEY is not configured on the server. Please add it to your environment variables.'
          );
        } else {
          setError(data?.error || (isAr ? 'تعذّر تحسين الوصف.' : 'Prompt enhancement failed.'));
        }
        return;
      }
      if (data.prompt) setDescription(data.prompt);
    } catch {
      setError(
        isAr
          ? 'مفتاح الذكاء الاصطناعي غير مُعرّف أو تعذّر الاتصال بالخادم. يرجى ضبط GEMINI_API_KEY في ملف البيئة (.env).'
          : 'AI key is not configured or server is unreachable. Please set GEMINI_API_KEY in .env.'
      );
    } finally {
      setEnhancing(false);
    }
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (description.trim().length < 3) return;
    setGenerating(true);
    setError(null);
    setSavedIndexes({});
    try {
      const res = await fetch('/api/ai/image-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: description.trim(),
          style,
          aspectRatio,
          detailLevel,
          count,
          instructions,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data?.code === 'GEMINI_NOT_CONFIGURED' || res.status === 503) {
          setError(
            isAr
              ? 'مفتاح الذكاء الاصطناعي (GEMINI_API_KEY) غير مُعرّف على الخادم. يرجى ضبط GEMINI_API_KEY في ملف البيئة (.env) لتفعيل التوليد.'
              : 'GEMINI_API_KEY is not configured on the server. Please set GEMINI_API_KEY in .env to enable generation.'
          );
        } else {
          setError(data?.error || (isAr ? 'تعذّر توليد الصور.' : 'Image generation failed.'));
        }
        return;
      }
      setResults(Array.isArray(data.images) ? data.images : []);
    } catch {
      setError(
        isAr
          ? 'مفتاح الذكاء الاصطناعي غير مُعرّف أو تعذّر الاتصال بالخادم. يرجى ضبط GEMINI_API_KEY في ملف البيئة (.env).'
          : 'AI key is not configured or server is unreachable. Please set GEMINI_API_KEY in .env.'
      );
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="space-y-6 pb-12 max-w-6xl">
      <div className="space-y-1">
        <h2 className="text-xl font-bold text-[#F4F3EF]">
          {isAr ? 'مولّد المراجع بالذكاء الاصطناعي' : 'AI Reference Generator'}
        </h2>
        <p className="text-xs text-[#A1A0AC]">
          {isAr
            ? 'صف ما تريد رسمه بدقة وحوّله إلى مرجع احترافي بستة أنماط فنية مختلفة.'
            : 'Describe exactly what you want to draw and generate focused references across six professional styles.'}
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleGenerate} className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#141419] p-5 space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-[#A1A0AC]">
                {isAr ? 'وصف المرجع (Prompt)' : 'Reference Prompt'}
              </label>
              <button
                type="button"
                disabled={enhancing || description.trim().length < 3}
                onClick={handleEnhance}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#E03E52] hover:text-[#EB5265] disabled:opacity-50"
              >
                {enhancing ? <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" /> : <Wand2 className="w-3 h-3" aria-hidden="true" />}
                <span>{isAr ? 'تحسين الوصف للإنجليزية' : 'Enhance Prompt'}</span>
              </button>
            </div>
            <textarea
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                isAr
                  ? 'مثال: وضعية قتالية ديناميكية لمقاتل يحمل سيفاً بزاوية كاميرا منخفضة مع تقصير منظوري قوي للذراع الأمامية...'
                  : 'e.g. Dynamic low-angle katana strike pose with strong foreshortening on the forward arm...'
              }
              className="w-full rounded-lg border border-white/[0.1] bg-[#0F0F13] px-3 py-2.5 text-sm text-[#F4F3EF] placeholder:text-[#787784] focus:border-[#E03E52]/60 focus:outline-none resize-y"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-[#A1A0AC]">
              {isAr ? 'النمط الفني' : 'Visual Style'}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {STYLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStyle(s.id)}
                  className={`px-3 py-2 rounded-lg border text-xs font-medium text-start transition-colors ${
                    style === s.id
                      ? 'border-[#E03E52] bg-[#E03E52]/10 text-[#F4F3EF]'
                      : 'border-white/[0.08] bg-[#0F0F13] text-[#A1A0AC] hover:text-[#F4F3EF]'
                  }`}
                >
                  {isAr ? s.labelAr : s.labelEn}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="space-y-1">
              <label className="text-[11px] text-[#A1A0AC]">{isAr ? 'الأبعاد' : 'Ratio'}</label>
              <select
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value)}
                className="w-full h-9 rounded-lg border border-white/[0.1] bg-[#0F0F13] px-2 text-xs font-mono text-[#F4F3EF]"
              >
                {ASPECT_RATIOS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-[#A1A0AC]">{isAr ? 'التفاصيل' : 'Detail'}</label>
              <select
                value={detailLevel}
                onChange={(e) => setDetailLevel(e.target.value as 'standard' | 'high' | 'ultra')}
                className="w-full h-9 rounded-lg border border-white/[0.1] bg-[#0F0F13] px-2 text-xs text-[#F4F3EF]"
              >
                <option value="standard">{isAr ? 'قياسي' : 'Standard'}</option>
                <option value="high">{isAr ? 'عالي' : 'High'}</option>
                <option value="ultra">{isAr ? 'فائق' : 'Ultra'}</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-[#A1A0AC]">{isAr ? 'العدد' : 'Count'}</label>
              <select
                value={count}
                onChange={(e) => setCount(Number(e.target.value) === 2 ? 2 : 1)}
                className="w-full h-9 rounded-lg border border-white/[0.1] bg-[#0F0F13] px-2 text-xs font-mono text-[#F4F3EF]"
              >
                <option value={1}>1</option>
                <option value={2}>2</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[#A1A0AC]">
              {isAr ? 'تعليمات إضافية (اختياري)' : 'Additional instructions'}
            </label>
            <input
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder={isAr ? 'مثال: إضاءة جانبية قوية، خلفية محايدة...' : 'e.g. Rim lighting, clean neutral backdrop...'}
              className="w-full h-9 rounded-lg border border-white/[0.1] bg-[#0F0F13] px-3 text-xs text-[#F4F3EF] placeholder:text-[#787784]"
            />
          </div>

          <button
            type="submit"
            disabled={generating || description.trim().length < 3}
            className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-[#E03E52] hover:bg-[#EB5265] text-white text-sm font-semibold transition-colors disabled:opacity-50"
          >
            {generating ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <ImagePlus className="w-4 h-4" aria-hidden="true" />}
            <span>{generating ? (isAr ? 'جاري التوليد...' : 'Generating...') : (isAr ? 'توليد المرجع' : 'Generate Reference')}</span>
          </button>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg border border-[#E03E52]/30 bg-[#E03E52]/10 text-xs text-[#F4F3EF]">
              <AlertCircle className="w-4 h-4 text-[#E03E52] shrink-0 mt-0.5" aria-hidden="true" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}
        </form>

        <section className="lg:col-span-7">
          {results.length === 0 ? (
            <div className="min-h-[420px] rounded-xl border border-dashed border-white/[0.1] bg-[#0F0F13] flex flex-col items-center justify-center text-center gap-2 p-8">
              <ImagePlus className="w-8 h-8 text-[#787784]" aria-hidden="true" />
              <p className="text-sm font-medium text-[#F4F3EF]">
                {isAr ? 'مساحة عرض المراجع المولّدة' : 'Generated References Canvas'}
              </p>
              <p className="text-xs text-[#787784] max-w-sm">
                {isAr
                  ? 'لا تعرض INKORA أي صور مولّدة وهمية. عند نجاح التوليد الفعلي ستتمكن من تنزيل الصور وحفظها في مكتبة الصور.'
                  : 'INKORA never displays fake generated images. Real results can be downloaded or saved directly to your Image Library.'}
              </p>
            </div>
          ) : (
            <div className={`grid gap-4 ${results.length > 1 ? 'sm:grid-cols-2' : 'grid-cols-1'}`}>
              {results.map((imgUrl, idx) => (
                <article key={idx} className="rounded-xl border border-white/[0.08] bg-[#141419] overflow-hidden">
                  <div className="bg-[#0A0A0C] flex items-center justify-center p-2">
                    <img src={imgUrl} alt={`Generated reference ${idx + 1}`} className="w-full max-h-[520px] object-contain rounded" />
                  </div>
                  <div className="p-3.5 flex items-center justify-between gap-2 border-t border-white/[0.06]">
                    <button
                      type="button"
                      disabled={savedIndexes[idx]}
                      onClick={async () => {
                        await onSaveToLibrary(imgUrl, description.trim().slice(0, 80) || 'Generated Reference', style, 'generated');
                        setSavedIndexes((prev) => ({ ...prev, [idx]: true }));
                      }}
                      className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg bg-[#F4F3EF] hover:bg-white text-[#0A0A0C] text-xs font-semibold disabled:opacity-60"
                    >
                      <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{savedIndexes[idx] ? (isAr ? 'تم الحفظ' : 'Saved') : (isAr ? 'حفظ في المكتبة' : 'Save to Library')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerFileDownload(imgUrl, `inkora-ref-${idx + 1}.png`)}
                      className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] hover:border-white/[0.24] text-xs text-[#F4F3EF]"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isAr ? 'تنزيل' : 'Download'}</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
