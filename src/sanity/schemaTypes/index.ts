import { categoryContent } from "./categoryContent";
import { collection } from "./collection";
import { page } from "./page";
import { productContent } from "./productContent";
import { seo } from "./shared";
import { siteSettings } from "./siteSettings";

export const schemaTypes = [
  seo,
  productContent,
  categoryContent,
  page,
  collection,
  siteSettings,
];
