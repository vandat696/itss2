import { z } from "zod";
import { extractStructuredJd } from "@/shared/jobs/JobRequirementExtraction";

export const dynamic = "force-dynamic";

const extractRequestSchema = z.object({
  text: z.string().max(20_000, "Nội dung JD tối đa 20.000 ký tự.").optional().default(""),
  url: z
    .string()
    .trim()
    .refine(
      (value) => {
        if (!value) return true;
        try {
          const parsed = new URL(value);
          return parsed.protocol === "http:" || parsed.protocol === "https:";
        } catch {
          return false;
        }
      },
      "URL tin tuyển dụng phải là liên kết http:// hoặc https:// hợp lệ.",
    )
    .optional()
    .default(""),
});

function isSafePublicHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === "localhost" ||
    lower === "127.0.0.1" ||
    lower === "::1" ||
    lower.endsWith(".local") ||
    /^10\./.test(lower) ||
    /^192\.168\./.test(lower) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(lower) ||
    /^169\.254\./.test(lower)
  ) {
    return false;
  }
  return true;
}

function htmlToPlainText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, "\n")
    .replace(/<style[\s\S]*?<\/style>/gi, "\n")
    .replace(/<(?:br|\/p|\/div|\/li|\/h[1-6]|\/tr)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{2,}/g, "\n")
    .trim()
    .slice(0, 20_000);
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as unknown;
    const parsed = extractRequestSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message ?? "Yêu cầu trích xuất JD không hợp lệ." },
        { status: 400 },
      );
    }

    let text = parsed.data.text.trim();
    const url = parsed.data.url.trim();
    const extraWarnings: string[] = [];

    if (!text && !url) {
      return Response.json(
        { error: "Hãy nhập nội dung văn bản JD hoặc URL tin tuyển dụng để trích xuất." },
        { status: 400 },
      );
    }

    if (!text && url) {
      const parsedUrl = new URL(url);
      if (!isSafePublicHost(parsedUrl.hostname)) {
        return Response.json(
          { error: "URL nội bộ hoặc không công khai không được phép tải tự động. Hãy dán nội dung JD gốc." },
          { status: 400 },
        );
      }
      try {
        const fetched = await fetch(url, {
          signal: AbortSignal.timeout(4000),
          headers: { Accept: "text/html,text/plain;q=0.9" },
        });
        if (fetched.ok) {
          const raw = await fetched.text();
          text = htmlToPlainText(raw);
        } else {
          extraWarnings.push(
            `Không thể tải tự động trang JD (HTTP ${fetched.status}). Hãy dán trực tiếp văn bản JD gốc để trích xuất chính xác.`,
          );
        }
      } catch {
        extraWarnings.push(
          "Không thể kết nối tới URL nguồn (trang chặn truy cập tự động hoặc quá thời gian). Hãy dán trực tiếp văn bản JD gốc.",
        );
      }
    }

    const structured = extractStructuredJd(text, url || null);
    return Response.json({
      ...structured,
      text,
      warnings: [...extraWarnings, ...structured.warnings],
    });
  } catch {
    return Response.json({ error: "Không thể trích xuất điều kiện JD lúc này." }, { status: 500 });
  }
}
