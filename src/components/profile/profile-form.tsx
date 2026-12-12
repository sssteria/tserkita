"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Camera, Trash } from "@phosphor-icons/react/dist/ssr";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar } from "@/components/common/avatar";
import { FormError, FormField } from "@/components/common/form-field";
import { Spinner } from "@/components/common/spinner";
import { updateInstructorProfile } from "@/app/(app)/profile/actions";

export function ProfileForm({
  instructorId,
  fullName,
  specialization,
  photoUrl,
}: {
  instructorId: string;
  fullName: string;
  specialization: string | null;
  photoUrl: string | null;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [spec, setSpec] = useState(specialization ?? "");
  const [photo, setPhoto] = useState(photoUrl);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  async function onFile(file: File) {
    setError(null);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return setError("Use a JPG, PNG, or WebP image.");
    if (file.size > 2 * 1024 * 1024) return setError("The photo must be 2 MB or smaller.");
    setUploading(true);
    const supabase = createClient();
    const ext = file.type.split("/")[1].replace("jpeg", "jpg");
    const path = `${instructorId}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("instructor-photos").upload(path, file, { contentType: file.type });
    setUploading(false);
    if (error) return setError(error.message);
    setPhoto(supabase.storage.from("instructor-photos").getPublicUrl(path).data.publicUrl);
  }

  const dirty = spec !== (specialization ?? "") || photo !== photoUrl;
  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-4">
        <Avatar name={fullName} src={photo} size="lg" />
        <div className="flex flex-wrap gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
          />
          <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
            {uploading ? <Spinner /> : <Camera />} {photo ? "Change photo" : "Upload photo"}
          </Button>
          {photo && (
            <Button type="button" variant="ghost" size="sm" onClick={() => setPhoto(null)}>
              <Trash /> Remove
            </Button>
          )}
        </div>
      </div>
      <FormField label="Specialization" htmlFor="spec" hint="Shown in the instructor directory, e.g. Data Science, Networking.">
        <Input id="spec" value={spec} maxLength={120} onChange={(e) => setSpec(e.target.value)} />
      </FormField>
      <FormError message={error} />
      <div>
        <Button
          disabled={!dirty || pending}
          onClick={() =>
            start(async () => {
              const res = await updateInstructorProfile({ instructorId, specialization: spec, photoUrl: photo });
              if (!res.ok) return setError(res.error);
              toast.success(res.message);
              router.refresh();
            })
          }
        >
          {pending && <Spinner />} Save profile
        </Button>
      </div>
    </div>
  );
}
