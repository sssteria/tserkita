"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { DotsThree, Key, MagnifyingGlass, PencilSimple, Power } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { FormError, FormField } from "@/components/common/form-field";
import { Spinner } from "@/components/common/spinner";
import { CredentialsDialog } from "./credentials-dialog";
import { fmtDate } from "@/lib/time";
import { setStudentActive, updateStudent } from "@/app/(app)/admin/students/actions";
import { resetUserPassword } from "@/app/(app)/admin/instructors/actions";

export type AdminStudent = {
  id: string;
  full_name: string;
  email: string;
  is_active: boolean;
  created_at: string;
  program_id: string | null;
  program_code: string | null;
  year_level: number | null;
};

export function StudentsManager({ students, programs, canReset }: { students: AdminStudent[]; programs: { id: string; code: string }[]; canReset: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [program, setProgram] = useState("");
  const [edit, setEdit] = useState<{ profileId: string; name: string; programId: string; yearLevel: string } | null>(null);
  const [creds, setCreds] = useState<{ email: string; password: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return students.filter(
      (s) => (!t || s.full_name.toLowerCase().includes(t) || s.email.toLowerCase().includes(t)) && (!program || s.program_id === program),
    );
  }, [students, q, program]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative sm:w-80">
          <MagnifyingGlass className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or email" className="pl-9" aria-label="Search students" />
        </div>
        <NativeSelect value={program} onChange={(e) => setProgram(e.target.value)} aria-label="Filter by program" className="sm:w-44">
          <option value="">All programs</option>
          {programs.map((p) => (
            <option key={p.id} value={p.id}>
              {p.code}
            </option>
          ))}
        </NativeSelect>
        <p className="self-center text-xs text-muted-foreground sm:ml-auto">{list.length} students</p>
      </div>
      <div className="rounded-xl border bg-card shadow-[var(--shadow-soft)]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Student</TableHead>
              <TableHead>Program</TableHead>
              <TableHead>Year</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                  No student accounts yet. Students create their own accounts from the sign-up page.
                </TableCell>
              </TableRow>
            )}
            {list.map((s) => (
              <TableRow key={s.id}>
                <TableCell>
                  <p className="font-medium">{s.full_name}</p>
                  <p className="text-xs text-muted-foreground">{s.email}</p>
                </TableCell>
                <TableCell>{s.program_code ?? "—"}</TableCell>
                <TableCell>{s.year_level ?? "—"}</TableCell>
                <TableCell className="whitespace-nowrap">{fmtDate(s.created_at)}</TableCell>
                <TableCell>{s.is_active ? <Badge variant="info">Active</Badge> : <Badge variant="muted">Inactive</Badge>}</TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${s.full_name}`}>
                        <DotsThree className="size-5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onSelect={() => {
                          setError(null);
                          setEdit({ profileId: s.id, name: s.full_name, programId: s.program_id ?? "", yearLevel: s.year_level ? String(s.year_level) : "" });
                        }}
                      >
                        <PencilSimple /> Edit program / year
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        disabled={!canReset}
                        onSelect={() =>
                          confirm(`Reset ${s.full_name}'s password?`) &&
                          start(async () => {
                            const res = await resetUserPassword(s.id);
                            if (!res.ok) toast.error(res.error);
                            else setCreds(res.data!);
                          })
                        }
                      >
                        <Key /> Reset password
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        variant={s.is_active ? "destructive" : undefined}
                        onSelect={() =>
                          start(async () => {
                            const res = await setStudentActive(s.id, !s.is_active);
                            if (!res.ok) toast.error(res.error);
                            else {
                              toast.success(res.message);
                              router.refresh();
                            }
                          })
                        }
                      >
                        <Power /> {s.is_active ? "Deactivate" : "Activate"}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit {edit?.name}</DialogTitle>
          </DialogHeader>
          {edit && (
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Program" htmlFor="st-prog">
                <NativeSelect id="st-prog" value={edit.programId} onChange={(e) => setEdit({ ...edit, programId: e.target.value })}>
                  <option value="">None</option>
                  {programs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
              <FormField label="Year level" htmlFor="st-year">
                <NativeSelect id="st-year" value={edit.yearLevel} onChange={(e) => setEdit({ ...edit, yearLevel: e.target.value })}>
                  <option value="">—</option>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      Year {n}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
              <div className="col-span-2">
                <FormError message={error} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEdit(null)}>
              Cancel
            </Button>
            <Button
              disabled={pending}
              onClick={() =>
                edit &&
                start(async () => {
                  const res = await updateStudent(edit);
                  if (!res.ok) return setError(res.error);
                  toast.success(res.message);
                  setEdit(null);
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
