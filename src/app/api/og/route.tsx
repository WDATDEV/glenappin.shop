import { ImageResponse } from "next/og";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = cleanTitle(searchParams.get("title"));
  const image = allowedImage(searchParams.get("image"));

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: "#111111",
        color: "#f2f2f2",
      }}
    >
      {image ? (
        // ImageResponse renders a plain img; next/image is not available in this runtime.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" width={630} height={630} style={{ objectFit: "cover" }} />
      ) : (
        <div style={{ width: 630, height: 630, background: "#292929" }} />
      )}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          width: 570,
          padding: 56,
        }}
      >
        <div style={{ fontSize: 22, letterSpacing: 4, color: "#ffd64f" }}>GLEN APPIN</div>
        <div style={{ marginTop: 24, fontSize: 56, lineHeight: 1.1 }}>{title}</div>
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}

function cleanTitle(value: string | null): string {
  const title = (value ?? "Glen Appin").replace(/\s+/g, " ").trim();
  return title.slice(0, 80) || "Glen Appin";
}

function allowedImage(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "cdn.sanity.io" ? url.toString() : null;
  } catch {
    return null;
  }
}
