import { requireApiUser } from "@/backend/auth/Session";
import { db } from "@/backend/database/PrismaClient";
import { handleApi, json, readJson } from "@/backend/http/JsonApi";
import { milestoneInclude, writeMilestone } from "@/backend/milestones/MilestoneService";

export const dynamic = "force-dynamic";

export const GET = () =>
  handleApi(async () => {
    const user = await requireApiUser();
    return json(
      await db.milestone.findMany({
        where: { userId: user.id },
        include: milestoneInclude,
        orderBy: { createdAt: "desc" },
      }),
    );
  });

export const POST = (request: Request) =>
  handleApi(async () => {
    const user = await requireApiUser();
    return json(await writeMilestone(user.id, "", await readJson(request)), 201);
  });
