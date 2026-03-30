import { useState } from "react";
import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { ChevronDown, Home, Loader2, MapPin, Pencil, Plus } from "lucide-react";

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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { $api } from "@/lib/api/client";
import * as m from "@/paraglide/messages/_index.js";

import { SessionControls } from "@/components/preserve-app/session";
import {
  displayUserName,
  type Household,
  type User,
} from "@/components/preserve-app/shared";

function HouseholdCreationForm({
  onCreated,
  submitLabel = m.button_create(),
}: {
  onCreated?: () => void;
  submitLabel?: string;
}) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const createHousehold = $api.useMutation("post", "/api/household");

  const form = useForm({
    defaultValues: { name: "" },
    onSubmit: ({ value }) => {
      if (!value.name.trim()) return;

      createHousehold.mutate(
        { body: { name: value.name.trim() } },
        {
          onSuccess: (data) => {
            void queryClient.invalidateQueries({
              queryKey: ["get", "/api/household"],
            });
            form.reset();
            onCreated?.();
            void navigate({
              to: "/$householdId",
              params: { householdId: data.id },
            });
          },
        },
      );
    },
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
      className="space-y-4"
    >
      <form.Field name="name">
        {(field) => (
          <div className="space-y-2">
            <Label>{m.label_name()}</Label>
            <Input
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
              onBlur={field.handleBlur}
              placeholder={m.household_name_placeholder()}
            />
          </div>
        )}
      </form.Field>

      <div className="flex gap-2">
        <form.Subscribe selector={(state) => state.values.name}>
          {(name) => (
            <Button
              type="submit"
              className="flex-1"
              disabled={createHousehold.isPending || !name.trim()}
            >
              {createHousehold.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                submitLabel
              )}
            </Button>
          )}
        </form.Subscribe>
      </div>
    </form>
  );
}

