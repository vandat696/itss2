import { downloadCv } from "@/backend/profile/DownloadCv";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return downloadCv(id);
}
