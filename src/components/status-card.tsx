import type { SupportedLocale, TranslationKey } from "@/lib/i18n";
import { t } from "@/lib/i18n";

/** A status card's display configuration. */
interface StatusCardProps {
  /** The detail translation key. */
  detailKey: TranslationKey;
  /** The label translation key. */
  labelKey: TranslationKey;
  /** The active locale. */
  locale: SupportedLocale;
}

/**
 * Renders a single status card showing a subsystem name and its current state.
 *
 * All subsystems show the "not configured" state in Milestone 1.
 *
 * @param props - The card configuration.
 * @returns The status card element.
 */
export function StatusCard({ labelKey, detailKey, locale }: StatusCardProps) {
  const label = t(locale, labelKey);
  const status = t(locale, "status.notConfigured");
  const detail = t(locale, detailKey);

  return (
    <div className="rounded border border-warn-border bg-warn-bg p-4">
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="inline-block size-2.5 rounded-full bg-warn-fg"
        />
        <span className="text-sm font-semibold text-warn-fg">{label}</span>
      </div>
      <p className="mt-1 text-sm text-warn-fg">{status}</p>
      <p className="mt-0.5 text-xs text-muted">{detail}</p>
    </div>
  );
}
