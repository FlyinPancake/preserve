import { createFileRoute } from "@tanstack/react-router";
import { $api } from "@/lib/api/client";
import { useHouseholdId } from "@/hooks/use-household";
import { useEffect } from "react";
import { HouseholdDashboard } from "@/components/preserve-app/inventory";

export const Route = createFileRoute("/_authenticated/$householdId")({
  component: HouseholdDashboardPage,
});

function HouseholdDashboardPage() {
  const { user } = Route.useRouteContext();
  const { householdId } = Route.useParams();
  const { setHouseholdId } = useHouseholdId();
  const { data: households } = $api.useQuery("get", "/api/household");

  const household = households?.find((h) => h.id === householdId);

  // Sync the URL param to localStorage
  useEffect(() => {
    setHouseholdId(householdId);
  }, [householdId, setHouseholdId]);

  if (!households || !household) {
    return null;
  }

  return (
    <HouseholdDashboard
      household={household}
      households={households}
      user={user}
    />
  );
}
