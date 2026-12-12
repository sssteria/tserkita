import Link from "next/link";
import { ArrowSquareOut } from "@phosphor-icons/react/dist/ssr";
import { requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getDirectory } from "@/lib/directory";
import { PageHeader } from "@/components/common/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ProfileForm } from "@/components/profile/profile-form";
import { ConsultationManager } from "@/components/profile/consultation-manager";

export const metadata = { title: "My profile" };

export default async function ProfilePage() {
  const viewer = await requireViewer(["instructor"]);
  const id = viewer.instructor!.id;
  const supabase = await createClient();
  const [{ rows }, { data: consult }] = await Promise.all([
    getDirectory({ id, includeInactive: true }),
    supabase.from("consultation_hours").select("id, day_of_week, start_time, end_time, location, notes").eq("instructor_id", id).order("day_of_week").order("start_time"),
  ]);
  const me = rows[0];

  return (
    <>
      <PageHeader
        title="Profile & consultation"
        description="What students see about you in the instructor directory."
        actions={
          <Button asChild variant="outline">
            <Link href={`/directory/${id}`}>
              <ArrowSquareOut /> View public profile
            </Link>
          </Button>
        }
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
            <CardDescription>
              {me.full_name} · {me.email}
              {me.program && ` · ${me.program.code}`}. Name, email, and program are managed by the Dean&apos;s office.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ProfileForm instructorId={id} fullName={me.full_name} specialization={me.specialization} photoUrl={me.photo_url} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Consultation hours</CardTitle>
            <CardDescription>Students can see these on your profile.</CardDescription>
          </CardHeader>
          <CardContent>
            <ConsultationManager instructorId={id} items={consult ?? []} />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
