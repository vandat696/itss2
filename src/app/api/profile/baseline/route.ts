import { requireApiUser } from "@/backend/auth/Session";
import { ApiError, handleApi, json } from "@/backend/http/JsonApi";
import { readBaseline } from "@/backend/profile/ProfileService";

export const dynamic = "force-dynamic";

export const GET = () =>
  handleApi(async () => {
    const user = await requireApiUser();
    const baseline = await readBaseline(user.id);
    if (!baseline) throw new ApiError("Chưa có điểm xuất phát.", 404);
    return json(baseline);
  });
