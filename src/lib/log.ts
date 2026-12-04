import "server-only";

import pino from "pino";

import { serverEnv } from "@/lib/env";

export const logger = pino({
  level: serverEnv.LOG_LEVEL,
});
