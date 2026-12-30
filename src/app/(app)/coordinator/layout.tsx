import { requireCoordinator } from "@/lib/auth";

/** Checked above the loading boundary, so the wrong role gets a real redirect. Pages check again. */
export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireCoordinator();
  return children;
}
