import { requireApiUser } from "@/backend/auth/Session";
import { db } from "@/backend/database/PrismaClient";
import { ApiError, handleApi, json, readJson } from "@/backend/http/JsonApi";
import { milestoneInclude, removeMilestone, writeMilestone } from "@/backend/milestones/MilestoneService";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export const GET = (_: Request, { params }: Context) =>
  handleApi(async () => {
    const user = await requireApiUser();
    const { id } = await params;
    const milestone = await db.milestone.findFirst({
      where: { id, userId: user.id },
      include: milestoneInclude,
    });
    if (!milestone) throw new ApiError("Không tìm thấy cột mốc yêu cầu.", 404);
    return json(milestone);
  });

export const PUT = (request: Request, { params }: Context) =>
  handleApi(async () => {
    const user = await requireApiUser();
    return json(await writeMilestone(user.id, (await params).id, await readJson(request)));
  });

export const DELETE = (_: Request, { params }: Context) =>
  handleApi(async () => {
    const user = await requireApiUser();
    await removeMilestone(user.id, (await params).id);
    return new Response(null, { status: 204 });
  });
