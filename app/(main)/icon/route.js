import { ImageResponse } from "next/og";

export const runtime = "edge";
export const preferredRegion = "auto";

// Simple dynamic PNG icon generator
// Usage examples:
//  - /icon              -> 192x192 default
//  - /icon?size=32      -> 32x32 PNG
//  - /icon?size=180&rounded=1 -> iOS apple-touch style rounded icon
//  - /icon?size=192&maskable=1 -> maskable-safe padding
export async function GET(request) {
  const { searchParams } = new URL(request.url);

  const size = Math.max(16, Math.min(1024, Number(searchParams.get("size")) || 192));
  const rounded = searchParams.get("rounded") === "1" || searchParams.get("rounded") === "true";
  const maskable = searchParams.get("maskable") === "1" || searchParams.get("maskable") === "true";

  // Colors tuned to site palette: bg = brand (blue-500), fg = white
  const bg = searchParams.get("bg") || "#3b82f6";
  const fg = searchParams.get("fg") || "#ffffff";

  // Padding: add generous safe-area when maskable; otherwise modest
  const pad = Math.round(size * (maskable ? 0.18 : 0.12));
  const radius = rounded ? Math.round(size * 0.22) : 40; // rounded for apple-touch, subtle otherwise

  // Typography scales with size
  const fontSize = Math.round(size * 0.52);
  const fontWeight = 800;

  const res = new ImageResponse(
    (
      <div
        style={{
          width: size,
          height: size,
          background: bg,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: radius,
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: pad,
            borderRadius: Math.max(12, radius - pad),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <span
            style={{
              color: fg,
              fontSize,
              fontWeight,
              fontFamily:
                "Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, \"Apple Color Emoji\", \"Segoe UI Emoji\"",
              letterSpacing: "-0.02em",
            }}
          >
            W
          </span>
        </div>
      </div>
    ),
    {
      width: size,
      height: size,
    }
  );

  // Cache aggressively on the edge/CDN; content is deterministic by URL
  try {
    res.headers.set("Cache-Control", "public, max-age=31536000, immutable");
  } catch {}
  return res;
}
