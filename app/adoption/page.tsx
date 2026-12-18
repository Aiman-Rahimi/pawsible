import { redirect } from "next/navigation";
import { getViewer, isStaff } from "@/lib/session";

export default async function AdoptionIndex() {
  const viewer = await getViewer();
  redirect(isStaff(viewer) ? "/dashboard/applications" : "/adoption/mine");
}
