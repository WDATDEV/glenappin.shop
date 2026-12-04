export type CartDisplayLine = {
  sku: string;
  name: string;
  slug: string | null;
  imageUrl: string | null;
  price: string | null;
  currency: string | null;
  tracked: boolean;
  available: string | null;
};

export type CartQuote = {
  sku: string;
  price: string | null;
  currency: string | null;
  available: string | null;
  tracked: boolean;
  stockChanged: boolean;
  priceChanged: boolean;
};
