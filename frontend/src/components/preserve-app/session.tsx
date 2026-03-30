import { useEffect, useState } from "react";
import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import {
  Check,
  LogIn,
  LogOut,
  Loader2,
  Menu,
  MonitorIcon,
  MoonIcon,
  SunIcon,
  User2,
} from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { $api } from "@/lib/api/client";
import { beginLogin } from "@/lib/api/auth";
import { useLocale } from "@/hooks/use-locale";
import { useTheme, type Theme } from "@/hooks/use-theme";
import { locales } from "@/paraglide/runtime.js";
import * as m from "@/paraglide/messages/_index.js";

import {
  authErrorMessage,
  displayUserName,
  type User,
} from "@/components/preserve-app/shared";

const themeOptions: Array<{
  value: Theme;
  icon: typeof SunIcon;
  label: () => string;
}> = [
  { value: "light", icon: SunIcon, label: () => m.theme_light() },
  { value: "dark", icon: MoonIcon, label: () => m.theme_dark() },
  { value: "system", icon: MonitorIcon, label: () => m.theme_system() },
];

const localeFlags: Record<string, { flag: string; label: string }> = {
  en: { flag: "🇬🇧", label: "English" },
  hu: { flag: "🇭🇺", label: "Magyar" },
};

export function SessionControls({ user }: { user?: User }) {
  const { theme, setTheme } = useTheme();
  const { locale: currentLocale, setLocale } = useLocale();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon-sm">
          <Menu className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        {user && (
          <>
            <DropdownMenuLabel className="flex items-center gap-2 font-normal">
              <User2 className="size-3.5" />
              {displayUserName(user)}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
          </>
        )}

        <DropdownMenuLabel className="text-xs text-muted-foreground">
          {m.menu_theme()}
        </DropdownMenuLabel>
        <DropdownMenuGroup>
          {themeOptions.map(({ value, icon: ThemeIcon, label }) => (
            <DropdownMenuItem
              key={value}
              onClick={() => setTheme(value)}
            >
              <ThemeIcon className="size-4" />
              {label()}
              {theme === value && <Check className="ml-auto size-3.5" />}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuLabel className="text-xs text-muted-foreground">
          {m.menu_language()}
        </DropdownMenuLabel>
        <DropdownMenuGroup>
          {locales.map((locale) => {
            const meta = localeFlags[locale] ?? {
              flag: locale,
              label: locale,
            };
            return (
              <DropdownMenuItem
                key={locale}
                onClick={() => setLocale(locale)}
              >
                <span className="text-sm leading-none">{meta.flag}</span>
                {meta.label}
                {currentLocale === locale && (
                  <Check className="ml-auto size-3.5" />
                )}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuGroup>

        {user && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <form method="post" action="/auth/logout">
                <button
                  type="submit"
                  className="flex w-full items-center gap-2"
                >
                  <LogOut className="size-4" />
                  {m.sign_out()}
                </button>
              </form>
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AuthRequiredScreen({
  authErrorCode,
}: {
  authErrorCode: string | null;
}) {
  const errorMessage = authErrorCode ? authErrorMessage(authErrorCode) : null;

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
                {m.sign_in_subtitle()}
              </p>
            </div>

            {errorMessage && (
              <Alert variant="destructive">
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            )}

            <Button className="w-full" size="lg" onClick={beginLogin}>
              <LogIn className="size-4" />
              {m.sign_in()}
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

  const form = useForm({
    defaultValues: { name: user.name ?? "" },
    onSubmit: ({ value }) => {
      if (!value.name.trim()) return;

      updateUser.mutate(
        {
          params: { path: { user_id: user.id } },
          body: { name: value.name.trim() },
        },
        {
          onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
            setOpen(false);
          },
        },
      );
    },
  });

  useEffect(() => {
    if (!user.name) {
      setOpen(true);
      return;
    }

    setOpen(false);
  }, [user.name]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void form.handleSubmit();
          }}
        >
          <DialogHeader>
            <DialogTitle>{m.name_prompt_title()}</DialogTitle>
            <DialogDescription>
              {m.name_prompt_description()}
            </DialogDescription>
          </DialogHeader>

          <form.Field name="name">
            {(field) => (
              <div className="space-y-2">
                <Label>{m.label_name()}</Label>
                <Input
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  placeholder={m.name_prompt_placeholder()}
                />
              </div>
            )}
          </form.Field>

          <DialogFooter className="mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              {m.name_prompt_not_now()}
            </Button>
            <form.Subscribe selector={(state) => state.values.name}>
              {(name) => (
                <Button
                  type="submit"
                  disabled={updateUser.isPending || !name.trim()}
                >
                  {updateUser.isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    m.name_prompt_save()
                  )}
                </Button>
              )}
            </form.Subscribe>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
