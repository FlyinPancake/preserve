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
import type { components } from "@/lib/api/types.gen";
import { useHouseholdId } from "@/hooks/use-household";
import { useQueryClient } from "@tanstack/react-query";
import {
  ChevronDown,
  Home,
  Loader2,
  MapPin,
  Plus,
  Refrigerator,
  Search,
  Snowflake,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import { useState } from "react";
import * as m from "@/paraglide/messages/_index.js";

type Household = components["schemas"]["Household"];
type Location = components["schemas"]["Location"];
type Item = components["schemas"]["Item"];

// --- Icon/color helpers per location name ---

function locationStyle(name: string) {
  const n = name.toLowerCase();
  if (n.includes("fridge") || n.includes("refrigerator"))
    return { icon: Refrigerator, color: "bg-sky-500" };
  if (n.includes("freez"))
    return { icon: Snowflake, color: "bg-indigo-500" };
  return { icon: UtensilsCrossed, color: "bg-amber-500" };
}

// --- Household Picker (shown when no household is selected) ---

function HouseholdPicker() {
  const { setHouseholdId } = useHouseholdId();
  const { data: households, isLoading } = $api.useQuery("get", "/api/household");
  const [showCreate, setShowCreate] = useState(false);

  if (isLoading) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-background">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="flex min-h-svh items-center justify-center bg-background">
      <div className="mx-4 w-full max-w-sm text-center">
        <span className="text-4xl">🏠</span>
        <h1 className="mt-4 font-heading text-2xl font-bold tracking-tight">{m.welcome_title()}</h1>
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

        <CreateHouseholdDialog open={showCreate} onOpenChange={setShowCreate} />
      </div>
    </div>
  );
}

// --- Create Household Dialog ---

function CreateHouseholdDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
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
          queryClient.invalidateQueries({ queryKey: ["get", "/api/household"] });
          setHouseholdId(data.id);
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
            <DialogTitle>{m.create_household_title()}</DialogTitle>
            <DialogDescription>
              {m.create_household_description()}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label>{m.label_name()}</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={m.household_name_placeholder()}
              autoFocus
            />
          </div>

          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {m.button_cancel()}
            </Button>
            <Button type="submit" disabled={createHousehold.isPending || !name.trim()}>
              {createHousehold.isPending ? <Loader2 className="size-4 animate-spin" /> : m.button_create()}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// --- Household Switcher (in header) ---

