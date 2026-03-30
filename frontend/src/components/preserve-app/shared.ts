import {
  Refrigerator,
  Snowflake,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

import type { components } from "@/lib/api/types.gen";

export type Household = components["schemas"]["Household"];
export type Location = components["schemas"]["Location"];
export type Item = components["schemas"]["Item"];
export type User = components["schemas"]["User"];

export const AUTH_ERROR_MESSAGES: Record<string, string> = {
  oidc_login_failed: "Login failed. Please try again.",
  oidc_discovery_failed: "The local auth provider is unavailable.",
  missing_login_cookie: "The login attempt expired. Please try again.",
  invalid_login_cookie: "The login attempt was invalid. Please try again.",
};

export function locationStyle(name: string): {
  icon: LucideIcon;
  color: string;
} {
  const normalized = name.toLowerCase();

  if (
    normalized.includes("fridge") ||
    normalized.includes("refrigerator")
  ) {
    return { icon: Refrigerator, color: "bg-sky-500" };
  }

  if (normalized.includes("freez")) {
    return { icon: Snowflake, color: "bg-indigo-500" };
  }

  return { icon: UtensilsCrossed, color: "bg-amber-500" };
}

export function displayUserName(user: User) {
  return user.name ?? user.username ?? "Signed in";
}
