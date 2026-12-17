import { handleApi, json } from "@/backend/http/JsonApi";
import { deleteCurrentSession } from "@/backend/auth/Session";

export const dynamic = "force-dynamic";

export const POST = () =>
  handleApi(async () => {
    await deleteCurrentSession();
    return json({ ok: true });
  });
