import type { components } from "./types.gen";

export type CurrentUser = components["schemas"]["User"];

export async function fetchCurrentUser(): Promise<CurrentUser | null> {
  const response = await fetch("/api/user/me", {
    headers: {
      Accept: "application/json",
    },
  });

  if (response.status === 401) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Failed to load current user (${response.status})`);
  }

  return response.json() as Promise<CurrentUser>;
}

export function beginLogin() {
  window.location.assign("/auth/login");
}

export function readAuthErrorCode() {
  return new URLSearchParams(window.location.search).get("auth_error");
}
