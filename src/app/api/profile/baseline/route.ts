import { ApiError, handleApi, json } from "@/backend/http/JsonApi";
import { readBaseline } from "@/backend/profile/ProfileService";

export const GET = () => handleApi(async () => {
  const baseline = await readBaseline();
  if (!baseline) throw new ApiError("Chưa có điểm xuất phát.", 404);
  return json(baseline);
});
