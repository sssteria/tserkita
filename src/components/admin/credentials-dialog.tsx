"use client";

import { useState } from "react";
import { Copy, Check } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/** Shows a temporary password exactly once. */
export function CredentialsDialog({ creds, onClose }: { creds: { email: string; password: string } | null; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <Dialog open={!!creds} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Temporary password</DialogTitle>
          <DialogDescription>
            Give these to the user privately. They will be asked to choose their own password at first sign-in. This password
            won&apos;t be shown again.
          </DialogDescription>
        </DialogHeader>
        {creds && (
          <div className="grid gap-2 rounded-lg border bg-glass/50 p-3 font-mono text-sm">
            <div>
              <span className="text-muted-foreground">Email: </span>
              {creds.email}
            </div>
            <div>
              <span className="text-muted-foreground">Password: </span>
              <span className="font-semibold">{creds.password}</span>
            </div>
          </div>
        )}
        <DialogFooter>
          <Button
            variant="outline"
            onClick={async () => {
              if (!creds) return;
              await navigator.clipboard.writeText(`Email: ${creds.email}\nTemporary password: ${creds.password}`);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy"}
          </Button>
          <Button onClick={onClose}>Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
