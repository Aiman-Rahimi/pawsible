import { redirect } from "next/navigation";
import { getViewer, isStaff } from "@/lib/session";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();
  if (!viewer) redirect("/auth/login?next=/dashboard");
  if (!isStaff(viewer)) redirect("/");
  return children;
}
