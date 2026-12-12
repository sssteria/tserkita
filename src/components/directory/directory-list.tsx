"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { MagnifyingGlass, UsersThree } from "@phosphor-icons/react/dist/ssr";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/common/avatar";
import { EmptyState } from "@/components/common/page-header";

export type DirectoryEntry = {
  id: string;
  full_name: string;
  photo_url: string | null;
  specialization: string | null;
  program: { code: string; name: string; department: string | null } | null;
  courses: { code: string; title: string }[];
  is_sample: boolean;
};

export function DirectoryList({ entries }: { entries: DirectoryEntry[] }) {
  const [q, setQ] = useState("");
  const [program, setProgram] = useState("");
  const [course, setCourse] = useState("");
  const [department, setDepartment] = useState("");

  const programs = useMemo(
    () => [...new Map(entries.filter((e) => e.program).map((e) => [e.program!.code, e.program!.name])).entries()].sort(),
    [entries],
  );
  const departments = useMemo(
    () => [...new Set(entries.map((e) => e.program?.department).filter(Boolean) as string[])].sort(),
    [entries],
  );
  const courses = useMemo(
    () => [...new Map(entries.flatMap((e) => e.courses).map((c) => [c.code, c.title])).entries()].sort(),
    [entries],
  );

  const term = q.trim().toLowerCase();
  const list = entries.filter(
    (e) =>
      (!term || e.full_name.toLowerCase().includes(term) || e.specialization?.toLowerCase().includes(term)) &&
      (!program || e.program?.code === program) &&
      (!department || e.program?.department === department) &&
      (!course || e.courses.some((c) => c.code === course)),
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto_auto]">
        <div className="relative">
          <MagnifyingGlass className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or specialization" className="pl-9" aria-label="Search instructors" />
        </div>
        {departments.length > 1 && (
          <NativeSelect value={department} onChange={(e) => setDepartment(e.target.value)} aria-label="Filter by department" className="sm:w-48">
            <option value="">All departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </NativeSelect>
        )}
        <NativeSelect value={program} onChange={(e) => setProgram(e.target.value)} aria-label="Filter by program" className="sm:w-40">
          <option value="">All programs</option>
          {programs.map(([code]) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect value={course} onChange={(e) => setCourse(e.target.value)} aria-label="Filter by course" className="sm:w-44">
          <option value="">All courses</option>
          {courses.map(([code, title]) => (
            <option key={code} value={code}>
              {code} · {title}
            </option>
          ))}
        </NativeSelect>
      </div>
      <p className="text-xs text-muted-foreground">
        {list.length} instructor{list.length === 1 ? "" : "s"}
      </p>
      {list.length === 0 ? (
        <EmptyState icon={<UsersThree />} title="No instructors found" description="Try another name or clear the filters." />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((e) => (
            <li key={e.id}>
              <Link
                href={`/directory/${e.id}`}
                className="flex h-full gap-3 rounded-xl border bg-card p-4 shadow-[var(--shadow-soft)] transition-colors hover:border-ring"
              >
                <Avatar name={e.full_name} src={e.photo_url} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">
                    {e.full_name}
                  </p>
                  <p className="truncate text-[13px] text-muted-foreground">
                    {e.program ? e.program.code : "No program"}
                    {e.specialization && ` · ${e.specialization}`}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {e.is_sample && <Badge variant="muted">Sample</Badge>}
                    {e.courses.slice(0, 3).map((c) => (
                      <Badge key={c.code} variant="secondary">
                        {c.code}
                      </Badge>
                    ))}
                    {e.courses.length > 3 && <Badge variant="outline">+{e.courses.length - 3}</Badge>}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
