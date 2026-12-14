import { requireApiUser } from "@/backend/auth/Session";
import { ApiError, handleApi, json, readJson } from "@/backend/http/JsonApi";
import { readProfile } from "@/backend/profile/ProfileData";
import { writeProfile } from "@/backend/profile/ProfileService";

export const dynamic = "force-dynamic";

export const GET = () =>
  handleApi(async () => {
    const user = await requireApiUser();
    const profile = await readProfile(user.id);
    if (!profile) throw new ApiError("Chưa có hồ sơ năng lực.", 404);
    return json(profile);
  });

export const POST = (request: Request) =>
  handleApi(async () => {
    const user = await requireApiUser();
    return json(await writeProfile(user.id, await readJson(request), "create"), 201);
  });

export const PUT = (request: Request) =>
  handleApi(async () => {
    const user = await requireApiUser();
    return json(await writeProfile(user.id, await readJson(request), "update"));
  });
