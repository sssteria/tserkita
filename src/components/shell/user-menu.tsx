"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Key, SignOut, UserCircle } from "@phosphor-icons/react/dist/ssr";
import { createClient } from "@/lib/supabase/client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar } from "@/components/common/avatar";

const ROLE_LABEL = { student: "Student", instructor: "Instructor", admin: "Administrator" } as const;

export function UserMenu({
  name,
  email,
  role,
  photoUrl,
}: {
  name: string;
  email: string;
  role: keyof typeof ROLE_LABEL;
  photoUrl?: string | null;
}) {
  const router = useRouter();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-2.5 rounded-lg p-1 text-left outline-none hover:bg-glass focus-visible:ring-[3px] focus-visible:ring-ring/50 lg:w-full lg:p-2">
        <Avatar name={name} src={photoUrl} size="sm" />
        <span className="hidden min-w-0 flex-1 lg:block">
          <span className="block truncate text-sm font-medium">{name}</span>
          <span className="block truncate text-xs text-muted-foreground">{ROLE_LABEL[role]}</span>
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="font-normal">
          <span className="block truncate font-medium">{name}</span>
          <span className="block truncate text-xs text-muted-foreground">{email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {role === "instructor" && (
          <DropdownMenuItem asChild>
            <Link href="/profile">
              <UserCircle /> My profile
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem asChild>
          <Link href="/auth/set-password">
            <Key /> Change password
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onSelect={async () => {
            await createClient().auth.signOut();
            router.replace("/login");
            router.refresh();
          }}
        >
          <SignOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
