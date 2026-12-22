import { handleApi, json } from "@/backend/http/JsonApi";
import { loginDemoUser } from "@/backend/auth/AuthService";

export const dynamic = "force-dynamic";

export const POST = () =>
  handleApi(async () => {
    const user = await loginDemoUser();
    return json({ user });
  });
