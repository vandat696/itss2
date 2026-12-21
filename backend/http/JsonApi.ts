import { Prisma } from "@prisma/client";
import { FormError, isFormError } from "@/shared/FormValidation";
import { getT } from "@/backend/i18n/getT";

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export class ApiError extends FormError {
  constructor(message: string, readonly status: number) { super(message); }
}

export async function handleApi(operation: () => Promise<Response>) {
  try {
    return await operation();
  } catch (error) {
    const t = await getT();
    if (isFormError(error)) return json({ error: t(error.message) }, error instanceof ApiError ? error.status : 400);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2025") return json({ error: t("Không tìm thấy dữ liệu yêu cầu.") }, 404);
      if (error.code === "P2002") return json({ error: t("Dữ liệu đã tồn tại.") }, 409);
      if (error.code === "P2003") return json({ error: t("Dữ liệu liên kết không còn tồn tại.") }, 409);
    }
    console.error(error);
    return json({ error: t("Chưa thể xử lý yêu cầu. Vui lòng thử lại.") }, 500);
  }
}

export async function readBytes(request: Request, maxBytes: number) {
  if (Number(request.headers.get("content-length")) > maxBytes) throw new ApiError("Dữ liệu vượt quá giới hạn cho phép.", 413);
  if (!request.body) throw new ApiError("Yêu cầu thiếu nội dung.", 400);
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel().catch(() => {});
      throw new ApiError("Dữ liệu vượt quá giới hạn cho phép.", 413);
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks, size);
}

export function requireMediaType(request: Request, type: string) {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== type) {
    throw new ApiError(`Dữ liệu cần có định dạng ${type}.`, 415);
  }
}

export async function readJson(request: Request): Promise<unknown> {
  requireMediaType(request, "application/json");
  const bytes = await readBytes(request, 128_000);
  try {
    return JSON.parse(bytes.toString("utf8"));
  } catch {
    throw new ApiError("Nội dung JSON không hợp lệ.", 400);
  }
}
