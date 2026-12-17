import { handleApi, json, readJson } from "@/backend/http/JsonApi";
import { loginUser } from "@/backend/auth/AuthService";

export const dynamic = "force-dynamic";

export const POST = (request: Request) =>
  handleApi(async () => {
    const user = await loginUser(await readJson(request));
    return json({ user });
  });
