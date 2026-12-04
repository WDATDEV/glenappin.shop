import { cookies } from "next/headers";

import { AnnouncementBar } from "@/components/shop/layout/AnnouncementBar";
import { Footer, type FooterColumn } from "@/components/shop/layout/Footer";
import { Header } from "@/components/shop/layout/Header";
import { getSiteSettings, type SiteSettings } from "@/lib/cms/queries";
import { getShopColumns } from "@/lib/catalog/categories";

const defaultAnnouncement = "Complimentary UK delivery on orders over £75";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [settings, columns, cookieStore] = await Promise.all([
    loadSiteSettings(),
    getShopColumns(),
    cookies(),
  ]);
  const announcement = settings?.announcement?.trim() || defaultAnnouncement;
  const dismissed = cookieStore.get("ga_announcement")?.value === "1";

  return (
    <div className="flex min-h-screen flex-col">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      {dismissed ? null : <AnnouncementBar text={announcement} />}
      <Header columns={columns} />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <Footer
        columns={footerColumns(settings)}
        socialLinks={settings?.socialLinks ?? null}
        contactEmail={settings?.contactEmail ?? null}
        vatNumber={settings?.vatNumber ?? null}
      />
    </div>
  );
}

async function loadSiteSettings(): Promise<SiteSettings | null> {
  try {
    return await getSiteSettings();
  } catch (error) {
    console.info(
      "CMS site settings unavailable",
      error instanceof Error ? error.message : "failed",
    );
    return null;
  }
}

function footerColumns(settings: SiteSettings | null): FooterColumn[] | null {
  const columns = settings?.footerColumns;
  if (!columns || columns.length === 0) return null;
  return columns.map((column) => ({
    title: column.title,
    links: column.links ?? [],
  }));
}
