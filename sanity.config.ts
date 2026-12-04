import { createSanityConfig } from "./src/sanity/config";

const studioEnv = (
  import.meta as ImportMeta & {
    env: {
      SANITY_STUDIO_PROJECT_ID?: string;
      SANITY_STUDIO_DATASET?: string;
    };
  }
).env;
const projectId = studioEnv.SANITY_STUDIO_PROJECT_ID;
const dataset = studioEnv.SANITY_STUDIO_DATASET;

if (!projectId || !dataset) {
  throw new Error(
    "SANITY_STUDIO_PROJECT_ID and SANITY_STUDIO_DATASET are required to start the studio",
  );
}

export default createSanityConfig({
  projectId,
  dataset,
  basePath: "/",
});
