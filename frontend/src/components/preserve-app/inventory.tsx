import { useState } from "react";
import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Loader2,
  MapPin,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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
import { ColorPickerPopover } from "@/components/ui/color-picker";
import { Icon, IconPicker } from "@/components/ui/icon-picker";
import { SessionControls } from "@/components/preserve-app/session";
import {
  DEFAULT_COLOR,
  DEFAULT_ICON,
  locationColor,
  locationIconName,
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

  const form = useForm({
    defaultValues: {
      locationId: defaultLocationId ?? locations[0]?.id ?? "",
      customName: "",
      quantity: "",
      quantityUnit: "",
      notes: "",
    },
    onSubmit: ({ value }) => {
      createItem.mutate(
        {
          body: {
            location_id: value.locationId,
            custom_name: value.customName || null,
            quantity: value.quantity || null,
            quantity_unit: value.quantityUnit || null,
            notes: value.notes || null,
          },
        },
        {
          onSuccess: () => {
            void queryClient.invalidateQueries({
              queryKey: ["get", "/api/location/{location_id}/items"],
            });
            form.reset();
            onOpenChange(false);
          },
        },
      );
    },
  });

  const handleLocationChange = (value: string) => {
    if (value === "__new__") {
      setCreatingLocation(true);
      return;
    }
    form.setFieldValue("locationId", value);
  };

  const handleCreateLocation = () => {
    if (!newLocationName.trim()) return;

    createLocation.mutate(newLocationName.trim(), {
      onSuccess: (data) => {
        void queryClient.invalidateQueries({
          queryKey: ["get", "/api/household/{household_id}/locations"],
        });
        form.setFieldValue("locationId", data.id);
        setCreatingLocation(false);
        setNewLocationName("");
      },
    });
  };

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
                <form.Field name="locationId">
                  {(field) => (
                    <Select
                      value={field.state.value}
                      onValueChange={handleLocationChange}
                    >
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
                        <SelectItem value="__new__">
                          {m.new_location()}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                </form.Field>
              )}
            </div>

            <form.Field name="customName">
              {(field) => (
                <div className="space-y-2">
                  <Label>{m.label_name()}</Label>
                  <Input
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    placeholder={m.placeholder_name()}
                  />
                </div>
              )}
            </form.Field>

            <div className="grid grid-cols-2 gap-3">
              <form.Field name="quantity">
                {(field) => (
                  <div className="space-y-2">
                    <Label>{m.label_quantity()}</Label>
                    <Input
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                      onBlur={field.handleBlur}
                      placeholder={m.placeholder_quantity()}
                    />
                  </div>
                )}
              </form.Field>
              <form.Field name="quantityUnit">
                {(field) => (
                  <div className="space-y-2">
                    <Label>{m.label_unit()}</Label>
                    <Input
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                      onBlur={field.handleBlur}
                      placeholder={m.placeholder_unit()}
                    />
                  </div>
                )}
              </form.Field>
            </div>

            <form.Field name="notes">
              {(field) => (
                <div className="space-y-2">
                  <Label>{m.label_notes()}</Label>
                  <Textarea
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    placeholder={m.placeholder_notes()}
                    rows={3}
                  />
                </div>
              )}
            </form.Field>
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
  const deleteItem = $api.useMutation("delete", "/api/item/{item_id}");
  const [showDelete, setShowDelete] = useState(false);

  const handleDelete = () => {
    deleteItem.mutate(
      { params: { path: { item_id: item.id } } },
      {
        onSuccess: () => {
          void queryClient.invalidateQueries({
            queryKey: ["get", "/api/location/{location_id}/items"],
          });
          setShowDelete(false);
          onOpenChange(false);
        },
      },
    );
  };

  const form = useForm({
    defaultValues: {
      customName: item.custom_name ?? "",
      quantity: item.quantity ?? "",
      quantityUnit: item.quantity_unit ?? "",
      notes: item.notes ?? "",
    },
    onSubmit: ({ value }) => {
      updateItem.mutate(
        {
          params: { path: { item_id: item.id } },
          body: {
            custom_name: value.customName || null,
            quantity: value.quantity || null,
            quantity_unit: value.quantityUnit || null,
            notes: value.notes || null,
          },
        },
        {
          onSuccess: () => {
            void queryClient.invalidateQueries({
              queryKey: ["get", "/api/location/{location_id}/items"],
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
            <DialogTitle>{m.edit_item_title()}</DialogTitle>
            <DialogDescription>{m.edit_item_description()}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <form.Field name="customName">
              {(field) => (
                <div className="space-y-2">
                  <Label>{m.label_name()}</Label>
                  <Input
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    placeholder={m.placeholder_name()}
                  />
                </div>
              )}
            </form.Field>

            <div className="grid grid-cols-2 gap-3">
              <form.Field name="quantity">
                {(field) => (
                  <div className="space-y-2">
                    <Label>{m.label_quantity()}</Label>
                    <Input
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                      onBlur={field.handleBlur}
                      placeholder={m.placeholder_quantity()}
                    />
                  </div>
                )}
              </form.Field>
              <form.Field name="quantityUnit">
                {(field) => (
                  <div className="space-y-2">
                    <Label>{m.label_unit()}</Label>
                    <Input
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                      onBlur={field.handleBlur}
                      placeholder={m.placeholder_unit()}
                    />
                  </div>
                )}
              </form.Field>
            </div>

            <form.Field name="notes">
              {(field) => (
                <div className="space-y-2">
                  <Label>{m.label_notes()}</Label>
                  <Textarea
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    placeholder={m.placeholder_notes()}
                    rows={3}
                  />
                </div>
              )}
            </form.Field>
          </div>

          <div className="mt-6 flex flex-col gap-3">
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => onOpenChange(false)}
              >
                {m.button_cancel()}
              </Button>
              <Button
                type="submit"
                className="flex-1"
                disabled={updateItem.isPending}
              >
                {updateItem.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  m.button_save()
                )}
              </Button>
            </div>
            <Button
              type="button"
              variant="destructive"
              onClick={() => setShowDelete(true)}
            >
              <Trash2 className="size-4" />
              {m.button_delete()}
            </Button>
          </div>
        </form>

        <DeleteConfirmDialog
          open={showDelete}
          onOpenChange={setShowDelete}
          title={m.delete_item_title()}
          description={m.delete_item_description({
            name: item.custom_name ?? m.unnamed_item(),
          })}
          onConfirm={handleDelete}
          isPending={deleteItem.isPending}
        />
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
    mutationFn: ({
      name,
      color,
      iconName,
    }: {
      name: string;
      color: string | null;
      iconName: string | null;
    }) => createLocationForHousehold(householdId, name, color, iconName),
  });

  const form = useForm({
    defaultValues: {
      name: "",
      color: DEFAULT_COLOR,
      iconName: DEFAULT_ICON,
    },
    onSubmit: ({ value }) => {
      if (!value.name.trim()) return;

      createLocation.mutate(
        {
          name: value.name.trim(),
          color: value.color || null,
          iconName: value.iconName || null,
        },
        {
          onSuccess: () => {
            void queryClient.invalidateQueries({
              queryKey: ["get", "/api/household/{household_id}/locations"],
            });
            form.reset();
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
            <DialogTitle>{m.create_location_title()}</DialogTitle>
            <DialogDescription>
              {m.create_location_description()}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <form.Field name="name">
              {(field) => (
                <div className="space-y-2">
                  <Label>{m.label_name()}</Label>
                  <Input
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    placeholder={m.location_name_placeholder()}
                  />
                </div>
              )}
            </form.Field>

            <div className="flex gap-3">
              <form.Field name="color">
                {(field) => (
                  <div className="space-y-2">
                    <Label>{m.label_color()}</Label>
                    <ColorPickerPopover
                      color={field.state.value}
                      onChange={field.handleChange}
                    />
                  </div>
                )}
              </form.Field>
              <form.Field name="iconName">
                {(field) => (
                  <div className="space-y-2">
                    <Label>{m.label_icon()}</Label>
                    <IconPicker
                      value={field.state.value}
                      onValueChange={field.handleChange}
                    />
                  </div>
                )}
              </form.Field>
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
            <form.Subscribe selector={(state) => state.values.name}>
              {(name) => (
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
              )}
            </form.Subscribe>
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
  const updateLocation = $api.useMutation("put", "/api/location/{location_id}");
  const deleteLocation = $api.useMutation("delete", "/api/location/{location_id}");
  const [showDelete, setShowDelete] = useState(false);

  const handleDelete = () => {
    deleteLocation.mutate(
      { params: { path: { location_id: location.id } } },
      {
        onSuccess: () => {
          void queryClient.invalidateQueries({
            queryKey: ["get", "/api/household/{household_id}/locations"],
          });
          setShowDelete(false);
          onOpenChange(false);
        },
      },
    );
  };

  const form = useForm({
    defaultValues: {
      name: location.name,
      color: locationColor(location),
      iconName: locationIconName(location),
    },
    onSubmit: ({ value }) => {
      if (!value.name.trim()) return;

      updateLocation.mutate(
        {
          params: { path: { location_id: location.id } },
          body: {
            name: value.name.trim(),
            color: value.color || null,
            icon_name: value.iconName || null,
          },
        },
        {
          onSuccess: () => {
            void queryClient.invalidateQueries({
              queryKey: ["get", "/api/household/{household_id}/locations"],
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
            <DialogTitle>{m.edit_location_title()}</DialogTitle>
            <DialogDescription>
              {m.edit_location_description()}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <form.Field name="name">
              {(field) => (
                <div className="space-y-2">
                  <Label>{m.label_name()}</Label>
                  <Input
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    placeholder={m.location_name_placeholder()}
                  />
                </div>
              )}
            </form.Field>

            <div className="flex gap-3">
              <form.Field name="color">
                {(field) => (
                  <div className="space-y-2">
                    <Label>{m.label_color()}</Label>
                    <ColorPickerPopover
                      color={field.state.value}
                      onChange={field.handleChange}
                    />
                  </div>
                )}
              </form.Field>
              <form.Field name="iconName">
                {(field) => (
                  <div className="space-y-2">
                    <Label>{m.label_icon()}</Label>
                    <IconPicker
                      value={field.state.value}
                      onValueChange={field.handleChange}
                    />
                  </div>
                )}
              </form.Field>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3">
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => onOpenChange(false)}
              >
                {m.button_cancel()}
              </Button>
              <form.Subscribe selector={(state) => state.values.name}>
                {(name) => (
                  <Button
                    type="submit"
                    className="flex-1"
                    disabled={updateLocation.isPending || !name.trim()}
                  >
                    {updateLocation.isPending ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      m.button_save()
                    )}
                  </Button>
                )}
              </form.Subscribe>
            </div>
            <Button
              type="button"
              variant="destructive"
              onClick={() => setShowDelete(true)}
            >
              <Trash2 className="size-4" />
              {m.button_delete()}
            </Button>
          </div>
        </form>

        <DeleteConfirmDialog
          open={showDelete}
          onOpenChange={setShowDelete}
          title={m.delete_location_title()}
          description={m.delete_location_description({ name: location.name })}
          onConfirm={handleDelete}
          isPending={deleteLocation.isPending}
        />
      </DialogContent>
    </Dialog>
  );
}

function DeleteConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  onConfirm,
  isPending,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  onConfirm: () => void;
  isPending: boolean;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{m.button_cancel()}</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={onConfirm}
            disabled={isPending}
            className="bg-destructive/10 text-destructive hover:bg-destructive/20"
          >
            {isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              m.button_delete()
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function ItemCard({
  item,
  locationColor,
}: {
  item: Item;
  locationColor: string;
}) {
  const [showEdit, setShowEdit] = useState(false);

  const displayName = item.custom_name ?? m.unnamed_item();
  const quantity = item.quantity
    ? `${item.quantity}${item.quantity_unit ? ` ${item.quantity_unit}` : ""}`
    : null;

  return (
    <>
      <Card
        size="sm"
        className="cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
        onClick={() => setShowEdit(true)}
      >
        <div
          className="-mt-4 px-4 pb-3 pt-4"
          style={{ background: `linear-gradient(to bottom right, ${locationColor}1a, ${locationColor}0d)` }}
        >
          <Package className="size-7 opacity-30" />
        </div>
        <CardContent>
          <h4 className="text-sm font-semibold leading-tight">{displayName}</h4>
          {quantity && (
            <Badge variant="secondary" className="mt-1.5">
              {quantity}
            </Badge>
          )}
          {item.notes && (
            <p className="mt-1.5 line-clamp-2 text-xs text-muted-foreground/70">
              {item.notes}
            </p>
          )}
        </CardContent>
      </Card>

      <EditItemDialog open={showEdit} onOpenChange={setShowEdit} item={item} />
    </>
  );
}

function LocationSection({
  location,
  onAddItem,
  searchQuery,
}: {
  location: Location;
  onAddItem: (locationId: string) => void;
  searchQuery: string;
}) {
  const iconName = locationIconName(location);
  const color = locationColor(location);
  const [showEdit, setShowEdit] = useState(false);

  const { data: items, isLoading } = $api.useQuery(
    "get",
    "/api/location/{location_id}/items",
    { params: { path: { location_id: location.id } } },
    { refetchInterval: 30_000 },
  );

  const query = searchQuery.toLowerCase();
  const filteredItems = query
    ? items?.filter(
        (item) =>
          item.custom_name?.toLowerCase().includes(query) ||
          item.notes?.toLowerCase().includes(query),
      )
    : items;

  // Hide entire section when searching and no items match
  if (
    query &&
    !isLoading &&
    items &&
    items.length > 0 &&
    (!filteredItems || filteredItems.length === 0)
  ) {
    return null;
  }

  return (
    <section className="mb-10">
      <div className="group/loc mb-4 flex items-center gap-3">
        <div
          className="flex size-9 items-center justify-center rounded-xl"
          style={{ backgroundColor: color }}
        >
          <Icon name={iconName} className="size-4.5 text-white" />
        </div>
        <div className="flex-1">
          <h3 className="font-heading text-lg font-bold">{location.name}</h3>
          <p className="text-xs text-muted-foreground">
            {isLoading
              ? m.loading()
              : m.item_count({ count: items?.length ?? 0 })}
          </p>
        </div>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => onAddItem(location.id)}
              className="text-muted-foreground hover:text-foreground"
            >
              <Plus className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            {m.add_item_to_location({ location: location.name })}
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setShowEdit(true)}
              className="text-muted-foreground hover:text-foreground"
            >
              <Pencil className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{m.edit_location()}</TooltipContent>
        </Tooltip>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          {m.loading_items()}
        </div>
      ) : filteredItems && filteredItems.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
          {filteredItems.map((item) => (
            <ItemCard key={item.id} item={item} locationColor={color} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 py-8">
          <p className="text-sm text-muted-foreground/60">{m.no_items_yet()}</p>
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
            onClick={() => onAddItem(location.id)}
          >
            <Plus className="size-3.5" />
            {m.add_item_button()}
          </Button>
        </div>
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
  const [showAddLocationDialog, setShowAddLocationDialog] = useState(false);
  const [addLocationId, setAddLocationId] = useState<string | undefined>();
  const [search, setSearch] = useState("");

  const { data: locations, isLoading: locationsLoading } = $api.useQuery(
    "get",
    "/api/household/{household_id}/locations",
    { params: { path: { household_id: household.id } } },
    { refetchInterval: 30_000 },
  );

  const hasLocations = !!locations && locations.length > 0;

  const openAddItem = (locationId?: string) => {
    setAddLocationId(locationId);
    setShowAddDialog(true);
  };

  return (
    <div className="min-h-svh bg-background">
      <header className="relative overflow-hidden bg-primary/5 pb-14 dark:bg-primary/10">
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

          <div className="mt-5 flex items-center gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={m.search_placeholder()}
                className="h-11 rounded-2xl pl-10 shadow-sm"
              />
            </div>
            {hasLocations && (
              <Button
                size="lg"
                onClick={() => openAddItem()}
                className="h-11 shrink-0 rounded-2xl shadow-sm"
              >
                <Plus className="size-4" />
                <span className="hidden sm:inline">{m.add_item_title()}</span>
              </Button>
            )}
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
          <>
            {locations.map((location) => (
              <LocationSection
                key={location.id}
                location={location}
                onAddItem={openAddItem}
                searchQuery={search}
              />
            ))}

            <div className="flex justify-center pt-4 pb-8">
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground"
                onClick={() => setShowAddLocationDialog(true)}
              >
                <Plus className="size-3.5" />
                {m.add_location()}
              </Button>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-4 py-20 text-center">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-muted">
              <MapPin className="size-8 text-muted-foreground/50" />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-heading text-lg font-semibold">
                {m.empty_dashboard_title()}
              </h3>
              <p className="max-w-sm text-sm text-muted-foreground">
                {m.empty_dashboard_description()}
              </p>
            </div>
            <Button onClick={() => setShowAddLocationDialog(true)}>
              <Plus className="size-4" />
              {m.empty_dashboard_cta()}
            </Button>
          </div>
        )}
      </main>

      {hasLocations && (
        <AddItemDialog
          open={showAddDialog}
          onOpenChange={setShowAddDialog}
          householdId={household.id}
          locations={locations}
          defaultLocationId={addLocationId}
        />
      )}

      <AddLocationDialog
        open={showAddLocationDialog}
        onOpenChange={setShowAddLocationDialog}
        householdId={household.id}
      />
    </div>
  );
}
