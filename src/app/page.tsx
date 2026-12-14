import { redirect } from "next/navigation";
import { getCurrentUser } from "@/backend/auth/Session";
import { readProfile } from "@/backend/profile/ProfileData";

export const dynamic = "force-dynamic";
export default async function Home() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  redirect((await readProfile(user.id)) ? "/journey" : "/profile");
}
