import { useRef, useState } from 'react';
import {
  AlertCircle,
  BookmarkCheck,
  Loader2,
  ScanEye,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import type { ImageAnalysisReport, Language } from '../types';
import { formatRelativeDate } from '../lib/urlUtils';

interface ImageAnalyzerViewProps {
  lang: Language;
  savedAnalyses: ImageAnalysisReport[];
  onSaveAnalysis: (report: ImageAnalysisReport) => void;
  onDeleteAnalysis: (id: string) => void;
  onSendQueryToFinder: (query: string) => void;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function ImageAnalyzerView({
  lang,
  savedAnalyses,
  onSaveAnalysis,
  onDeleteAnalysis,
  onSendQueryToFinder,
}: ImageAnalyzerViewProps) {
  const isAr = lang === 'ar';
  const inputRef = useRef<HTMLInputElement>(null);

  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [imageTitle, setImageTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<ImageAnalysisReport | null>(null);
  const [savedNow, setSavedNow] = useState(false);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
      setError(isAr ? 'يرجى اختيار صورة بصيغة PNG أو JPG أو WEBP.' : 'Please choose a PNG, JPG, or WEBP image.');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError(isAr ? 'الحد الأقصى لحجم الصورة 8 ميجابايت.' : 'Image size must be 8 MB or less.');
      return;
    }
    const dataUrl = await fileToDataUrl(file);
    setImageDataUrl(dataUrl);
    setImageTitle(file.name.replace(/\.[^.]+$/, ''));
    setReport(null);
    setSavedNow(false);
  }

  async function handleAnalyze() {
    if (!imageDataUrl) return;
    setLoading(true);
    setError(null);
    setSavedNow(false);
    try {
      const res = await fetch('/api/ai/image-analyzer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageDataUrl, lang }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || (isAr ? 'تعذّر تحليل الصورة.' : 'Image analysis failed.'));
        return;
      }
      const a = data.analysis || {};
      setReport({
        id: crypto.randomUUID(),
        title: imageTitle || (isAr ? 'تحليل صورة مرجعية' : 'Reference Analysis'),
        createdAt: new Date().toISOString(),
        cameraAngle: String(a.cameraAngle || ''),
        perspective: String(a.perspective || ''),
        characterPosition: String(a.characterPosition || ''),
        bodyOrientation: String(a.bodyOrientation || ''),
        headDirection: String(a.headDirection || ''),
        armPositions: String(a.armPositions || ''),
        legPositions: String(a.legPositions || ''),
        gesture: String(a.gesture || ''),
        composition: String(a.composition || ''),
        foreshortening: String(a.foreshortening || ''),
        visibleBodyParts: String(a.visibleBodyParts || ''),
        hiddenBodyParts: String(a.hiddenBodyParts || ''),
        searchQueries: Array.isArray(a.searchQueries) ? a.searchQueries.map(String) : [],
      });
    } catch {
      setError(isAr ? 'تعذّر الاتصال بالخادم.' : 'Could not reach the server.');
    } finally {
      setLoading(false);
    }
  }

  const fields = report
    ? [
        { label: isAr ? 'زاوية الكاميرا' : 'Camera Angle', value: report.cameraAngle },
        { label: isAr ? 'المنظور' : 'Perspective', value: report.perspective },
        { label: isAr ? 'موضع الشخصية' : 'Character Position', value: report.characterPosition },
        { label: isAr ? 'اتجاه الجسم' : 'Body Orientation', value: report.bodyOrientation },
        { label: isAr ? 'اتجاه الرأس' : 'Head Direction', value: report.headDirection },
        { label: isAr ? 'وضع الذراعين' : 'Arm Positions', value: report.armPositions },
        { label: isAr ? 'وضع الساقين' : 'Leg Positions', value: report.legPositions },
        { label: isAr ? 'الحركة والإيماءة' : 'Gesture', value: report.gesture },
        { label: isAr ? 'التكوين البصري' : 'Composition', value: report.composition },
        { label: isAr ? 'التقصير المنظوري' : 'Foreshortening', value: report.foreshortening },
        { label: isAr ? 'الأجزاء الظاهرة' : 'Visible Body Parts', value: report.visibleBodyParts },
        { label: isAr ? 'الأجزاء المخفية' : 'Hidden Body Parts', value: report.hiddenBodyParts },
      ]
    : [];

  return (
    <div className="space-y-6 pb-12 max-w-6xl">
      <div className="space-y-1">
        <h2 className="text-xl font-bold text-[#F4F3EF]">
          {isAr ? 'محلل الصور المرجعية' : 'AI Image Reference Analyzer'}
        </h2>
        <p className="text-xs text-[#A1A0AC]">
          {isAr
            ? 'ارفع أي صورة مرجعية للحصول على تحليل تشريحي وفني دقيق لزوايا الكاميرا والمنظور والتقصير المنظوري.'
            : 'Upload a reference image for structured breakdown of camera angle, perspective, pose orientation, and foreshortening.'}
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Upload & Preview Column */}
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
            className="rounded-xl border border-dashed border-white/[0.16] hover:border-[#E03E52]/60 bg-[#0F0F13] p-4 min-h-[260px] flex items-center justify-center text-center transition-colors"
          >
            <input
              ref={inputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={(e) => handleFile(e.target.files?.[0])}
              className="hidden"
            />
            {imageDataUrl ? (
              <img
                src={imageDataUrl}
                alt="Uploaded reference for analysis"
                className="max-h-[340px] w-full object-contain rounded-lg"
              />
            ) : (
              <div className="space-y-2 py-8">
                <Upload className="w-7 h-7 text-[#A1A0AC] mx-auto" aria-hidden="true" />
                <p className="text-xs text-[#A1A0AC]">
                  {isAr ? 'اسحب صورة مرجعية هنا أو اضغط للاختيار' : 'Drag a reference image here or click to browse'}
                </p>
                <p className="text-[11px] text-[#787784]">PNG / JPG / WEBP · Max 8MB</p>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={!imageDataUrl || loading}
            onClick={handleAnalyze}
            className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-[#E03E52] hover:bg-[#EB5265] text-white text-sm font-semibold transition-colors disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <ScanEye className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{loading ? (isAr ? 'جاري التحليل...' : 'Analyzing...') : (isAr ? 'تحليل الصورة' : 'Analyze Image')}</span>
          </button>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg border border-[#E03E52]/30 bg-[#E03E52]/10 text-xs text-[#F4F3EF]">
              <AlertCircle className="w-4 h-4 text-[#E03E52] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
        </section>

        {/* Structured Analysis Column */}
        <section className="lg:col-span-7 space-y-4">
          {!report ? (
            <div className="p-10 rounded-xl border border-dashed border-white/[0.1] bg-[#0F0F13] text-center space-y-2">
              <ScanEye className="w-8 h-8 text-[#787784] mx-auto" aria-hidden="true" />
              <p className="text-sm font-medium text-[#F4F3EF]">
                {isAr ? 'بانتظار تحليل الصورة' : 'Awaiting image analysis'}
              </p>
              <p className="text-xs text-[#787784] max-w-sm mx-auto">
                {isAr
                  ? 'ارفع صورة واضغط «تحليل الصورة» لاستخراج التفاصيل التشريحية واستعلامات البحث.'
                  : 'Upload an image and click Analyze Image to extract camera, pose, anatomy, and search queries.'}
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-white/[0.08] bg-[#141419] p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-base font-semibold text-[#F4F3EF]">{report.title}</h3>
                <button
                  type="button"
                  disabled={savedNow}
                  onClick={() => {
                    onSaveAnalysis(report);
                    setSavedNow(true);
                  }}
                  className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg border border-white/[0.14] hover:border-white/[0.28] text-xs font-medium text-[#F4F3EF] disabled:text-[#16A34A]"
                >
                  <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{savedNow ? (isAr ? 'تم الحفظ' : 'Saved') : (isAr ? 'حفظ التحليل' : 'Save Analysis')}</span>
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                {fields.map((f) => (
                  <div key={f.label} className="p-3 rounded-lg bg-[#0F0F13] border border-white/[0.06] space-y-1">
                    <p className="text-[11px] text-[#787784]">{f.label}</p>
                    <p className="text-xs leading-relaxed text-[#F4F3EF]">{f.value || '—'}</p>
                  </div>
                ))}
              </div>

              {report.searchQueries.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-white/[0.08]">
                  <p className="text-xs font-medium text-[#A1A0AC]">
                    {isAr ? 'ابحث عن مراجع مشابهة:' : 'Find visually similar references:'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {report.searchQueries.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => onSendQueryToFinder(q)}
                        className="h-8 px-3 inline-flex items-center gap-1.5 rounded-md border border-white/[0.12] hover:border-[#E03E52]/60 bg-[#0F0F13] text-xs text-[#F4F3EF] font-mono"
                      >
                        <Search className="w-3 h-3 text-[#E03E52]" aria-hidden="true" />
                        <span>{q}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Saved Analyses History */}
          {savedAnalyses.length > 0 && (
            <div className="rounded-xl border border-white/[0.08] bg-[#0F0F13] overflow-hidden">
              <div className="px-4 py-3 border-b border-white/[0.06]">
                <h3 className="text-xs font-semibold text-[#F4F3EF]">
                  {isAr ? 'التحليلات المحفوظة' : 'Saved Analyses'}
                </h3>
              </div>
              <div className="divide-y divide-white/[0.06]">
                {savedAnalyses.map((item) => (
                  <div key={item.id} className="px-4 py-3 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setReport(item);
                        setSavedNow(true);
                      }}
                      className="min-w-0 text-start flex-1"
                    >
                      <p className="text-xs font-medium text-[#F4F3EF] truncate">{item.title}</p>
                      <p className="text-[11px] text-[#787784] tabular-nums">
                        {formatRelativeDate(item.createdAt, lang)}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteAnalysis(item.id)}
                      aria-label={isAr ? 'حذف' : 'Delete'}
                      className="text-[#787784] hover:text-[#E03E52]"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
