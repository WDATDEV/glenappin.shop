import "server-only";

export type CrmAttributes = Record<string, string>;

export type CrmCatalogueItem = {
  sku: string;
  name: string;
  type: string;
  uom: string;
  category: string | null;
  attributes: CrmAttributes | null;
  price: string | null;
  priceUom: string | null;
  tracked: boolean | null;
  available: string | null;
};

export type CrmCataloguePage = {
  currency: string | null;
  pricesIncludeTax: boolean;
  nextCursor: string | null;
  items: CrmCatalogueItem[];
};

export type CrmCatalogueProduct = {
  currency: string | null;
  pricesIncludeTax: boolean;
  item: CrmCatalogueItem;
};

export type CrmPayment = {
  paymentId: string;
  status: string;
  publishableKey: string | null;
  clientSecret: string | null;
  currency: string | null;
  shippingIncluded: boolean;
  message: string | null;
  erpOrderNumber: string | null;
  erpStatus: string | null;
  quote: {
    currency: string | null;
    grossTotal: string | null;
    lines: { sku: string; qty: string; backOrderedQty: string | null }[];
  } | null;
};
