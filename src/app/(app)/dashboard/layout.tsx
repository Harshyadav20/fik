import { requirePageUser } from "@/lib/auth";

/** Checked above the loading boundary, so signed-out visitors get a real redirect. */
export default async function Layout({ children }: { children: React.ReactNode }) {
  await requirePageUser(undefined, "/dashboard");
  return children;
}
