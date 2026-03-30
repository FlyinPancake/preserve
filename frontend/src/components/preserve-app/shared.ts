import {
  Refrigerator,
  Snowflake,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

import type { components } from "@/lib/api/types.gen";
import * as m from "@/paraglide/messages/_index.js";

export type Household = components["schemas"]["Household"];
export type Location = components["schemas"]["Location"];
export type Item = components["schemas"]["Item"];
export type User = components["schemas"]["User"];

export function authErrorMessage(code: string): string {
  switch (code) {
    case "oidc_login_failed":
      return m.auth_error_login_failed();
    case "oidc_discovery_failed":
      return m.auth_error_discovery_failed();
    case "missing_login_cookie":
      return m.auth_error_missing_login_cookie();
    case "invalid_login_cookie":
      return m.auth_error_invalid_login_cookie();
    default:
      return m.auth_error_generic();
  }
}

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
