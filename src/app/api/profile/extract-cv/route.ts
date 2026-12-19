import { requireApiUser } from "@/backend/auth/Session";
import { ApiError, handleApi, json, readBytes } from "@/backend/http/JsonApi";
import { extractCvFromBuffer } from "@/backend/profile/CvExtractor";
import { detectCvFileType, maxCvSizeBytes, type SupportedCvType } from "@/shared/profile/CvUploadRules";
import type { CvDraft } from "@/shared/profile/CvDraft";

export const dynamic = "force-dynamic";

export const POST = (request: Request) =>
  handleApi(async () => {
    await requireApiUser();
    const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() ?? "";
    let buffer: Buffer;
    let fileName = "cv.pdf";
    let fileType: SupportedCvType | null = null;

    if (contentType === "multipart/form-data") {
      const formData = await request.formData();
      const file = formData.get("cv");
      if (!(file instanceof File) || !file.size) {
        throw new ApiError("Vui lòng chọn tệp CV định dạng PDF hoặc DOCX để trích xuất.", 400);
      }
      if (file.size > maxCvSizeBytes) {
        throw new ApiError("Tệp CV vượt quá 5 MB. Hãy chọn tệp nhỏ hơn hoặc nhập thông tin thủ công.", 413);
      }
      buffer = Buffer.from(await file.arrayBuffer());
      fileName = file.name.slice(0, 200);
      fileType = detectCvFileType(file.name, file.type, buffer.subarray(0, 8));
    } else if (contentType === "application/pdf") {
      buffer = await readBytes(request, maxCvSizeBytes);
      fileType = detectCvFileType("cv.pdf", "application/pdf", buffer.subarray(0, 8));
    } else {
      throw new ApiError("Dữ liệu cần có định dạng multipart/form-data hoặc application/pdf.", 415);
    }

    if (!fileType) {
      throw new ApiError(
        "Định dạng CV không hợp lệ. Chỉ hỗ trợ tệp PDF (có text) hoặc DOCX tối đa 5 MB.",
        400,
      );
    }

    const result = await extractCvFromBuffer(buffer, fileName, fileType);
    const draft: CvDraft = {};
    if (result.extracted.major) draft.major = result.extracted.major;
    if (result.extracted.year) draft.year = result.extracted.year;
    if (result.extracted.skills.length) draft.skills = result.extracted.skills.join(", ");
    if (result.extracted.months !== undefined && result.extracted.months !== null) {
      draft.months = String(result.extracted.months);
    }
    if (result.extracted.experienceSnippet) draft.experience = result.extracted.experienceSnippet;
    if (result.extracted.projectsSnippet) draft.projects = result.extracted.projectsSnippet;

    return json({
      ...result,
      draft,
      hasText: result.rawTextLength > 0,
      usedAi: Boolean(result.usedAi),
      rawTextPreview: result.rawTextPreview,
    });
  });
