import { redirect } from "next/navigation";
import { readProfile } from "@/backend/profile/ProfileData";

export const dynamic = "force-dynamic";
export default async function Home() {
  redirect(await readProfile() ? "/journey" : "/profile");
}
