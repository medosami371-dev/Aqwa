import type { Language } from '../types';
import { getTranslations } from '../lib/i18n';

interface ConfirmDialogProps {
  open: boolean;
  lang: Language;
  title?: string;
  body?: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  lang,
  title,
  body,
  confirmLabel,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const t = getTranslations(lang);
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center px-4">
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-[2px]"
        onClick={onCancel}
        aria-hidden="true"
      />
      <div
        role="alertdialog"
        aria-modal="true"
        className="relative z-10 w-full max-w-sm rounded-xl border border-white/[0.12] bg-[#141419] p-6 space-y-5 shadow-2xl"
      >
        <div className="space-y-1.5">
          <h3 className="text-base font-semibold text-[#F4F3EF]">
            {title || t.common.confirmDeleteTitle}
          </h3>
          <p className="text-xs leading-relaxed text-[#A1A0AC]">
            {body || t.common.confirmDeleteBody}
          </p>
        </div>
        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="h-9 px-4 rounded-lg border border-white/[0.1] hover:border-white/[0.2] text-xs font-medium text-[#A1A0AC] hover:text-[#F4F3EF] transition-colors"
          >
            {t.common.cancel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-9 px-4 rounded-lg bg-[#E03E52] hover:bg-[#EB5265] text-xs font-semibold text-white transition-colors"
          >
            {confirmLabel || t.common.delete}
          </button>
        </div>
      </div>
    </div>
  );
}
