"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { DotsThree, Key, MagnifyingGlass, PencilSimple, Plus, UserCirclePlus, Eye, Power } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar } from "@/components/common/avatar";
import { FormError, FormField } from "@/components/common/form-field";
import { Spinner } from "@/components/common/spinner";
import { CredentialsDialog } from "./credentials-dialog";
import { createInstructorLogin, resetUserPassword, saveInstructor, setInstructorActive } from "@/app/(app)/admin/instructors/actions";

export type AdminInstructor = {
  id: string;
  full_name: string;
  email: string;
  photo_url: string | null;
  specialization: string | null;
  is_active: boolean;
  is_sample: boolean;
  profile_id: string | null;
  program_id: string | null;
  programCode: string | null;
  courseIds: string[];
};

type Draft = { id?: string; fullName: string; email: string; programId: string; specialization: string; courseIds: string[] };

export function InstructorsManager({
  instructors,
  programs,
  courses,
  canCreateLogins,
}: {
  instructors: AdminInstructor[];
  programs: { id: string; code: string }[];
  courses: { id: string; code: string; title: string }[];
  canCreateLogins: boolean;
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creds, setCreds] = useState<{ email: string; password: string } | null>(null);
  const [pending, start] = useTransition();

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return instructors.filter((i) => !t || i.full_name.toLowerCase().includes(t) || i.email.toLowerCase().includes(t));
  }, [instructors, q]);

  function act(fn: () => Promise<{ ok: boolean; error?: string; message?: string; data?: unknown }>) {
    start(async () => {
      const res = await fn();
      if (!res.ok) return void toast.error(res.error);
      const d = res.data as { email: string; password: string } | undefined;
      if (d?.password) setCreds(d);
      else if (res.message) toast.success(res.message);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      {!canCreateLogins && (
        <p className="rounded-lg border border-scheduled/30 bg-scheduled/8 px-3 py-2 text-[13px]">
          <b>Login creation is off.</b> Add <code className="font-mono">SUPABASE_SECRET_KEY</code> to the server environment to create
          instructor logins and reset passwords from here.
        </p>
      )}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative sm:w-80">
          <MagnifyingGlass className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or email" className="pl-9" aria-label="Search instructors" />
        </div>
        <Button
          className="sm:ml-auto"
          onClick={() => {
            setError(null);
            setDraft({ fullName: "", email: "", programId: "", specialization: "", courseIds: [] });
          }}
        >
          <Plus /> Add instructor
        </Button>
      </div>

      <div className="rounded-xl border bg-card shadow-[var(--shadow-soft)]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Instructor</TableHead>
              <TableHead>Program</TableHead>
              <TableHead>Login</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.map((i) => (
              <TableRow key={i.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar name={i.full_name} src={i.photo_url} size="sm" />
                    <div className="min-w-0">
                      <p className="font-medium">
                        {i.full_name}
                        {i.is_sample && (
                          <Badge variant="muted" className="ml-2">
                            Sample
                          </Badge>
                        )}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">{i.email}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>{i.programCode ?? "—"}</TableCell>
                <TableCell>{i.profile_id ? <Badge variant="success">Has login</Badge> : <Badge variant="outline">No login</Badge>}</TableCell>
                <TableCell>{i.is_active ? <Badge variant="info">Active</Badge> : <Badge variant="muted">Inactive</Badge>}</TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${i.full_name}`}>
                        <DotsThree className="size-5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onSelect={() => {
                          setError(null);
                          setDraft({
                            id: i.id,
                            fullName: i.full_name,
                            email: i.email,
                            programId: i.program_id ?? "",
                            specialization: i.specialization ?? "",
                            courseIds: i.courseIds,
                          });
                        }}
                      >
                        <PencilSimple /> Edit details
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href={`/directory/${i.id}`}>
                          <Eye /> View profile
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      {!i.profile_id ? (
                        <DropdownMenuItem disabled={!canCreateLogins || !i.is_active} onSelect={() => act(() => createInstructorLogin(i.id))}>
                          <UserCirclePlus /> Create login
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem
                          disabled={!canCreateLogins}
                          onSelect={() => confirm(`Reset ${i.full_name}'s password?`) && act(() => resetUserPassword(i.profile_id!))}
                        >
                          <Key /> Reset password
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem
                        variant={i.is_active ? "destructive" : undefined}
                        onSelect={() =>
                          (i.is_active
                            ? confirm(`Deactivate ${i.full_name}? They won't be able to sign in, and any active room session ends.`)
                            : true) && act(() => setInstructorActive(i.id, !i.is_active))
                        }
                      >
                        <Power /> {i.is_active ? "Deactivate" : "Activate"}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
            {list.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                  No instructors found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!draft} onOpenChange={(o) => !o && setDraft(null)}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{draft?.id ? "Edit instructor" : "Add instructor"}</DialogTitle>
            <DialogDescription>Use the instructor&apos;s institutional email. It becomes their sign-in email.</DialogDescription>
          </DialogHeader>
          {draft && (
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Full name" htmlFor="i-name" className="sm:col-span-2">
                <Input id="i-name" value={draft.fullName} onChange={(e) => setDraft({ ...draft, fullName: e.target.value })} />
              </FormField>
              <FormField label="Institutional email" htmlFor="i-email">
                <Input id="i-email" type="email" value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} />
              </FormField>
              <FormField label="Program" htmlFor="i-prog">
                <NativeSelect id="i-prog" value={draft.programId} onChange={(e) => setDraft({ ...draft, programId: e.target.value })}>
                  <option value="">None</option>
                  {programs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
              <FormField label="Specialization (optional)" htmlFor="i-spec" className="sm:col-span-2">
                <Input id="i-spec" value={draft.specialization} onChange={(e) => setDraft({ ...draft, specialization: e.target.value })} />
              </FormField>
              <fieldset className="grid gap-1.5 sm:col-span-2">
                <legend className="mb-1.5 text-[13px] font-medium">Courses handled</legend>
                <div className="grid max-h-40 gap-1 overflow-y-auto rounded-lg border p-2 sm:grid-cols-2">
                  {courses.length === 0 && <p className="text-sm text-muted-foreground">No courses yet.</p>}
                  {courses.map((c) => (
                    <label key={c.id} className="flex items-center gap-2 rounded px-1.5 py-1 text-sm hover:bg-muted">
                      <input
                        type="checkbox"
                        className="size-4 accent-[var(--primary)]"
                        checked={draft.courseIds.includes(c.id)}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            courseIds: e.target.checked ? [...draft.courseIds, c.id] : draft.courseIds.filter((x) => x !== c.id),
                          })
                        }
                      />
                      <span className="truncate">
                        {c.code} · {c.title}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="sm:col-span-2">
                <FormError message={error} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDraft(null)}>
              Cancel
            </Button>
            <Button
              disabled={pending}
              onClick={() =>
                draft &&
                start(async () => {
                  setError(null);
                  const res = await saveInstructor(draft);
                  if (!res.ok) return setError(res.error);
                  toast.success(res.message);
                  setDraft(null);
                  router.refresh();
                })
              }
            >
              {pending && <Spinner />} Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <CredentialsDialog creds={creds} onClose={() => setCreds(null)} />
    </div>
  );
}
