import { requireApiUser } from "@/backend/auth/Session";
import { db } from "@/backend/database/PrismaClient";
import { ApiError, handleApi, json, readJson } from "@/backend/http/JsonApi";
import { saveLearningResult } from "@/backend/milestones/MilestoneService";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export const GET = (_: Request, { params }: Context) =>
  handleApi(async () => {
    const user = await requireApiUser();
    const { id } = await params;
    const progress = await db.progressRecord.findFirst({
      where: { milestoneId: id, userId: user.id },
    });
    if (!progress) throw new ApiError("Không tìm thấy kết quả cột mốc.", 404);
    return json(progress);
  });

export const PUT = (request: Request, { params }: Context) =>
  handleApi(async () => {
    const user = await requireApiUser();
    return json(await saveLearningResult(user.id, (await params).id, await readJson(request)));
  });
