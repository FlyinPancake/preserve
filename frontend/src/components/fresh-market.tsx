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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LocaleSelector } from "@/components/locale-selector";
import { ThemeSelector } from "@/components/theme-selector";
import { $api } from "@/lib/api/client";
import {
  beginLogin,
  fetchCurrentUser,
  readAuthErrorCode,
} from "@/lib/api/auth";
import { createLocationForHousehold } from "@/lib/api/household";
import type { components } from "@/lib/api/types.gen";
import { useHouseholdId } from "@/hooks/use-household";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronDown,
  Home,
  LogIn,
  LogOut,
  Loader2,
  MapPin,
  Plus,
  Refrigerator,
  Search,
  Snowflake,
  Trash2,
  User2,
  UtensilsCrossed,
} from "lucide-react";
import { useEffect, useState } from "react";
import * as m from "@/paraglide/messages/_index.js";

type Household = components["schemas"]["Household"];
type Location = components["schemas"]["Location"];
type Item = components["schemas"]["Item"];
type User = components["schemas"]["User"];

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  oidc_login_failed: "Login failed. Please try again.",
  oidc_discovery_failed: "The local auth provider is unavailable.",
  missing_login_cookie: "The login attempt expired. Please try again.",
  invalid_login_cookie: "The login attempt was invalid. Please try again.",
};

// --- Icon/color helpers per location name ---

function locationStyle(name: string) {
  const n = name.toLowerCase();
  if (n.includes("fridge") || n.includes("refrigerator"))
    return { icon: Refrigerator, color: "bg-sky-500" };
  if (n.includes("freez")) return { icon: Snowflake, color: "bg-indigo-500" };
  return { icon: UtensilsCrossed, color: "bg-amber-500" };
}

function displayUserName(user: User) {
  return user.name ?? user.username ?? "Signed in";
}

