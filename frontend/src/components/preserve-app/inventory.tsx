import { useState, type FormEvent, type MouseEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";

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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { $api } from "@/lib/api/client";
import { createLocationForHousehold } from "@/lib/api/household";
import * as m from "@/paraglide/messages/_index.js";

import { HouseholdSwitcher } from "@/components/preserve-app/households";
import { SessionControls } from "@/components/preserve-app/session";
import {
  locationStyle,
  type Household,
  type Item,
  type Location,
  type User,
} from "@/components/preserve-app/shared";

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
      return;
    }

    setLocationId(value);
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

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    createItem.mutate(
      {
        body: {
          location_id: locationId,
          custom_name: customName || null,
          quantity: quantity || null,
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
                    {locations.map((location) => (
                      <SelectItem key={location.id} value={location.id}>
                        {location.name}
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
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={m.placeholder_notes()}
                rows={3}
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

function EditItemDialog({
  open,
  onOpenChange,
  item,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: Item;
}) {
  const queryClient = useQueryClient();
  const updateItem = $api.useMutation("put", "/api/item/{item_id}");

  const [customName, setCustomName] = useState(item.custom_name ?? "");
  const [quantity, setQuantity] = useState(item.quantity ?? "");
  const [quantityUnit, setQuantityUnit] = useState(item.quantity_unit ?? "");
  const [notes, setNotes] = useState(item.notes ?? "");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    updateItem.mutate(
      {
        params: { path: { item_id: item.id } },
        body: {
          custom_name: customName || null,
          quantity: quantity || null,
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
            <DialogTitle>{m.edit_item_title()}</DialogTitle>
            <DialogDescription>{m.edit_item_description()}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{m.label_name()}</Label>
              <Input
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder={m.placeholder_name()}
                autoFocus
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
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={m.placeholder_notes()}
                rows={3}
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
            <Button type="submit" disabled={updateItem.isPending}>
              {updateItem.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                m.button_save()
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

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

  const handleSubmit = (e: FormEvent) => {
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
            <Button
              type="submit"
              disabled={createLocation.isPending || !name.trim()}
            >
              {createLocation.isPending ? (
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

function EditLocationDialog({
  open,
  onOpenChange,
  location,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  location: Location;
}) {
  const queryClient = useQueryClient();
  const updateLocation = $api.useMutation(
    "put",
    "/api/location/{location_id}",
  );
  const [name, setName] = useState(location.name);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    updateLocation.mutate(
      {
        params: { path: { location_id: location.id } },
        body: { name: name.trim() },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: ["get", "/api/household/{household_id}/locations"],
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
            <DialogTitle>{m.edit_location_title()}</DialogTitle>
            <DialogDescription>
              {m.edit_location_description()}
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
            <Button
              type="submit"
              disabled={updateLocation.isPending || !name.trim()}
            >
              {updateLocation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                m.button_save()
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ItemCard({ item }: { item: Item }) {
  const queryClient = useQueryClient();
  const deleteItem = $api.useMutation("delete", "/api/item/{item_id}");
  const [showEdit, setShowEdit] = useState(false);

  const handleDelete = (e: MouseEvent<HTMLButtonElement>) => {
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
  const quantity = item.quantity
    ? `${item.quantity}${item.quantity_unit ? ` ${item.quantity_unit}` : ""}`
    : null;

  return (
    <>
      <Card
        size="sm"
        className="group relative cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
        onClick={() => setShowEdit(true)}
      >
        <div className="-mt-4 bg-gradient-to-br from-muted/80 to-muted/30 px-4 pb-3 pt-4">
          <MapPin className="size-8 text-muted-foreground/50" />
        </div>
        <CardContent>
          <h4 className="text-sm font-semibold leading-tight">{displayName}</h4>
          {quantity && (
            <Badge variant="secondary" className="mt-1.5">
              {quantity}
            </Badge>
          )}
          {item.notes && (
            <p className="mt-1 text-xs italic text-muted-foreground/70">
              {item.notes}
            </p>
          )}
        </CardContent>

        <div className="absolute right-2 top-2 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
          <Button
            variant="secondary"
            size="icon-xs"
            onClick={(e) => {
              e.stopPropagation();
              setShowEdit(true);
            }}
          >
            <Pencil className="size-3" />
          </Button>
          <Button
            variant="destructive"
            size="icon-xs"
            onClick={handleDelete}
            disabled={deleteItem.isPending}
          >
            {deleteItem.isPending ? (
              <Loader2 className="size-3 animate-spin" />
            ) : (
              <Trash2 className="size-3" />
            )}
          </Button>
        </div>
      </Card>

      <EditItemDialog
        open={showEdit}
        onOpenChange={setShowEdit}
        item={item}
      />
    </>
  );
}

function LocationSection({ location }: { location: Location }) {
  const queryClient = useQueryClient();
  const { icon: Icon, color } = locationStyle(location.name);
  const [showEdit, setShowEdit] = useState(false);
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
          onClick={() => setShowEdit(true)}
          className="text-muted-foreground opacity-0 transition-opacity hover:text-foreground group-hover/loc:opacity-100"
        >
          <Pencil className="size-4" />
        </Button>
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

      <EditLocationDialog
        open={showEdit}
        onOpenChange={setShowEdit}
        location={location}
      />
    </section>
  );
}

export function HouseholdDashboard({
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

  const hasLocations = !!locations && locations.length > 0;

  const openAdd = (locationId?: string) => {
    setAddLocationId(locationId);
    setShowAddDialog(true);
  };

  return (
    <div className="min-h-svh bg-background">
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

      <Button
        size="icon-lg"
        onClick={() => openAdd()}
        className="fixed bottom-6 right-6 size-14 rounded-full shadow-lg shadow-primary/25 transition-all hover:scale-105 hover:shadow-xl hover:shadow-primary/30 active:scale-95"
      >
        <Plus className="size-6" />
      </Button>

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
