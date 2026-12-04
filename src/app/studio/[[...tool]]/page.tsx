import { metadata, viewport } from "next-sanity/studio";

import { serverEnv } from "@/lib/env";

import { Studio } from "./studio";

export { metadata, viewport };

export const dynamic = "force-dynamic";

export default function StudioPage() {
  return (
    <Studio
      projectId={serverEnv.SANITY_PROJECT_ID}
      dataset={serverEnv.SANITY_DATASET}
    />
  );
}
