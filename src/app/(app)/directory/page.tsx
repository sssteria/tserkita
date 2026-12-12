import { requireViewer } from "@/lib/auth";
import { getDirectory } from "@/lib/directory";
import { PageHeader } from "@/components/common/page-header";
import { DirectoryList } from "@/components/directory/directory-list";

export const metadata = { title: "Instructor directory" };

export default async function DirectoryPage() {
  await requireViewer();
  const { rows, error } = await getDirectory();
  return (
    <>
      <PageHeader title="Instructor directory" description="Find FACET instructors, their classes, and consultation hours." />
      {error ? <p className="text-sm text-destructive">{error.message}</p> : <DirectoryList entries={rows} />}
    </>
  );
}
