import { useRef, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  Download,
  Loader2,
  PenTool,
  RefreshCw,
  Upload,
} from 'lucide-react';
import type { Language, SketchOutputMode } from '../types';
import { triggerFileDownload } from '../lib/urlUtils';

interface SketchToReferenceViewProps {
  lang: Language;
  onSaveToLibrary: (dataUrl: string, title: string, description: string, sourceType: 'generated') => Promise<void>;
}

const MODES: { id: SketchOutputMode; titleAr: string; titleEn: string; descAr: string; descEn: string }[] = [
  {
    id: '3d_mannequin',
    titleAr: '3D MANNEQUIN',
    titleEn: '3D MANNEQUIN',
    descAr: 'مانيكان ثلاثي الأبعاد نظيف بكتل وأحجام واضحة',
    descEn: 'Clean 3D human mannequin with clear body volumes',
  },
  {
    id: 'anatomical_construction',
    titleAr: 'ANATOMICAL CONSTRUCTION',
    titleEn: 'ANATOMICAL CONSTRUCTION',
    descAr: 'رسم بنائي تشريحي يوضح الرأس والقفص الصدري والحوض والمفاصل',
    descEn: 'Construction study showing head, ribcage, pelvis, and joints',
  },
  {
    id: 'clean_line_art',
    titleAr: 'CLEAN LINE ART',
    titleEn: 'CLEAN LINE ART',
    descAr: 'تحبير نظيف وواضح مطابق تماماً للوضعية الأصلية',
    descEn: 'Clean, readable ink line art faithful to the original sketch',
  },
];

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function SketchToReferenceView({ lang, onSaveToLibrary }: SketchToReferenceViewProps) {
  const isAr = lang === 'ar';
  const inputRef = useRef<HTMLInputElement>(null);

  const [sketchUrl, setSketchUrl] = useState<string | null>(null);
  const [sketchName, setSketchName] = useState('sketch-reference');
  const [mode, setMode] = useState<SketchOutputMode>('3d_mannequin');
  const [instructions, setInstructions] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [comparePos, setComparePos] = useState(50);
  const [saved, setSaved] = useState(false);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError(isAr ? 'اختر صورة PNG أو JPG أو WEBP للسكيتش.' : 'Please upload a PNG, JPG, or WEBP sketch.');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError(isAr ? 'الحد الأقصى لحجم الصورة 8 ميجابايت.' : 'Max sketch size is 8 MB.');
      return;
    }
    const url = await fileToDataUrl(file);
    setSketchUrl(url);
    setSketchName(file.name.replace(/\.[^.]+$/, ''));
    setResultUrl(null);
    setSaved(false);
  }

  async function handleTransform() {
    if (!sketchUrl) return;
    setLoading(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch('/api/ai/sketch-to-reference', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageDataUrl: sketchUrl, mode, instructions }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || (isAr ? 'تعذّر تحويل السكيتش.' : 'Sketch transformation failed.'));
        return;
      }
      setResultUrl(data.imageDataUrl);
      setComparePos(50);
    } catch {
      setError(isAr ? 'تعذّر الاتصال بالخادم.' : 'Could not reach the server.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6 pb-12 max-w-6xl">
      <div className="space-y-1">
        <h2 className="text-xl font-bold text-[#F4F3EF]">SKETCH TO REFERENCE</h2>
        <p className="text-xs text-[#A1A0AC]">
          {isAr
            ? 'حوّل السكيتش الأولي إلى مانيكان ثلاثي الأبعاد أو تشريح بنائي أو خط نظيف مع الحفاظ الصارم على الوضعية وزاوية الكاميرا والمنظور.'
            : 'Transform rough gesture sketches into 3D mannequins, anatomical construction, or clean line art while strictly preserving pose and perspective.'}
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Controls Column */}
        <section className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#141419] p-5 space-y-4">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFile(e.dataTransfer.files?.[0]);
            }}
            onClick={() => inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
            }}
            className="rounded-xl border border-dashed border-white/[0.16] hover:border-[#E03E52]/60 bg-[#0F0F13] p-4 min-h-[200px] flex items-center justify-center text-center transition-colors"
          >
            <input
              ref={inputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => handleFile(e.target.files?.[0])}
              className="hidden"
            />
            {sketchUrl ? (
              <img src={sketchUrl} alt="Uploaded rough sketch" className="max-h-56 object-contain rounded" />
            ) : (
              <div className="space-y-2 py-4">
                <Upload className="w-6 h-6 text-[#A1A0AC] mx-auto" aria-hidden="true" />
                <p className="text-xs text-[#A1A0AC]">
                  {isAr ? 'ارفع السكيتش الأولي هنا' : 'Upload rough sketch, stick figure, or pose draft'}
                </p>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-[#A1A0AC]">
              {isAr ? 'نمط الإخراج' : 'Output Mode'}
            </label>
            <div className="space-y-2">
              {MODES.map((m) => {
                const active = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`w-full p-3 rounded-lg border text-start transition-colors ${
                      active
                        ? 'border-[#E03E52] bg-[#E03E52]/10'
                        : 'border-white/[0.08] bg-[#0F0F13] hover:border-white/[0.2]'
                    }`}
                  >
                    <p className="text-xs font-mono font-semibold text-[#F4F3EF]">{m.titleEn}</p>
                    <p className="text-[11px] text-[#A1A0AC] mt-0.5">{isAr ? m.descAr : m.descEn}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#A1A0AC]">
              {isAr ? 'تعليمات إضافية (اختياري)' : 'Additional instructions (optional)'}
            </label>
            <textarea
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder={isAr ? 'مثال: وضّح عضلات الكتف والساعد ومنظور اليد الأمامية...' : 'e.g. Clarify shoulder planes and foreshortened hand...'}
              className="w-full rounded-lg border border-white/[0.1] bg-[#0F0F13] px-3 py-2 text-xs text-[#F4F3EF] placeholder:text-[#787784] focus:border-[#E03E52]/60 focus:outline-none resize-none"
            />
          </div>

          <button
            type="button"
            disabled={!sketchUrl || loading}
            onClick={handleTransform}
            className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-[#E03E52] hover:bg-[#EB5265] text-white text-sm font-semibold transition-colors disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <PenTool className="w-4 h-4" aria-hidden="true" />}
            <span>{loading ? (isAr ? 'جاري التحويل...' : 'Transforming...') : (isAr ? 'تحويل السكيتش لمرجع' : 'Generate Reference')}</span>
          </button>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg border border-[#E03E52]/30 bg-[#E03E52]/10 text-xs text-[#F4F3EF]">
              <AlertCircle className="w-4 h-4 text-[#E03E52] shrink-0 mt-0.5" aria-hidden="true" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}
        </section>

        {/* Before / After Comparison Column */}
        <section className="lg:col-span-7 rounded-xl border border-white/[0.08] bg-[#0F0F13] p-5 space-y-4">
          {!resultUrl || !sketchUrl ? (
            <div className="min-h-[420px] flex flex-col items-center justify-center text-center gap-2 border border-dashed border-white/[0.1] rounded-xl p-8">
              <PenTool className="w-8 h-8 text-[#787784]" aria-hidden="true" />
              <p className="text-sm font-medium text-[#F4F3EF]">
                {isAr ? 'منطقة المقارنة قبل / بعد' : 'Before / After Comparison'}
              </p>
              <p className="text-xs text-[#787784] max-w-sm">
                {isAr
                  ? 'لا تعرض INKORA نتائج مصطنعة — سيظهر المرجع المحوّل هنا مباشرة فور نجاح خدمة تحويل الصور.'
                  : 'INKORA never simulates image transforms — the real generated reference will appear here for direct comparison.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden bg-[#141419] border border-white/[0.08] select-none">
                <img
                  src={resultUrl}
                  alt="Transformed reference output"
                  className="absolute inset-0 w-full h-full object-contain"
                />
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{ clipPath: `inset(0 ${100 - comparePos}% 0 0)` }}
                >
                  <img
                    src={sketchUrl}
                    alt="Original sketch before"
                    className="w-full h-full object-contain bg-[#141419]"
                  />
                </div>
                <div
                  className="absolute inset-y-0 w-px bg-[#E03E52]"
                  style={{ left: `${comparePos}%` }}
                  aria-hidden="true"
                />
              </div>

              <div className="flex items-center gap-3">
                <span className="text-[11px] font-mono text-[#787784] whitespace-nowrap">
                  {isAr ? 'الأصل' : 'Before'}
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={comparePos}
                  onChange={(e) => setComparePos(Number(e.target.value))}
                  aria-label="Compare before and after"
                  className="flex-1 accent-[#E03E52]"
                />
                <span className="text-[11px] font-mono text-[#787784] whitespace-nowrap">
                  {isAr ? 'المرجع' : 'After'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={handleTransform}
                  disabled={loading}
                  className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] hover:border-white/[0.24] text-xs text-[#F4F3EF]"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isAr ? 'إعادة التوليد' : 'Regenerate'}</span>
                </button>
                <button
                  type="button"
                  disabled={saved}
                  onClick={async () => {
                    await onSaveToLibrary(resultUrl, `${sketchName} (${mode})`, instructions, 'generated');
                    setSaved(true);
                  }}
                  className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg bg-[#F4F3EF] hover:bg-white text-[#0A0A0C] text-xs font-semibold disabled:opacity-60"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{saved ? (isAr ? 'تم الحفظ في المكتبة' : 'Saved to Library') : (isAr ? 'حفظ في مكتبة الصور' : 'Save to Library')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerFileDownload(resultUrl, `${sketchName}-${mode}.png`)}
                  className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] hover:border-white/[0.24] text-xs text-[#F4F3EF]"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isAr ? 'تنزيل' : 'Download'}</span>
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
