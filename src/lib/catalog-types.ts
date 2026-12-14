/** Translation text keyed by stable application identifiers. */
export type TranslationCatalog = Readonly<Record<string, string>>;

/** Catalogs keyed by their locale file name without the .json extension. */
export type TranslationCatalogs = Readonly<Record<string, TranslationCatalog>>;

export const DEFAULT_LOCALE = "en_GB";
