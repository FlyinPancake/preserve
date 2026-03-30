import { useEffect, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { LogIn, LogOut, Loader2, User2 } from "lucide-react";

import { LocaleSelector } from "@/components/locale-selector";
import { ThemeSelector } from "@/components/theme-selector";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { $api } from "@/lib/api/client";
import { beginLogin } from "@/lib/api/auth";
import * as m from "@/paraglide/messages/_index.js";

import {
  AUTH_ERROR_MESSAGES,
  displayUserName,
  type User,
} from "@/components/preserve-app/shared";

export function SessionControls({ user }: { user?: User }) {
  return (
    <div className="flex items-center gap-2">
      {user && (
        <Badge
          variant="outline"
          className="hidden gap-1.5 px-3 py-1 sm:inline-flex"
        >
          <User2 className="size-3.5" />
          {displayUserName(user)}
        </Badge>
      )}
      <LocaleSelector />
      <ThemeSelector />
      {user && (
        <form method="post" action="/auth/logout">
          <Button type="submit" variant="outline" size="sm">
            <LogOut className="size-4" />
            Sign out
          </Button>
        </form>
      )}
    </div>
  );
}

export function AuthRequiredScreen({
  authErrorCode,
}: {
  authErrorCode: string | null;
}) {
  const errorMessage = authErrorCode
    ? (AUTH_ERROR_MESSAGES[authErrorCode] ??
      "Authentication failed. Please try again.")
    : null;

  return (
    <div className="min-h-svh bg-background">
      <div className="absolute right-4 top-4">
        <SessionControls />
      </div>

      <div className="flex min-h-svh items-center justify-center px-4">
        <Card className="w-full max-w-md border-border/60 shadow-sm">
          <CardContent className="space-y-6 p-8 text-center">
            <div className="space-y-2">
              <div className="text-4xl">🏪</div>
              <h1 className="font-heading text-2xl font-bold tracking-tight">
                {m.app_name()}
              </h1>
              <p className="text-sm text-muted-foreground">
                Sign in to access your households and inventory.
              </p>
            </div>

            {errorMessage && (
              <div className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                {errorMessage}
              </div>
            )}

            <Button className="w-full" size="lg" onClick={beginLogin}>
              <LogIn className="size-4" />
              Sign in
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function NamePromptDialog({ user }: { user: User }) {
  const queryClient = useQueryClient();
  const updateUser = $api.useMutation("put", "/api/user/{user_id}");
  const [open, setOpen] = useState(!user.name);
  const [name, setName] = useState(user.name ?? "");

  useEffect(() => {
    if (!user.name) {
      setOpen(true);
      return;
    }

    setOpen(false);
  }, [user.name]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    updateUser.mutate(
      {
        params: { path: { user_id: user.id } },
        body: { name: name.trim() },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
          setOpen(false);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>What should we call you?</DialogTitle>
            <DialogDescription>
              Add your name so shared households feel a bit more personal.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label>{m.label_name()}</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Alex"
              autoFocus
            />
          </div>

          <DialogFooter className="mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Not now
            </Button>
            <Button
              type="submit"
              disabled={updateUser.isPending || !name.trim()}
            >
              {updateUser.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                "Save name"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
