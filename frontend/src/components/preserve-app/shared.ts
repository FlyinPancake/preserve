import type { IconName } from "@/components/ui/icon-picker";
import type { components } from "@/lib/api/types.gen";
import * as m from "@/paraglide/messages/_index.js";

export type Household = components["schemas"]["Household"];
export type Location = components["schemas"]["Location"];
export type Item = components["schemas"]["Item"];
export type User = components["schemas"]["User"];

export const DEFAULT_ICON: IconName = "package";
export const DEFAULT_COLOR = "#f59e0b";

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

export function locationIconName(location: {
  icon_name?: string | null;
}): IconName {
  return (location.icon_name as IconName) || DEFAULT_ICON;
}

export function locationColor(location: {
  color?: string | null;
}): string {
  return location.color || DEFAULT_COLOR;
}

export function displayUserName(user: User) {
  return user.name ?? user.username ?? "Signed in";
}
