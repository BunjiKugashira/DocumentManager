import deDE from "../../translations/de_DE.json";
import enGB from "../../translations/en_GB.json";
import type { TranslationCatalogs } from "./catalog-types";

/** Bundled fallback catalogs used in tests and before runtime catalogs load. */
export const defaultCatalogs: TranslationCatalogs = {
  de_DE: deDE,
  en_GB: enGB,
};