function HouseholdSwitcher({ current }: { current: Household }) {
  const { setHouseholdId } = useHouseholdId();
  const { data: households } = $api.useQuery("get", "/api/household");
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
              onClick={() => { setHouseholdId(h.id); setOpen(false); }}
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
            onClick={() => { setShowCreate(true); setOpen(false); }}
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
  const createLocation = $api.useMutation("post", "/api/location");
  const linkLocation = $api.useMutation("post", "/api/household/{household_id}/locations/{location_id}");

  const [creatingLocation, setCreatingLocation] = useState(false);
  const [newLocationName, setNewLocationName] = useState("");
  const [locationId, setLocationId] = useState(defaultLocationId ?? locations[0]?.id ?? "");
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
    createLocation.mutate(
      { body: { name: newLocationName.trim() } },
      {
        onSuccess: (data) => {
          linkLocation.mutate(
            { params: { path: { household_id: householdId, location_id: data.id } } },
            {
              onSuccess: () => {
                queryClient.invalidateQueries({ queryKey: ["get", "/api/household/{household_id}/locations"] });
                setLocationId(data.id);
                setCreatingLocation(false);
                setNewLocationName("");
              },
            },
          );
        },
      },
    );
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
          queryClient.invalidateQueries({ queryKey: ["get", "/api/location/{location_id}/items"] });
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
                    onKeyDown={(e) => { if (e.key === "Escape") setCreatingLocation(false); }}
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleCreateLocation}
                    disabled={createLocation.isPending || linkLocation.isPending || !newLocationName.trim()}
                  >
                    {(createLocation.isPending || linkLocation.isPending) ? <Loader2 className="size-4 animate-spin" /> : m.button_add()}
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
                      <SelectItem key={loc.id} value={loc.id}>{loc.name}</SelectItem>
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
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {m.button_cancel()}
            </Button>
            <Button type="submit" disabled={createItem.isPending}>
              {createItem.isPending ? <Loader2 className="size-4 animate-spin" /> : m.add_item_button()}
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
  const createLocation = $api.useMutation("post", "/api/location");
  const linkLocation = $api.useMutation("post", "/api/household/{household_id}/locations/{location_id}");
  const [name, setName] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    createLocation.mutate(
      { body: { name: name.trim() } },
      {
        onSuccess: (data) => {
          linkLocation.mutate(
            { params: { path: { household_id: householdId, location_id: data.id } } },
            {
              onSuccess: () => {
                queryClient.invalidateQueries({ queryKey: ["get", "/api/household/{household_id}/locations"] });
                onOpenChange(false);
              },
            },
          );
        },
      },
    );
  };

  const isPending = createLocation.isPending || linkLocation.isPending;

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
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {m.button_cancel()}
            </Button>
            <Button type="submit" disabled={isPending || !name.trim()}>
              {isPending ? <Loader2 className="size-4 animate-spin" /> : m.button_create()}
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
          queryClient.invalidateQueries({ queryKey: ["get", "/api/location/{location_id}/items"] });
        },
      },
    );
  };

  const displayName = item.custom_name ?? m.unnamed_item();
  const qty = item.quantity
    ? `${item.quantity}${item.quantity_unit ? ` ${item.quantity_unit}` : ""}`
    : null;

  return (
    <Card size="sm" className="group relative transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
      <div className="bg-gradient-to-br from-muted/80 to-muted/30 px-4 pb-3 pt-4">
        <MapPin className="size-8 text-muted-foreground/50" />
      </div>
      <CardContent>
        <h4 className="text-sm font-semibold leading-tight">{displayName}</h4>
        {qty && <Badge variant="secondary" className="mt-1.5">{qty}</Badge>}
        {item.notes && <p className="mt-1 text-xs italic text-muted-foreground/70">{item.notes}</p>}
      </CardContent>

      <Button
        variant="destructive"
        size="icon-xs"
        onClick={handleDelete}
        disabled={deleteItem.isPending}
        className="absolute right-2 top-2 opacity-0 transition-opacity group-hover:opacity-100"
      >
        {deleteItem.isPending ? <Loader2 className="size-3 animate-spin" /> : <Trash2 className="size-3" />}
      </Button>
    </Card>
  );
}

// --- Location Section ---

function LocationSection({ location }: { location: Location }) {
  const queryClient = useQueryClient();
  const { icon: Icon, color } = locationStyle(location.name);
  const deleteLocation = $api.useMutation("delete", "/api/location/{location_id}");

  const { data: items, isLoading } = $api.useQuery("get", "/api/location/{location_id}/items", {
    params: { path: { location_id: location.id } },
  });

  const handleDelete = () => {
    deleteLocation.mutate(
      { params: { path: { location_id: location.id } } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["get", "/api/household/{household_id}/locations"] });
        },
      },
    );
  };

  return (
    <section className="mb-10">
      <div className="group/loc mb-4 flex items-center gap-3">
        <div className={`flex size-9 items-center justify-center rounded-xl ${color}`}>
          <Icon className="size-4.5 text-white" />
        </div>
        <div className="flex-1">
          <h3 className="font-heading text-lg font-bold">{location.name}</h3>
          <p className="text-xs text-muted-foreground">
            {isLoading ? m.loading() : m.item_count({ count: items?.length ?? 0 })}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={handleDelete}
          disabled={deleteLocation.isPending}
          className="text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover/loc:opacity-100"
        >
          {deleteLocation.isPending ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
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

function HouseholdDashboard({ household }: { household: Household }) {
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
              <h1 className="font-heading text-xl font-bold tracking-tight">{m.app_name()}</h1>
            </div>
            <div className="flex items-center gap-2">
              <HouseholdSwitcher current={household} />
              <LocaleSelector />
              <ThemeSelector />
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
  const { householdId } = useHouseholdId();

  const { data: household, isLoading, error } = $api.useQuery(
    "get",
    "/api/household/{household_id}",
    { params: { path: { household_id: householdId! } } },
    { enabled: !!householdId },
  );

  // No household selected or stored ID is invalid → show picker
  if (!householdId || error) {
    return <HouseholdPicker />;
  }

  if (isLoading || !household) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-background">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return <HouseholdDashboard household={household} />;
}
