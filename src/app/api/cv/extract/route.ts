import { extractCvFromBuffer } from "@/backend/profile/CvExtractor";
import { detectCvFileType, maxCvSizeBytes } from "@/shared/profile/CvUploadRules";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("cv");
    if (!(file instanceof File) || !file.size) {
      return Response.json(
        { error: "Vui lòng chọn tệp CV định dạng PDF hoặc DOCX để trích xuất." },
        { status: 400 },
      );
    }
    if (file.size > maxCvSizeBytes) {
      return Response.json(
        { error: "Tệp CV vượt quá 5 MB. Hãy chọn tệp nhỏ hơn hoặc nhập thông tin thủ công." },
        { status: 400 },
      );
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    const fileType = detectCvFileType(file.name, file.type, buffer.subarray(0, 8));
    if (!fileType) {
      return Response.json(
        {
          error:
            "Định dạng CV không hợp lệ. Chỉ hỗ trợ tệp PDF (có text) hoặc DOCX tối đa 5 MB. Bạn có thể nhập thủ công trên biểu mẫu.",
        },
        { status: 400 },
      );
    }
    const result = await extractCvFromBuffer(buffer, file.name.slice(0, 200), fileType);
    return Response.json(result, { status: 200 });
  } catch {
    return Response.json(
      { error: "Không thể xử lý tệp CV lúc này. Bạn có thể tiếp tục nhập thủ công trên biểu mẫu." },
      { status: 500 },
    );
  }
}
