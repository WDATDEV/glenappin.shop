"use client";

import { NextStudio } from "next-sanity/studio";
import { useMemo } from "react";

import { createSanityConfig } from "@/sanity/config";

export function Studio({
  projectId,
  dataset,
}: {
  projectId: string;
  dataset: string;
}) {
  const config = useMemo(
    () => createSanityConfig({ projectId, dataset, basePath: "/studio" }),
    [projectId, dataset],
  );
  return <NextStudio config={config} />;
}
