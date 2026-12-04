import "server-only";

import { createClient } from "next-sanity";

import { serverEnv } from "@/lib/env";

/** Read-only Content Lake client. Do not import this from a Client Component. */
export const cms = createClient({
  projectId: serverEnv.SANITY_PROJECT_ID,
  dataset: serverEnv.SANITY_DATASET,
  apiVersion: "2026-12-03",
  useCdn: false,
  token: serverEnv.SANITY_READ_TOKEN,
  perspective: "published",
});
