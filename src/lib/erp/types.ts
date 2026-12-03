import "server-only";

import type { components } from "./schema";

export type ErpProduct = components["schemas"]["Product"];
export type ErpProductPage = components["schemas"]["ProductPage"];
export type ErpPriceList = components["schemas"]["PriceList"];
export type ErpAvailabilityList = components["schemas"]["AvailabilityList"];
export type ErpOrder = components["schemas"]["Order"];
export type ErpOrderRequest = components["schemas"]["OrderRequest"];
export type ErpChannelConfig = components["schemas"]["ChannelConfig"];
export type ErpChannelOrderRequest = components["schemas"]["ChannelOrderRequest"];
export type ErpSyncItem = components["schemas"]["SyncItem"];
export type ErpToken = components["schemas"]["Token"];
export type ErpErrorBody = components["schemas"]["Error"];
