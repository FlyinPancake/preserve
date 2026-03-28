import { cn } from "@/lib/utils";
import { getLocale, locales, setLocale } from "@/paraglide/runtime.js";

const localeFlags: Record<string, { flag: string; label: string }> = {
  en: { flag: "🇬🇧", label: "English" },
  hu: { flag: "🇭🇺", label: "Magyar" },
};

export function LocaleSelector() {
  const current = getLocale();

  return (
    <div
      className={cn(
        "group/locale flex items-center rounded-full border border-border bg-muted/60 p-0.5",
        "transition-all duration-300 ease-in-out",
      )}
    >
      {locales.map((locale) => {
        const isSelected = current === locale;
        const meta = localeFlags[locale] ?? { flag: locale, label: locale };

        return (
          <button
            key={locale}
            type="button"
            onClick={() => setLocale(locale)}
            aria-label={meta.label}
            className={cn(
              "flex size-7 items-center justify-center rounded-full",
              "transition-all duration-300 ease-in-out",
              isSelected && "bg-background shadow-sm",
              !isSelected && [
                "hover:bg-background/50",
                "max-w-0 overflow-hidden opacity-0 delay-200",
                "group-hover/locale:max-w-7 group-hover/locale:opacity-100 group-hover/locale:delay-0",
              ],
            )}
          >
            <span className="shrink-0 text-sm leading-none">{meta.flag}</span>
          </button>
        );
      })}
    </div>
  );
}
