import { extractText, getDocumentProxy } from "unpdf";
import { ApiError, handleApi, json, readBytes, requireMediaType } from "@/backend/http/JsonApi";
import { extractCvDraft } from "@/shared/profile/CvDraft";
import { maxCvSizeBytes } from "@/shared/profile/CvUploadRules";

export const POST = (request: Request) => handleApi(async () => {
  requireMediaType(request, "application/pdf");
  const bytes = await readBytes(request, maxCvSizeBytes);
  if (bytes.subarray(0, 5).toString() !== "%PDF-") throw new ApiError("CV cần là tệp PDF hợp lệ.", 400);
  const document = await getDocumentProxy(new Uint8Array(bytes), {
    disableFontFace: true, useSystemFonts: false,
  }).catch(() => { throw new ApiError("Chưa đọc được PDF. Hãy thử tệp khác hoặc nhập hồ sơ thủ công.", 422); });
  try {
    if (document.numPages > 12) throw new ApiError("Có thể đọc CV tối đa 12 trang. Bạn vẫn có thể nhập thủ công.", 422);
    const { text } = await extractText(document).catch(() => {
      throw new ApiError("Chưa đọc được văn bản trong PDF. Hãy thử tệp khác hoặc nhập hồ sơ thủ công.", 422);
    });
    return json({ draft: extractCvDraft(text.join("\n")), hasText: text.some((page) => page.trim()) });
  } finally {
    await document.loadingTask.destroy();
  }
});
