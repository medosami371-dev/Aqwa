import { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Search,
} from 'lucide-react';
import type {
  GroundedSourceResult,
  Language,
  ReferenceFinderAnalysis,
  SearchImageResult,
} from '../types';
import { sanitizeExternalUrl } from '../lib/urlUtils';

const FINDER_CATEGORIES = [
  { id: 'Camera angles', ar: 'زوايا الكاميرا', en: 'Camera angles' },
  { id: 'Body poses', ar: 'وضعيات الجسم', en: 'Body poses' },
  { id: 'Facial expressions', ar: 'تعابير الوجه', en: 'Facial expressions' },
  { id: 'Hand poses', ar: 'وضعيات الأيدي', en: 'Hand poses' },
  { id: 'Anatomy', ar: 'التشريح', en: 'Anatomy' },
  { id: 'Perspective', ar: 'المنظور', en: 'Perspective' },
  { id: 'Action scenes', ar: 'مشاهد الأكشن', en: 'Action scenes' },
  { id: 'Environment', ar: 'البيئة والخلفيات', en: 'Environment' },
  { id: 'Character design', ar: 'تصميم الشخصيات', en: 'Character design' },
  { id: 'Manga panels', ar: 'كادرات المانجا', en: 'Manga panels' },
  { id: 'Weapons and object interactions', ar: 'الأسلحة والتفاعل مع الأدوات', en: 'Weapons & Objects' },
] as const;

interface ReferenceFinderViewProps {
  lang: Language;
  initialQuery?: string;
  onSaveLink: (payload: { url: string; title: string; siteName: string; thumbnailUrl: string | null; notes: string }) => Promise<void>;
}

