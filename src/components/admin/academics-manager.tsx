"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { PencilSimple, Plus, Trash, Star } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormError, FormField } from "@/components/common/form-field";
import { Spinner } from "@/components/common/spinner";
import { deleteAcademic, saveAcademic, setCurrentSemester, type AcademicKind } from "@/app/(app)/admin/academics/actions";

type Option = { value: string; label: string };
type Field = { name: string; label: string; type?: "text" | "date" | "number" | "select"; options?: Option[]; placeholder?: string; optional?: boolean };
type Row = Record<string, unknown> & { id: string; is_sample?: boolean };
type Column = { label: string; render: (r: Row) => React.ReactNode };

export type AcademicsData = {
  departments: Row[];
  programs: Row[];
  courses: Row[];
  sections: Row[];
  academic_years: Row[];
  semesters: Row[];
};

const TERM: Record<string, string> = { first: "1st Semester", second: "2nd Semester", summer: "Summer" };

export function AcademicsManager({ data }: { data: AcademicsData }) {
  const deptOpts = data.departments.map((d) => ({ value: d.id, label: String(d.name) }));
  const progOpts = data.programs.map((p) => ({ value: p.id, label: `${p.code} · ${p.name}` }));
  const yearOpts = data.academic_years.map((y) => ({ value: y.id, label: String(y.label) }));
  const name = (list: Row[], id: unknown, key = "name") => String(list.find((x) => x.id === id)?.[key] ?? "—");

  return (
    <Tabs defaultValue="semesters">
      <div className="overflow-x-auto">
        <TabsList>
          <TabsTrigger value="semesters">Semesters</TabsTrigger>
          <TabsTrigger value="academic_years">Academic years</TabsTrigger>
          <TabsTrigger value="courses">Courses</TabsTrigger>
          <TabsTrigger value="sections">Sections</TabsTrigger>
          <TabsTrigger value="programs">Programs</TabsTrigger>
          <TabsTrigger value="departments">Departments</TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="semesters">
        <EntityTable
          kind="semesters"
          noun="semester"
          rows={data.semesters}
          columns={[
            { label: "Term", render: (r) => TERM[String(r.term)] },
            { label: "Academic year", render: (r) => name(data.academic_years, r.academic_year_id, "label") },
            { label: "Dates", render: (r) => `${r.start_date} → ${r.end_date}` },
            { label: "Status", render: (r) => (r.is_current ? <Badge variant="success">Current</Badge> : <SetCurrent id={r.id} />) },
          ]}
          fields={[
            { name: "academic_year_id", label: "Academic year", type: "select", options: yearOpts },
            { name: "term", label: "Term", type: "select", options: Object.entries(TERM).map(([value, label]) => ({ value, label })) },
            { name: "start_date", label: "Start date", type: "date" },
            { name: "end_date", label: "End date", type: "date" },
          ]}
        />
      </TabsContent>
      <TabsContent value="academic_years">
        <EntityTable kind="academic_years" noun="academic year" rows={data.academic_years} columns={[{ label: "Label", render: (r) => String(r.label) }]} fields={[{ name: "label", label: "Label", placeholder: "2026-2027" }]} />
      </TabsContent>
      <TabsContent value="courses">
        <EntityTable
          kind="courses"
          noun="course"
          rows={data.courses}
          columns={[
            { label: "Code", render: (r) => <span className="font-mono text-[13px]">{String(r.code)}</span> },
            { label: "Title", render: (r) => String(r.title) },
            { label: "Program", render: (r) => name(data.programs, r.program_id, "code") },
          ]}
          fields={[
            { name: "code", label: "Course code", placeholder: "IT 101" },
            { name: "title", label: "Title" },
            { name: "program_id", label: "Program", type: "select", options: progOpts, optional: true },
          ]}
        />
      </TabsContent>
      <TabsContent value="sections">
        <EntityTable
          kind="sections"
          noun="section"
          rows={data.sections}
          columns={[
            { label: "Section", render: (r) => String(r.name) },
            { label: "Program", render: (r) => name(data.programs, r.program_id, "code") },
            { label: "Year level", render: (r) => (r.year_level ? String(r.year_level) : "—") },
          ]}
          fields={[
            { name: "name", label: "Section name", placeholder: "BSIT 2A" },
            { name: "program_id", label: "Program", type: "select", options: progOpts, optional: true },
            { name: "year_level", label: "Year level", type: "select", options: [1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `Year ${n}` })), optional: true },
          ]}
        />
      </TabsContent>
      <TabsContent value="programs">
        <EntityTable
          kind="programs"
          noun="program"
          rows={data.programs}
          columns={[
            { label: "Code", render: (r) => <span className="font-mono text-[13px]">{String(r.code)}</span> },
            { label: "Name", render: (r) => String(r.name) },
            { label: "Department", render: (r) => name(data.departments, r.department_id) },
          ]}
          fields={[
            { name: "code", label: "Code", placeholder: "BSIT" },
            { name: "name", label: "Name" },
            { name: "department_id", label: "Department", type: "select", options: deptOpts, optional: true },
          ]}
        />
      </TabsContent>
      <TabsContent value="departments">
        <EntityTable kind="departments" noun="department" rows={data.departments} columns={[{ label: "Name", render: (r) => String(r.name) }]} fields={[{ name: "name", label: "Name" }]} />
      </TabsContent>
    </Tabs>
  );
}

