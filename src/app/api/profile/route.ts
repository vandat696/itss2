import { ApiError, handleApi, json, readJson } from "@/backend/http/JsonApi";
import { readProfile } from "@/backend/profile/ProfileData";
import { writeProfile } from "@/backend/profile/ProfileService";

export const GET = () => handleApi(async () => {
  const profile = await readProfile();
  if (!profile) throw new ApiError("Chưa có hồ sơ năng lực.", 404);
  return json(profile);
});

export const POST = (request: Request) => handleApi(async () => json(await writeProfile(await readJson(request), "create"), 201));
export const PUT = (request: Request) => handleApi(async () => json(await writeProfile(await readJson(request), "update")));
