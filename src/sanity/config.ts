import { visionTool } from "@sanity/vision";
import { defineConfig, type Config } from "sanity";
import { structureTool } from "sanity/structure";

import { schemaTypes } from "./schemaTypes";
import { structure } from "./structure";

export function createSanityConfig(options: {
  projectId: string;
  dataset: string;
  basePath: string;
}): Config {
  return defineConfig({
    name: "glenappin",
    title: "Glen Appin",
    projectId: options.projectId,
    dataset: options.dataset,
    basePath: options.basePath,
    schema: { types: schemaTypes },
    plugins: [structureTool({ structure }), visionTool()],
    document: {
      newDocumentOptions: (previous, { creationContext }) => {
        if (creationContext.type === "global") {
          return previous.filter((template) => template.templateId !== "siteSettings");
        }
        return previous;
      },
      actions: (previous, context) => {
        if (context.schemaType === "siteSettings") {
          return previous.filter(
            (action) => action.action !== "delete" && action.action !== "duplicate",
          );
        }
        return previous;
      },
    },
  });
}
