"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { PencilSimple, Plus, Warning } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { NativeSelect } from "@/components/ui/native-select";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormError, FormField } from "@/components/common/form-field";
import { Spinner } from "@/components/common/spinner";
import { saveRoom, setRoomActive } from "@/app/(app)/admin/rooms/actions";

type Room = { id: string; name: string; code: string | null; sort_order: number; is_active: boolean; floor_id: string; floor_name: string; floor_level: number };
type Floor = { id: string; name: string; level: number };
type Draft = { id?: string; name: string; code: string; floorId: string; sortOrder: number };

export function RoomsManager({ rooms, floors }: { rooms: Room[]; floors: Floor[] }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [toggling, setToggling] = useState<string | null>(null);

  function save() {
    if (!draft) return;
    setError(null);
    start(async () => {
      const res = await saveRoom(draft);
      if (!res.ok) return setError(res.error);
      toast.success(res.message);
      setDraft(null);
      router.refresh();
    });
  }

  async function toggle(room: Room, active: boolean) {
    if (!active && !confirm(`Deactivate ${room.name}? It will be hidden from the room monitor and can't be reserved.`)) return;
    setToggling(room.id);
    const res = await setRoomActive(room.id, active);
    setToggling(null);
    if (!res.ok) toast.error(res.error);
    else {
      toast.success(res.message);
      router.refresh();
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card shadow-[var(--shadow-soft)]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Room</TableHead>
              <TableHead>Code</TableHead>
              <TableHead>Floor</TableHead>
              <TableHead>Order</TableHead>
              <TableHead>Active</TableHead>
              <TableHead className="text-right">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rooms.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-medium">
                  {r.name} {!r.is_active && <Badge variant="muted">Inactive</Badge>}
                </TableCell>
                <TableCell className="font-mono text-[13px]">{r.code ?? "—"}</TableCell>
                <TableCell>{r.floor_name}</TableCell>
                <TableCell>{r.sort_order}</TableCell>
                <TableCell>
                  {toggling === r.id ? (
                    <Spinner />
                  ) : (
                    <Switch checked={r.is_active} onCheckedChange={(v) => toggle(r, v)} aria-label={`${r.name} active`} />
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDraft({ id: r.id, name: r.name, code: r.code ?? "", floorId: r.floor_id, sortOrder: r.sort_order })}
                  >
                    <PencilSimple /> Edit
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <Button
        variant="outline"
        onClick={() => setDraft({ name: "", code: "", floorId: floors[0]?.id ?? "", sortOrder: rooms.length + 1 })}
      >
        <Plus /> Add classroom
      </Button>

      <Dialog open={!!draft} onOpenChange={(o) => !o && setDraft(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{draft?.id ? "Edit classroom" : "Add classroom"}</DialogTitle>
            <DialogDescription>
              {draft?.id
                ? "Renaming is safe: schedules, reservations, and history stay linked to this room."
                : "Add a room only when the faculty has approved it for TSERKITA."}
            </DialogDescription>
          </DialogHeader>
          {draft && (
            <div className="grid gap-3">
              {!draft.id && (
                <p className="flex gap-2 rounded-lg bg-scheduled/10 px-3 py-2 text-[13px] text-[#8f5c17]">
                  <Warning className="mt-0.5 size-4 shrink-0" /> The initial scope is the 9 IT Building classrooms.
                </p>
              )}
              <FormField label="Display name" htmlFor="r-name">
                <Input id="r-name" value={draft.name} maxLength={60} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
              </FormField>
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Room code" htmlFor="r-code" hint="Short identifier, e.g. 101">
                  <Input id="r-code" value={draft.code} maxLength={20} onChange={(e) => setDraft({ ...draft, code: e.target.value })} />
                </FormField>
                <FormField label="Display order" htmlFor="r-order">
                  <Input id="r-order" type="number" min={0} value={draft.sortOrder} onChange={(e) => setDraft({ ...draft, sortOrder: Number(e.target.value) })} />
                </FormField>
              </div>
              <FormField label="Floor" htmlFor="r-floor">
                <NativeSelect id="r-floor" value={draft.floorId} onChange={(e) => setDraft({ ...draft, floorId: e.target.value })}>
                  {floors.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
              <FormError message={error} />
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDraft(null)}>
              Cancel
            </Button>
            <Button onClick={save} disabled={pending}>
              {pending && <Spinner />} Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
