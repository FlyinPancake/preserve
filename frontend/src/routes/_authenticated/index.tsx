import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { $api } from "@/lib/api/client";
import { useHouseholdId } from "@/hooks/use-household";
import { HouseholdPicker } from "@/components/preserve-app/households";

export const Route = createFileRoute("/_authenticated/")({
  component: HouseholdPickerPage,
});

function HouseholdPickerPage() {
  const { user } = Route.useRouteContext();
  const { householdId } = useHouseholdId();
  const navigate = useNavigate();
  const { data: households } = $api.useQuery("get", "/api/household");

  useEffect(() => {
    if (householdId && households?.some((h) => h.id === householdId)) {
      void navigate({ to: "/$householdId", params: { householdId } });
    }
  }, [householdId, households, navigate]);

  if (!households || (householdId && households.some((h) => h.id === householdId))) {
    return null;
  }

  return <HouseholdPicker households={households} user={user} />;
}
