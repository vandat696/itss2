import { db } from "@/backend/database/PrismaClient";
import { handleApi, json, readJson } from "@/backend/http/JsonApi";
import { milestoneInclude, removeMilestone, writeMilestone } from "@/backend/milestones/MilestoneService";

type Context = { params: Promise<{ id: string }> };
export const GET = (_: Request, { params }: Context) => handleApi(async () => {
  const { id } = await params;
  return json(await db.milestone.findUniqueOrThrow({ where: { id }, include: milestoneInclude }));
});
export const PUT = (request: Request, { params }: Context) => handleApi(async () => json(await writeMilestone((await params).id, await readJson(request))));
export const DELETE = (_: Request, { params }: Context) => handleApi(async () => {
  await removeMilestone((await params).id);
  return new Response(null, { status: 204 });
});
