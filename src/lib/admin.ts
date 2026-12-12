import "server-only";
import { getViewer } from "@/lib/auth";

/** Server-action guard. RLS enforces the same rule in the database; this gives a clear message early. */
export async function assertAdmin() {
  const viewer = await getViewer();
  if (!viewer || viewer.role !== "admin" || !viewer.isActive) {
    throw new Error("Only the administrator can do this.");
  }
  return viewer;
}
