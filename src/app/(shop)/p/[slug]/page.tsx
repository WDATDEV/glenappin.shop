import { permanentRedirect } from "next/navigation";

type Params = { params: Promise<{ slug: string }> };

export default async function LegacyProductPage({ params }: Params) {
  const slug = (await params).slug;
  permanentRedirect(`/product/${encodeURIComponent(slug)}`);
}