function SessionControls({ user }: { user?: User }) {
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

function AuthRequiredScreen({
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

// --- Household Picker (shown when no household is selected) ---

function HouseholdPicker({
  households,
  user,
}: {
  households: Household[];
  user: User;
}) {
  const { setHouseholdId } = useHouseholdId();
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

          {households && households.length > 0 && (
            <div className="mt-6 space-y-2">
              {households.map((h) => (
                <Button
                  key={h.id}
                  variant="outline"
                  className="w-full justify-start gap-2"
                  onClick={() => setHouseholdId(h.id)}
                >
                  <Home className="size-4" />
                  {h.name}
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

// --- Create Household Dialog ---

function HouseholdCreationForm({
  onCreated,
  submitLabel = m.button_create(),
}: {
  onCreated?: () => void;
  submitLabel?: string;
}) {
  const queryClient = useQueryClient();
  const { setHouseholdId } = useHouseholdId();
  const createHousehold = $api.useMutation("post", "/api/household");
  const [name, setName] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    createHousehold.mutate(
      { body: { name: name.trim() } },
      {
        onSuccess: (data) => {
          queryClient.invalidateQueries({
            queryKey: ["get", "/api/household"],
          });
          setHouseholdId(data.id);
          onCreated?.();
        },
      },
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label>{m.label_name()}</Label>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={m.household_name_placeholder()}
          autoFocus
        />
      </div>

      <div className="flex gap-2">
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

function NamePromptDialog({ user }: { user: User }) {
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

  const handleSubmit = (e: React.FormEvent) => {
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

// --- Household Switcher (in header) ---

function HouseholdSwitcher({
  current,
  households,
}: {
  current: Household;
  households: Household[];
}) {
  const { setHouseholdId } = useHouseholdId();
  const [showCreate, setShowCreate] = useState(false);
  const [open, setOpen] = useState(false);

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-3 py-1.5 text-xs font-medium transition-colors hover:bg-muted"
          >
            <Home className="size-3.5" />
            {current.name}
            <ChevronDown className="size-3 text-muted-foreground" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-48 p-1">
          {households?.map((h) => (
            <button
              key={h.id}
              type="button"
              onClick={() => {
                setHouseholdId(h.id);
                setOpen(false);
              }}
              className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors ${
                h.id === current.id
                  ? "bg-accent text-accent-foreground font-medium"
                  : "text-foreground hover:bg-muted"
              }`}
            >
              <Home className="size-3.5 shrink-0" />
              {h.name}
            </button>
          ))}
          <div className="my-1 h-px bg-border" />
          <button
            type="button"
            onClick={() => {
              setShowCreate(true);
              setOpen(false);
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Plus className="size-3.5 shrink-0" />
            {m.new_household()}
          </button>
        </PopoverContent>
      </Popover>

      <CreateHouseholdDialog open={showCreate} onOpenChange={setShowCreate} />
    </>
  );
}

// --- Add Item Dialog ---

function AddItemDialog({
  open,
  onOpenChange,
  householdId,
  locations,
  defaultLocationId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  householdId: string;
  locations: Location[];
  defaultLocationId?: string;
}) {
  const queryClient = useQueryClient();
  const createItem = $api.useMutation("post", "/api/item");
  const createLocation = useMutation({
    mutationFn: (name: string) => createLocationForHousehold(householdId, name),
  });

  const [creatingLocation, setCreatingLocation] = useState(false);
  const [newLocationName, setNewLocationName] = useState("");
  const [locationId, setLocationId] = useState(
    defaultLocationId ?? locations[0]?.id ?? "",
  );
  const [customName, setCustomName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [quantityUnit, setQuantityUnit] = useState("");
  const [notes, setNotes] = useState("");

  const handleLocationChange = (value: string) => {
    if (value === "__new__") {
      setCreatingLocation(true);
    } else {
      setLocationId(value);
    }
  };

  const handleCreateLocation = () => {
    if (!newLocationName.trim()) return;
    createLocation.mutate(newLocationName.trim(), {
      onSuccess: (data) => {
        queryClient.invalidateQueries({
          queryKey: ["get", "/api/household/{household_id}/locations"],
        });
        setLocationId(data.id);
        setCreatingLocation(false);
        setNewLocationName("");
      },
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createItem.mutate(
      {
        body: {
          location_id: locationId,
          custom_name: customName || null,
          quantity: quantity || "1",
          quantity_unit: quantityUnit || null,
          notes: notes || null,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: ["get", "/api/location/{location_id}/items"],
          });
          onOpenChange(false);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{m.add_item_title()}</DialogTitle>
            <DialogDescription>{m.add_item_description()}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{m.label_location()}</Label>
              {creatingLocation ? (
                <div className="flex gap-2">
                  <Input
                    value={newLocationName}
                    onChange={(e) => setNewLocationName(e.target.value)}
                    placeholder={m.new_location_placeholder()}
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === "Escape") setCreatingLocation(false);
                    }}
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleCreateLocation}
                    disabled={
                      createLocation.isPending || !newLocationName.trim()
                    }
                  >
                    {createLocation.isPending ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      m.button_add()
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setCreatingLocation(false)}
                  >
                    {m.button_cancel()}
                  </Button>
                </div>
              ) : (
                <Select value={locationId} onValueChange={handleLocationChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={m.select_location()} />
                  </SelectTrigger>
                  <SelectContent>
                    {locations.map((loc) => (
                      <SelectItem key={loc.id} value={loc.id}>
                        {loc.name}
                      </SelectItem>
                    ))}
                    <SelectSeparator />
                    <SelectItem value="__new__">{m.new_location()}</SelectItem>
                  </SelectContent>
                </Select>
              )}
            </div>

            <div className="space-y-2">
              <Label>{m.label_name()}</Label>
              <Input
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder={m.placeholder_name()}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>{m.label_quantity()}</Label>
                <Input
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder={m.placeholder_quantity()}
                />
              </div>
              <div className="space-y-2">
                <Label>{m.label_unit()}</Label>
                <Input
                  value={quantityUnit}
                  onChange={(e) => setQuantityUnit(e.target.value)}
                  placeholder={m.placeholder_unit()}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>{m.label_notes()}</Label>
              <Input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={m.placeholder_notes()}
              />
            </div>
          </div>

          <DialogFooter className="mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {m.button_cancel()}
            </Button>
            <Button type="submit" disabled={createItem.isPending}>
              {createItem.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                m.add_item_button()
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// --- Add Location Dialog (when household has no locations yet) ---

function AddLocationDialog({
  open,
  onOpenChange,
  householdId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  householdId: string;
}) {
  const queryClient = useQueryClient();
  const createLocation = useMutation({
    mutationFn: (name: string) => createLocationForHousehold(householdId, name),
  });
  const [name, setName] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    createLocation.mutate(name.trim(), {
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: ["get", "/api/household/{household_id}/locations"],
        });
        onOpenChange(false);
      },
    });
  };

  const isPending = createLocation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{m.create_location_title()}</DialogTitle>
            <DialogDescription>
              {m.create_location_description()}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label>{m.label_name()}</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={m.location_name_placeholder()}
              autoFocus
            />
          </div>

          <DialogFooter className="mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {m.button_cancel()}
            </Button>
            <Button type="submit" disabled={isPending || !name.trim()}>
              {isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                m.button_create()
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// --- Item Card ---

function ItemCard({ item }: { item: Item }) {
  const queryClient = useQueryClient();
  const deleteItem = $api.useMutation("delete", "/api/item/{item_id}");

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    deleteItem.mutate(
      { params: { path: { item_id: item.id } } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: ["get", "/api/location/{location_id}/items"],
          });
        },
      },
    );
  };

  const displayName = item.custom_name ?? m.unnamed_item();
  const qty = item.quantity
    ? `${item.quantity}${item.quantity_unit ? ` ${item.quantity_unit}` : ""}`
    : null;

  return (
    <Card
      size="sm"
      className="group relative transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
    >
      <div className="bg-gradient-to-br from-muted/80 to-muted/30 px-4 pb-3 pt-4">
        <MapPin className="size-8 text-muted-foreground/50" />
      </div>
      <CardContent>
        <h4 className="text-sm font-semibold leading-tight">{displayName}</h4>
        {qty && (
          <Badge variant="secondary" className="mt-1.5">
            {qty}
          </Badge>
        )}
        {item.notes && (
          <p className="mt-1 text-xs italic text-muted-foreground/70">
            {item.notes}
          </p>
        )}
      </CardContent>

      <Button
        variant="destructive"
        size="icon-xs"
        onClick={handleDelete}
        disabled={deleteItem.isPending}
        className="absolute right-2 top-2 opacity-0 transition-opacity group-hover:opacity-100"
      >
        {deleteItem.isPending ? (
          <Loader2 className="size-3 animate-spin" />
        ) : (
          <Trash2 className="size-3" />
        )}
      </Button>
    </Card>
  );
}

// --- Location Section ---

function LocationSection({ location }: { location: Location }) {
  const queryClient = useQueryClient();
  const { icon: Icon, color } = locationStyle(location.name);
  const deleteLocation = $api.useMutation(
    "delete",
    "/api/location/{location_id}",
  );

  const { data: items, isLoading } = $api.useQuery(
    "get",
    "/api/location/{location_id}/items",
    {
      params: { path: { location_id: location.id } },
    },
  );

  const handleDelete = () => {
    deleteLocation.mutate(
      { params: { path: { location_id: location.id } } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: ["get", "/api/household/{household_id}/locations"],
          });
        },
      },
    );
  };

  return (
    <section className="mb-10">
      <div className="group/loc mb-4 flex items-center gap-3">
        <div
          className={`flex size-9 items-center justify-center rounded-xl ${color}`}
        >
          <Icon className="size-4.5 text-white" />
        </div>
        <div className="flex-1">
          <h3 className="font-heading text-lg font-bold">{location.name}</h3>
          <p className="text-xs text-muted-foreground">
            {isLoading
              ? m.loading()
              : m.item_count({ count: items?.length ?? 0 })}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={handleDelete}
          disabled={deleteLocation.isPending}
          className="text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover/loc:opacity-100"
        >
          {deleteLocation.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Trash2 className="size-4" />
          )}
        </Button>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          {m.loading_items()}
        </div>
      ) : items && items.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
          {items.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <p className="py-6 text-center text-sm text-muted-foreground/60">
          {m.no_items_yet()}
        </p>
      )}
    </section>
  );
}

// --- Household Dashboard (main view when a household is selected) ---

function HouseholdDashboard({
  household,
  households,
  user,
}: {
  household: Household;
  households: Household[];
  user: User;
}) {
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [addLocationId, setAddLocationId] = useState<string | undefined>();
  const [search, setSearch] = useState("");

  const { data: locations, isLoading: locationsLoading } = $api.useQuery(
    "get",
    "/api/household/{household_id}/locations",
    { params: { path: { household_id: household.id } } },
  );

  const hasLocations = locations && locations.length > 0;

  const openAdd = (locationId?: string) => {
    setAddLocationId(locationId);
    setShowAddDialog(true);
  };

  return (
    <div className="min-h-svh bg-background">
      {/* Header */}
      <header className="relative overflow-hidden bg-primary/5 pb-8 dark:bg-primary/10">
        <div className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-primary/5 dark:bg-primary/10" />
        <div className="pointer-events-none absolute -left-8 top-12 size-32 rounded-full bg-accent/5 dark:bg-accent/10" />

        <div className="relative mx-auto max-w-5xl px-6 pt-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="text-2xl">🏪</span>
              <h1 className="font-heading text-xl font-bold tracking-tight">
                {m.app_name()}
              </h1>
            </div>
            <div className="flex items-center gap-2">
              <HouseholdSwitcher current={household} households={households} />
              <SessionControls user={user} />
            </div>
          </div>

          <div className="mt-8">
            <h2 className="font-heading text-3xl font-bold tracking-tight">
              {household.name}
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {locationsLoading
                ? m.loading()
                : m.location_count({ count: locations?.length ?? 0 })}
            </p>
          </div>

          {/* Search bar */}
          <div className="relative mt-5 max-w-md">
            <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={m.search_placeholder()}
              className="h-11 rounded-2xl pl-10 shadow-sm"
            />
          </div>
        </div>

        {/* Wave divider */}
        <svg
          className="absolute -bottom-px left-0 w-full text-background"
          viewBox="0 0 1440 40"
          preserveAspectRatio="none"
        >
          <path
            fill="currentColor"
            d="M0,20 C240,40 480,0 720,20 C960,40 1200,0 1440,20 L1440,40 L0,40 Z"
          />
        </svg>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">
        {locationsLoading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
            <Loader2 className="size-5 animate-spin" />
            {m.loading_locations()}
          </div>
        ) : hasLocations ? (
          locations.map((location) => (
            <LocationSection key={location.id} location={location} />
          ))
        ) : (
          <div className="py-16 text-center">
            <p className="text-muted-foreground">{m.no_locations_yet()}</p>
          </div>
        )}
      </main>

      {/* Floating add button */}
      <Button
        size="icon-lg"
        onClick={() => openAdd()}
        className="fixed bottom-6 right-6 size-14 rounded-full shadow-lg shadow-primary/25 transition-all hover:scale-105 hover:shadow-xl hover:shadow-primary/30 active:scale-95"
      >
        <Plus className="size-6" />
      </Button>

      {/* Dialogs */}
      {hasLocations ? (
        <AddItemDialog
          open={showAddDialog}
          onOpenChange={setShowAddDialog}
          householdId={household.id}
          locations={locations}
          defaultLocationId={addLocationId}
        />
      ) : (
        <AddLocationDialog
          open={showAddDialog}
          onOpenChange={setShowAddDialog}
          householdId={household.id}
        />
      )}
    </div>
  );
}

// --- Root Component ---

export function FreshMarket() {
  const { householdId, setHouseholdId } = useHouseholdId();
  const authErrorCode = readAuthErrorCode();
  const currentUserQuery = useQuery({
    queryKey: ["auth", "me"],
    queryFn: fetchCurrentUser,
    retry: false,
  });
  const householdsQuery = $api.useQuery("get", "/api/household", undefined, {
    enabled: !!currentUserQuery.data,
  });

  useEffect(() => {
    if (!householdId || !householdsQuery.data) return;
    if (
      !householdsQuery.data.some((household) => household.id === householdId)
    ) {
      setHouseholdId(null);
    }
  }, [householdId, householdsQuery.data, setHouseholdId]);

  if (currentUserQuery.isLoading) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-background">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (currentUserQuery.error) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-background px-4">
        <Card className="w-full max-w-md">
          <CardContent className="space-y-4 p-6 text-center">
            <h1 className="font-heading text-xl font-semibold">
              Unable to load session
            </h1>
            <p className="text-sm text-muted-foreground">
              The frontend could not determine whether you are signed in.
            </p>
            <Button onClick={() => currentUserQuery.refetch()}>
              Try again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const currentUser = currentUserQuery.data;

  if (!currentUser) {
    return <AuthRequiredScreen authErrorCode={authErrorCode} />;
  }

  if (householdsQuery.isLoading) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-background">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (householdsQuery.error) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-background px-4">
        <Card className="w-full max-w-md">
          <CardContent className="space-y-4 p-6 text-center">
            <h1 className="font-heading text-xl font-semibold">
              Unable to load households
            </h1>
            <p className="text-sm text-muted-foreground">
              Your session is active, but the household list could not be
              loaded.
            </p>
            <div className="flex justify-center gap-2">
              <Button
                variant="outline"
                onClick={() => householdsQuery.refetch()}
              >
                Try again
              </Button>
              <form method="post" action="/auth/logout">
                <Button type="submit">Sign out</Button>
              </form>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const households = householdsQuery.data ?? [];
  const household = householdId
    ? households.find((candidate) => candidate.id === householdId)
    : null;

  if (!household) {
    return (
      <>
        <NamePromptDialog user={currentUser} />
        <HouseholdPicker households={households} user={currentUser} />
      </>
    );
  }

  return (
    <>
      <NamePromptDialog user={currentUser} />
      <HouseholdDashboard
        household={household}
        households={households}
        user={currentUser}
      />
    </>
  );
}
