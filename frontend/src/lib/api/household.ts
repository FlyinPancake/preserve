import type { components } from "./types.gen";

type Location = components["schemas"]["Location"];

export async function createLocationForHousehold(
  householdId: string,
  name: string,
): Promise<Location> {
  const response = await fetch(`/api/household/${householdId}/locations`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ name }),
  });

  if (!response.ok) {
    throw new Error(`Failed to create location (${response.status})`);
  }

  return response.json() as Promise<Location>;
}
