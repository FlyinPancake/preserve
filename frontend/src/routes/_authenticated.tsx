import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { queryOptions, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";
import { fetchCurrentUser } from "@/lib/api/auth";
import { $api } from "@/lib/api/client";
import { useHouseholdId } from "@/hooks/use-household";
import { NamePromptDialog } from "@/components/preserve-app/session";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import * as m from "@/paraglide/messages/_index.js";

export const userQueryOptions = queryOptions({
  queryKey: ["auth", "me"],
  queryFn: fetchCurrentUser,
  retry: false,
});

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: async ({ context }) => {
    const user = await context.queryClient.ensureQueryData(userQueryOptions);
    if (!user) {
      throw redirect({ to: "/login" });
    }
    return { user };
  },
  component: AuthenticatedLayout,
  pendingComponent: LoadingScreen,
  errorComponent: ErrorScreen,
});

function LoadingScreen() {
  return (
    <div className="flex min-h-svh items-center justify-center bg-background">
      <Loader2 className="size-6 animate-spin text-muted-foreground" />
    </div>
  );
}

function ErrorScreen() {
  const queryClient = useQueryClient();

  return (
    <div className="flex min-h-svh items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md">
        <CardContent className="space-y-4 p-6 text-center">
          <h1 className="font-heading text-xl font-semibold">
            {m.error_session_title()}
          </h1>
          <p className="text-sm text-muted-foreground">
            {m.error_session_description()}
          </p>
          <Button
            onClick={() =>
              void queryClient.invalidateQueries({ queryKey: ["auth", "me"] })
            }
          >
            {m.button_try_again()}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function AuthenticatedLayout() {
  const { user } = Route.useRouteContext();
  const { householdId, setHouseholdId } = useHouseholdId();

  const householdsQuery = $api.useQuery("get", "/api/household");

  useEffect(() => {
    if (!householdId || !householdsQuery.data) return;
    if (
      !householdsQuery.data.some((household) => household.id === householdId)
    ) {
      setHouseholdId(null);
    }
  }, [householdId, householdsQuery.data, setHouseholdId]);

  if (householdsQuery.isLoading) {
    return <LoadingScreen />;
  }

  if (householdsQuery.error) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-background px-4">
        <Card className="w-full max-w-md">
          <CardContent className="space-y-4 p-6 text-center">
            <h1 className="font-heading text-xl font-semibold">
              {m.error_households_title()}
            </h1>
            <p className="text-sm text-muted-foreground">
              {m.error_households_description()}
            </p>
            <div className="flex justify-center gap-2">
              <Button
                variant="outline"
                onClick={() => void householdsQuery.refetch()}
              >
                {m.button_try_again()}
              </Button>
              <form method="post" action="/auth/logout">
                <Button type="submit">{m.sign_out()}</Button>
              </form>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <>
      <NamePromptDialog user={user} />
      <Outlet />
    </>
  );
}
