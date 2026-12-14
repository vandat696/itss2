import { handleApi, json, readJson } from "@/backend/http/JsonApi";
import { registerUser } from "@/backend/auth/AuthService";

export const dynamic = "force-dynamic";

export const POST = (request: Request) =>
  handleApi(async () => {
    const user = await registerUser(await readJson(request));
    return json({ user }, 201);
  });
