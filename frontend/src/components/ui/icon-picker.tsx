"use client";

import * as React from "react";
import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Drawer,
  DrawerContent,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { LucideProps, LucideIcon } from "lucide-react";
import {
  DynamicIcon,
  dynamicIconImports,
  type IconName,
} from "lucide-react/dynamic";
import { iconsData } from "./icons-data";
import { useMediaQuery } from "usehooks-ts";

type IconData = (typeof iconsData)[number];

const COLS = 8;

const validIcons = iconsData.filter(
  (icon) => icon.name in dynamicIconImports,
);

const categoryMap = new Map<string, IconData[]>();
for (const icon of validIcons) {
  for (const cat of icon.categories.length > 0
    ? icon.categories
    : ["other"]) {
    if (!categoryMap.has(cat)) categoryMap.set(cat, []);
    categoryMap.get(cat)!.push(icon);
  }
}
const categories = Array.from(categoryMap.entries())
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([name, icons]) => ({ name, icons }));

function chunkRows(icons: IconData[]): IconData[][] {
  const rows: IconData[][] = [];
  for (let i = 0; i < icons.length; i += COLS) {
    rows.push(icons.slice(i, i + COLS));
  }
  return rows;
}

interface IconPickerProps {
  value?: IconName;
  onValueChange?: (value: IconName) => void;
  className?: string;
}

function IconPickerContent({
  value,
  onSelect,
  scrollHeight,
}: {
  value?: IconName;
  onSelect: (name: IconName) => void;
  scrollHeight: number;
}) {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (q) {
      return validIcons.filter(
        (icon) =>
          icon.name.includes(q) ||
          icon.tags.some((t) => t.includes(q)) ||
          icon.categories.some((c) => c.includes(q)),
      );
    }
    if (activeCategory) {
      return categoryMap.get(activeCategory) ?? [];
    }
    return validIcons;
  }, [search, activeCategory]);

  const rows = useMemo(() => chunkRows(filtered), [filtered]);

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 44,
    overscan: 8,
  });

  useEffect(() => {
    const frame = requestAnimationFrame(() => virtualizer.measure());
    return () => cancelAnimationFrame(frame);
  }, [virtualizer]);

  return (
    <div className="flex flex-col gap-2">
      <Input
        placeholder="Search icons..."
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setActiveCategory(null);
          virtualizer.scrollToOffset(0);
        }}
      />

      {!search.trim() && (
        <div className="flex gap-1 overflow-x-auto pb-1">
          <Button
            type="button"
            variant={activeCategory === null ? "secondary" : "ghost"}
            size="xs"
            onClick={() => {
              setActiveCategory(null);
              virtualizer.scrollToOffset(0);
            }}
          >
            All
          </Button>
          {categories.map((cat) => (
            <Button
              key={cat.name}
              type="button"
              variant={activeCategory === cat.name ? "secondary" : "ghost"}
              size="xs"
              className="shrink-0 capitalize"
              onClick={() => {
                setActiveCategory(cat.name);
                virtualizer.scrollToOffset(0);
              }}
            >
              {cat.name}
            </Button>
          ))}
        </div>
      )}

      <div
        ref={scrollRef}
        className="overflow-y-auto"
        style={{ height: scrollHeight, overscrollBehavior: "contain" }}
        onWheel={(e) => e.stopPropagation()}
      >
        <div
          className="relative w-full"
          style={{ height: virtualizer.getTotalSize() }}
        >
          {virtualizer.getVirtualItems().map((virtualRow) => {
            const row = rows[virtualRow.index];
            return (
              <div
                key={virtualRow.key}
                className="absolute left-0 top-0 grid w-full grid-cols-8 gap-1.5"
                style={{
                  height: virtualRow.size,
                  transform: `translateY(${virtualRow.start}px)`,
                }}
              >
                {row.map((icon) => (
                  <button
                    key={icon.name}
                    type="button"
                    onClick={() => onSelect(icon.name as IconName)}
                    className={cn(
                      "flex size-10 items-center justify-center rounded-lg transition hover:bg-muted",
                      value === icon.name &&
                        "bg-accent text-accent-foreground",
                    )}
                    title={icon.name}
                  >
                    <DynamicIcon
                      name={icon.name as IconName}
                      className="size-5"
                    />
                  </button>
                ))}
              </div>
            );
          })}
        </div>
        {filtered.length === 0 && (
          <p className="col-span-full py-6 text-center text-sm text-muted-foreground">
            No icons found
          </p>
        )}
      </div>
    </div>
  );
}

function IconPicker({ value, onValueChange, className }: IconPickerProps) {
  const [open, setOpen] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 640px)");

  const handleSelect = useCallback(
    (name: IconName) => {
      onValueChange?.(name);
      setOpen(false);
    },
    [onValueChange],
  );

  const trigger = (
    <Button
      type="button"
      variant="outline"
      className={cn("size-9 p-0", className)}
    >
      {value ? (
        <DynamicIcon name={value} className="size-4" />
      ) : (
        <span className="text-muted-foreground">?</span>
      )}
    </Button>
  );

  if (isDesktop) {
    return (
      <Popover open={open} onOpenChange={setOpen} modal>
        <PopoverTrigger asChild>{trigger}</PopoverTrigger>
        <PopoverContent className="w-96 p-3" align="start" side="bottom">
          <IconPickerContent
            value={value}
            onSelect={handleSelect}
            scrollHeight={360}
          />
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>{trigger}</DrawerTrigger>
      <DrawerContent className="px-4 pb-6">
        <IconPickerContent
          value={value}
          onSelect={handleSelect}
          scrollHeight={Math.min(360, window.innerHeight * 0.5)}
        />
      </DrawerContent>
    </Drawer>
  );
}

interface IconProps extends Omit<LucideProps, "ref"> {
  name: IconName;
}

const Icon = React.forwardRef<React.ComponentRef<LucideIcon>, IconProps>(
  ({ name, ...props }, ref) => {
    return <DynamicIcon name={name} {...props} ref={ref} />;
  },
);
Icon.displayName = "Icon";

export { IconPicker, Icon, type IconName };
