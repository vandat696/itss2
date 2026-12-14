import { handleApi, json } from "@/backend/http/JsonApi";
import { getCurrentUser } from "@/backend/auth/Session";

export const dynamic = "force-dynamic";

export const GET = () =>
  handleApi(async () => {
    const user = await getCurrentUser();
    return json({ user });
  });