export function ReferenceFinderView({ lang, initialQuery = '', onSaveLink }: ReferenceFinderViewProps) {
  const isAr = lang === 'ar';
  const [description, setDescription] = useState(initialQuery);
  const [category, setCategory] = useState<string>('Camera angles');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<ReferenceFinderAnalysis | null>(null);
  const [imageResults, setImageResults] = useState<SearchImageResult[]>([]);
  const [groundedSources, setGroundedSources] = useState<GroundedSourceResult[]>([]);
  const [providerFlags, setProviderFlags] = useState<{ googleImagesConfigured: boolean; pinterestConfigured: boolean } | null>(null);
  const [copiedQuery, setCopiedQuery] = useState<string | null>(null);
  const [savedUrls, setSavedUrls] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (initialQuery.trim()) setDescription(initialQuery);
  }, [initialQuery]);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (description.trim().length < 3) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/reference-finder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: description.trim(), category, lang }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || (isAr ? 'تعذّر تنفيذ البحث الذكي.' : 'Reference search failed.'));
        return;
      }
      setAnalysis(data.analysis || null);
      setImageResults(Array.isArray(data.imageResults) ? data.imageResults : []);
      setGroundedSources(Array.isArray(data.groundedSources) ? data.groundedSources : []);
      setProviderFlags(data.providers || null);
    } catch {
      setError(isAr ? 'تعذّر الاتصال بالخادم.' : 'Could not reach the server.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedQuery(text);
      setTimeout(() => setCopiedQuery((prev) => (prev === text ? null : prev)), 1600);
    } catch {
      // Ignore
    }
  }

  async function handleSaveResult(url: string, title: string, siteName: string, thumbnailUrl: string | null) {
    await onSaveLink({
      url,
      title,
      siteName,
      thumbnailUrl,
      notes: description.trim(),
    });
    setSavedUrls((prev) => ({ ...prev, [url]: true }));
  }

  return (
    <div className="space-y-6 pb-12 max-w-6xl">
      <div className="space-y-1">
        <h2 className="text-xl font-bold text-[#F4F3EF]">
          {isAr ? 'باحث المراجع البصرية الذكي' : 'AI Reference Finder'}
        </h2>
        <p className="text-xs text-[#A1A0AC]">
          {isAr
            ? 'صف المشهد أو الزاوية بالعربية أو الإنجليزية ليحولها الذكاء الاصطناعي إلى استعلامات بحث احترافية ومصادر حقيقية.'
            : 'Describe the pose, camera angle, or scene in Arabic or English to generate pro search queries and real references.'}
        </p>
      </div>

      {/* Search Composer */}
      <form onSubmit={handleSearch} className="rounded-xl border border-white/[0.08] bg-[#141419] p-5 space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[#A1A0AC]">
            {isAr ? 'وصف المرجع المطلوب' : 'Describe the reference you need'}
          </label>
          <textarea
            rows={3}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={
              isAr
                ? 'مثال: أحتاج لقطة قريبة لوجه شخصية يُنظر إليها من خلف رأس شخصية أخرى بزاوية كاميرا منخفضة...'
                : 'e.g. Close-up of a character face viewed over another character shoulder from a low camera angle...'
            }
            className="w-full rounded-lg border border-white/[0.1] bg-[#0F0F13] px-3.5 py-2.5 text-sm text-[#F4F3EF] placeholder:text-[#787784] focus:border-[#E03E52]/60 focus:outline-none resize-y"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {FINDER_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`h-8 px-3 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                category === cat.id
                  ? 'bg-[#E03E52]/16 text-[#F4F3EF]'
                  : 'text-[#787784] hover:text-[#F4F3EF]'
              }`}
            >
              {isAr ? cat.ar : cat.en}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-[11px] text-[#787784]">
            {isAr
              ? 'لا تعرض INKORA نتائج صور وهمية — تُستخدم فقط مصادر API الرسمية ونتائج البحث الموثقة.'
              : 'INKORA never shows fake image results — only official APIs and grounded web sources.'}
          </p>
          <button
            type="submit"
            disabled={loading || description.trim().length < 3}
            className="h-10 px-5 inline-flex items-center gap-2 rounded-lg bg-[#E03E52] hover:bg-[#EB5265] text-white text-xs font-semibold transition-colors disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Search className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{loading ? (isAr ? 'جاري التحليل والبحث...' : 'Analyzing...') : (isAr ? 'تحليل وبحث' : 'Analyze & Search')}</span>
          </button>
        </div>
      </form>

      {error && (
        <div className="flex items-start gap-2.5 p-4 rounded-xl border border-[#E03E52]/30 bg-[#E03E52]/10 text-xs text-[#F4F3EF]">
          <AlertCircle className="w-4 h-4 text-[#E03E52] shrink-0 mt-0.5" aria-hidden="true" />
          <span className="leading-relaxed">{error}</span>
        </div>
      )}

      {analysis && (
        <div className="space-y-6">
          {/* Structured Breakdown */}
          <section className="grid sm:grid-cols-2 lg:grid-cols-4 border border-white/[0.08] rounded-xl bg-[#0F0F13] divide-y sm:divide-y-0 sm:divide-x sm:rtl:divide-x-reverse divide-white/[0.08]">
            {[
              { label: isAr ? 'زاوية الكاميرا' : 'Camera Angle', value: analysis.cameraAngle },
              { label: isAr ? 'المنظور' : 'Perspective', value: analysis.perspective },
              { label: isAr ? 'الوضعية والحركة' : 'Pose & Gesture', value: analysis.poseAndGesture },
              { label: isAr ? 'التكوين البصري' : 'Composition', value: analysis.composition },
            ].map((item) => (
              <div key={item.label} className="p-4 space-y-1">
                <p className="text-[11px] text-[#787784]">{item.label}</p>
                <p className="text-xs leading-relaxed text-[#F4F3EF]">{item.value || '—'}</p>
              </div>
            ))}
          </section>

          {/* Professional English Search Queries */}
          <section className="rounded-xl border border-white/[0.08] bg-[#141419] p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#F4F3EF]">
              {isAr ? 'استعلامات البحث الاحترافية (بالإنجليزية)' : 'Professional English Search Queries'}
            </h3>

            <div className="p-3.5 rounded-lg border border-[#E03E52]/25 bg-[#0F0F13] flex flex-wrap items-center justify-between gap-3">
              <code className="text-sm text-[#F4F3EF] font-mono break-all" dir="ltr">
                {analysis.primaryQuery}
              </code>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopy(analysis.primaryQuery)}
                  className="h-8 px-3 inline-flex items-center gap-1.5 rounded-md border border-white/[0.12] hover:border-white/[0.25] text-xs text-[#F4F3EF]"
                >
                  {copiedQuery === analysis.primaryQuery ? (
                    <Check className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{isAr ? 'نسخ' : 'Copy'}</span>
                </button>
                <a
                  href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(analysis.primaryQuery)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-8 px-3 inline-flex items-center gap-1.5 rounded-md bg-[#F4F3EF] hover:bg-white text-[#0A0A0C] text-xs font-semibold"
                >
                  <span>Google Images</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
                <a
                  href={`https://www.pinterest.com/search/pins/?q=${encodeURIComponent(analysis.primaryQuery)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-8 px-3 inline-flex items-center gap-1.5 rounded-md border border-white/[0.14] hover:border-white/[0.28] text-xs text-[#F4F3EF]"
                >
                  <span>Pinterest</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              </div>
            </div>

            {analysis.alternativeQueries?.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs text-[#787784]">
                  {isAr ? 'استعلامات بديلة:' : 'Alternative Queries:'}
                </p>
                <div className="divide-y divide-white/[0.06] border border-white/[0.06] rounded-lg bg-[#0F0F13]">
                  {analysis.alternativeQueries.map((q) => (
                    <div key={q} className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <span className="text-xs font-mono text-[#A1A0AC] truncate" dir="ltr">
                        {q}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopy(q)}
                          aria-label="Copy"
                          className="text-[#787784] hover:text-[#F4F3EF]"
                        >
                          {copiedQuery === q ? (
                            <Check className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </button>
                        <a
                          href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(q)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-[#A1A0AC] hover:text-[#F4F3EF]"
                        >
                          Google
                        </a>
                        <a
                          href={`https://www.pinterest.com/search/pins/?q=${encodeURIComponent(q)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-[#A1A0AC] hover:text-[#F4F3EF]"
                        >
                          Pinterest
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Official Google CSE Image Results */}
          {imageResults.length > 0 ? (
            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-[#F4F3EF]">
                {isAr ? 'نتائج صور Google الرسمية' : 'Google Images API Results'}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {imageResults.map((item) => {
                  const safeSource = sanitizeExternalUrl(item.sourceUrl);
                  const isSaved = savedUrls[item.sourceUrl];
                  return (
                    <article
                      key={item.sourceUrl + item.imageUrl}
                      className="rounded-xl border border-white/[0.08] bg-[#141419] overflow-hidden flex flex-col"
                    >
                      <div className="aspect-square bg-[#191920] overflow-hidden">
                        <img
                          src={item.thumbnailUrl}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                        <p className="text-xs font-medium text-[#F4F3EF] line-clamp-2">{item.title}</p>
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
                          <button
                            type="button"
                            onClick={() =>
                              handleSaveResult(
                                item.sourceUrl,
                                item.title,
                                item.displayLink || 'Google Images',
                                item.thumbnailUrl
                              )
                            }
                            disabled={isSaved}
                            className="inline-flex items-center gap-1 text-[11px] text-[#A1A0AC] hover:text-[#F4F3EF] disabled:text-[#16A34A]"
                          >
                            {isSaved ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />}
                            <span>{isSaved ? (isAr ? 'محفوظ' : 'Saved') : (isAr ? 'حفظ' : 'Save')}</span>
                          </button>
                          {safeSource && (
                            <a
                              href={safeSource}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#787784] hover:text-[#F4F3EF]"
                              aria-label="Open source"
                            >
                              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ) : (
            providerFlags && (
              <div className="p-4 rounded-xl border border-white/[0.08] bg-[#0F0F13] text-xs text-[#A1A0AC] space-y-1">
                {!providerFlags.googleImagesConfigured && (
                  <p>
                    {isAr
                      ? '• بحث صور Google المباشر بانتظار إضافة GOOGLE_CSE_API_KEY و GOOGLE_CSE_CX. استخدم روابط البحث المباشرة أعلاه أو نتائج الويب الموثقة أدناه.'
                      : '• Inline Google Images API results await GOOGLE_CSE_API_KEY and GOOGLE_CSE_CX. Use the direct search links above or grounded web sources below.'}
                  </p>
                )}
                {!providerFlags.pinterestConfigured && (
                  <p>
                    {isAr
                      ? '• تكامل Pinterest API الرسمي بانتظار PINTEREST_ACCESS_TOKEN وصلاحياته الرسمية.'
                      : '• Official Pinterest API search awaits PINTEREST_ACCESS_TOKEN.'}
                  </p>
                )}
              </div>
            )
          )}

          {/* Grounded Web Reference Sources */}
          {groundedSources.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-[#F4F3EF]">
                {isAr ? 'مصادر مراجع موثقة من الويب' : 'Grounded Reference Sources'}
              </h3>
              <div className="rounded-xl border border-white/[0.08] bg-[#141419] divide-y divide-white/[0.06]">
                {groundedSources.map((src) => {
                  const safeHref = sanitizeExternalUrl(src.url);
                  if (!safeHref) return null;
                  const host = new URL(safeHref).hostname.replace(/^www\./, '');
                  const isSaved = savedUrls[safeHref];
                  return (
                    <div key={safeHref} className="p-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-[#F4F3EF] truncate">{src.title}</p>
                        <p className="text-[11px] font-mono text-[#787784] truncate">{host}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleSaveResult(safeHref, src.title, host, null)}
                          disabled={isSaved}
                          className="h-8 px-2.5 inline-flex items-center gap-1 rounded-md border border-white/[0.1] text-[11px] text-[#A1A0AC] hover:text-[#F4F3EF] disabled:text-[#16A34A]"
                        >
                          {isSaved ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />}
                          <span>{isSaved ? (isAr ? 'محفوظ' : 'Saved') : (isAr ? 'حفظ' : 'Save')}</span>
                        </button>
                        <a
                          href={safeHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#A1A0AC] hover:text-[#F4F3EF] hover:bg-white/[0.06]"
                        >
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