function FirstHouseholdSetup({ user }: { user: User }) {
  return (
    <div className="min-h-svh bg-background">
      <div className="absolute right-4 top-4">
        <SessionControls user={user} />
      </div>

      <div className="mx-auto flex min-h-svh max-w-5xl items-center px-6 py-12">
        <div className="grid w-full gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <Card className="border-border/60 shadow-sm">
            <CardContent className="space-y-8 p-8">
              <div className="space-y-3">
                <Badge variant="secondary" className="px-3 py-1">
                  {displayUserName(user)}
                </Badge>
                <div className="space-y-2">
                  <div className="text-4xl">🏠</div>
                  <h1 className="font-heading text-3xl font-bold tracking-tight">
                    {m.welcome_title()}
                  </h1>
                  <p className="max-w-xl text-sm text-muted-foreground">
                    {m.create_household_description()}
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <Card size="sm" className="border-border/60">
                  <CardContent className="space-y-2 p-4">
                    <Home className="size-5 text-primary" />
                    <h2 className="text-sm font-semibold">
                      {m.create_household_title()}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {m.create_household_description()}
                    </p>
                  </CardContent>
                </Card>
                <Card size="sm" className="border-border/60">
                  <CardContent className="space-y-2 p-4">
                    <MapPin className="size-5 text-primary" />
                    <h2 className="text-sm font-semibold">
                      {m.create_location_title()}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {m.create_location_description()}
                    </p>
                  </CardContent>
                </Card>
                <Card size="sm" className="border-border/60">
                  <CardContent className="space-y-2 p-4">
                    <Plus className="size-5 text-primary" />
                    <h2 className="text-sm font-semibold">
                      {m.add_item_title()}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {m.add_item_description()}
                    </p>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/60 shadow-sm">
            <CardContent className="space-y-5 p-8">
              <div className="space-y-2">
                <h2 className="font-heading text-2xl font-bold tracking-tight">
                  {m.create_household_title()}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {m.welcome_description()}
                </p>
              </div>

              <HouseholdCreationForm submitLabel={m.create_household()} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function CreateHouseholdDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{m.create_household_title()}</DialogTitle>
          <DialogDescription>
            {m.create_household_description()}
          </DialogDescription>
        </DialogHeader>

        <HouseholdCreationForm onCreated={() => onOpenChange(false)} />

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            {m.button_cancel()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EditHouseholdDialog({
  open,
  onOpenChange,
  household,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  household: Household;
}) {
  const queryClient = useQueryClient();
  const updateHousehold = $api.useMutation(
    "put",
    "/api/household/{household_id}",
  );

  const form = useForm({
    defaultValues: { name: household.name },
    onSubmit: ({ value }) => {
      if (!value.name.trim()) return;

      updateHousehold.mutate(
        {
          params: { path: { household_id: household.id } },
          body: { name: value.name.trim() },
        },
        {
          onSuccess: () => {
            void queryClient.invalidateQueries({
              queryKey: ["get", "/api/household"],
            });
            onOpenChange(false);
          },
        },
      );
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void form.handleSubmit();
          }}
        >
          <DialogHeader>
            <DialogTitle>{m.edit_household_title()}</DialogTitle>
            <DialogDescription>
              {m.edit_household_description()}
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
                  placeholder={m.household_name_placeholder()}
                />
              </div>
            )}
          </form.Field>

          <DialogFooter className="mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {m.button_cancel()}
            </Button>
            <form.Subscribe selector={(state) => state.values.name}>
              {(name) => (
                <Button
                  type="submit"
                  disabled={updateHousehold.isPending || !name.trim()}
                >
                  {updateHousehold.isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    m.button_save()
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

export function HouseholdPicker({
  households,
  user,
}: {
  households: Household[];
  user: User;
}) {
  const navigate = useNavigate();
  const [showCreate, setShowCreate] = useState(false);

  if (households.length === 0) {
    return <FirstHouseholdSetup user={user} />;
  }

  return (
    <div className="min-h-svh bg-background">
      <div className="absolute right-4 top-4">
        <SessionControls user={user} />
      </div>

      <div className="flex min-h-svh items-center justify-center">
        <div className="mx-4 w-full max-w-sm text-center">
          <span className="text-4xl">🏠</span>
          <h1 className="mt-4 font-heading text-2xl font-bold tracking-tight">
            {m.welcome_title()}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {m.welcome_description()}
          </p>

          {households.length > 0 && (
            <div className="mt-6 space-y-2">
              {households.map((household) => (
                <Button
                  key={household.id}
                  variant="outline"
                  className="w-full justify-start gap-2"
                  onClick={() =>
                    void navigate({
                      to: "/$householdId",
                      params: { householdId: household.id },
                    })
                  }
                >
                  <Home className="size-4" />
                  {household.name}
                </Button>
              ))}
            </div>
          )}

          <Button className="mt-4 w-full" onClick={() => setShowCreate(true)}>
            <Plus className="size-4" />
            {m.create_household()}
          </Button>

          <CreateHouseholdDialog
            open={showCreate}
            onOpenChange={setShowCreate}
          />
        </div>
      </div>
    </div>
  );
}

export function HouseholdSwitcher({
  current,
  households,
}: {
  current: Household;
  households: Household[];
}) {
  const navigate = useNavigate();
  const [showCreate, setShowCreate] = useState(false);
  const [editHousehold, setEditHousehold] = useState<Household | null>(null);
  const [open, setOpen] = useState(false);

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="rounded-full gap-1.5 bg-muted/60 px-3 py-1.5 text-xs font-medium hover:bg-muted"
          >
            <Home className="size-3.5" />
            {current.name}
            <ChevronDown className="size-3 text-muted-foreground" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-48 p-1">
          {households.map((household) => (
            <div
              key={household.id}
              className={`group/row flex w-full items-center rounded-lg transition-colors ${
                household.id === current.id
                  ? "bg-accent text-accent-foreground"
                  : "text-foreground hover:bg-muted"
              }`}
            >
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  void navigate({
                    to: "/$householdId",
                    params: { householdId: household.id },
                  });
                  setOpen(false);
                }}
                className={`flex flex-1 justify-start gap-2 px-2.5 py-2 text-sm ${
                  household.id === current.id ? "font-medium" : ""
                }`}
              >
                <Home className="size-3.5 shrink-0" />
                {household.name}
              </Button>
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => {
                  setEditHousehold(household);
                  setOpen(false);
                }}
                className="mr-1 text-muted-foreground opacity-0 transition-opacity hover:text-foreground group-hover/row:opacity-100"
              >
                <Pencil className="size-3" />
              </Button>
            </div>
          ))}
          <Separator className="my-1" />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setShowCreate(true);
              setOpen(false);
            }}
            className="w-full justify-start gap-2 px-2.5 py-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <Plus className="size-3.5 shrink-0" />
            {m.new_household()}
          </Button>
        </PopoverContent>
      </Popover>

      <CreateHouseholdDialog open={showCreate} onOpenChange={setShowCreate} />
      {editHousehold && (
        <EditHouseholdDialog
          open={!!editHousehold}
          onOpenChange={(open) => {
            if (!open) setEditHousehold(null);
          }}
          household={editHousehold}
        />
      )}
    </>
  );
}
