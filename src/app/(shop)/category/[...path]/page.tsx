import { permanentRedirect } from "next/navigation";

type Params = { params: Promise<{ path: string[] }> };

export default async function LegacyCategoryPage({ params }: Params) {
  const category = (await params).path.join(" / ");
  permanentRedirect(`/product-category/${encodeURIComponent(category)}`);
}