function SetCurrent({ id }: { id: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      size="sm"
      variant="ghost"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await setCurrentSemester(id);
          if (!res.ok) toast.error(res.error);
          else {
            toast.success(res.message);
            router.refresh();
          }
        })
      }
    >
      {pending ? <Spinner /> : <Star />} Make current
    </Button>
  );
}

function EntityTable({ kind, noun, rows, columns, fields }: { kind: AcademicKind; noun: string; rows: Row[]; columns: Column[]; fields: Field[] }) {
  const router = useRouter();
  const [draft, setDraft] = useState<{ id: string | null; values: Record<string, string> } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const open = (row?: Row) => {
    setError(null);
    setDraft({
      id: row?.id ?? null,
      values: Object.fromEntries(fields.map((f) => [f.name, row?.[f.name] == null ? (f.type === "select" && !f.optional ? f.options?.[0]?.value ?? "" : "") : String(row[f.name])])),
    });
  };

  return (
    <div className="space-y-3">
      <div className="rounded-xl border bg-card shadow-[var(--shadow-soft)]">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((c) => (
                <TableHead key={c.label}>{c.label}</TableHead>
              ))}
              <TableHead className="text-right">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={columns.length + 1} className="py-8 text-center text-muted-foreground">
                  No {noun}s yet.
                </TableCell>
              </TableRow>
            )}
            {rows.map((r) => (
              <TableRow key={r.id}>
                {columns.map((c, i) => (
                  <TableCell key={c.label}>
                    {c.render(r)}
                    {i === 0 && r.is_sample && (
                      <Badge variant="muted" className="ml-2">
                        Sample
                      </Badge>
                    )}
                  </TableCell>
                ))}
                <TableCell className="text-right whitespace-nowrap">
                  <Button variant="ghost" size="icon-sm" aria-label={`Edit ${noun}`} onClick={() => open(r)}>
                    <PencilSimple />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Delete ${noun}`}
                    onClick={() =>
                      confirm(`Delete this ${noun}? This only works if nothing else uses it.`) &&
                      start(async () => {
                        const res = await deleteAcademic(kind, r.id);
                        if (!res.ok) toast.error(res.error);
                        else {
                          toast.success(res.message);
                          router.refresh();
                        }
                      })
                    }
                  >
                    <Trash />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <Button variant="outline" onClick={() => open()}>
        <Plus /> Add {noun}
      </Button>
      <Dialog open={!!draft} onOpenChange={(o) => !o && setDraft(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {draft?.id ? "Edit" : "Add"} {noun}
            </DialogTitle>
          </DialogHeader>
          {draft && (
            <form
              id={`form-${kind}`}
              className="grid gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                setError(null);
                start(async () => {
                  const res = await saveAcademic(kind, draft.id, draft.values);
                  if (!res.ok) return setError(res.error);
                  toast.success(res.message);
                  setDraft(null);
                  router.refresh();
                });
              }}
            >
              {fields.map((f) => (
                <FormField key={f.name} label={f.label + (f.optional ? " (optional)" : "")} htmlFor={`${kind}-${f.name}`}>
                  {f.type === "select" ? (
                    <NativeSelect
                      id={`${kind}-${f.name}`}
                      value={draft.values[f.name]}
                      onChange={(e) => setDraft({ ...draft, values: { ...draft.values, [f.name]: e.target.value } })}
                    >
                      {f.optional && <option value="">None</option>}
                      {f.options?.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </NativeSelect>
                  ) : (
                    <Input
                      id={`${kind}-${f.name}`}
                      type={f.type ?? "text"}
                      placeholder={f.placeholder}
                      value={draft.values[f.name]}
                      onChange={(e) => setDraft({ ...draft, values: { ...draft.values, [f.name]: e.target.value } })}
                    />
                  )}
                </FormField>
              ))}
              <FormError message={error} />
            </form>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDraft(null)}>
              Cancel
            </Button>
            <Button type="submit" form={`form-${kind}`} disabled={pending}>
              {pending && <Spinner />} Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
