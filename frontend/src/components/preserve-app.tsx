import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { $api } from "@/lib/api/client";
import { fetchCurrentUser, readAuthErrorCode } from "@/lib/api/auth";
import { useHouseholdId } from "@/hooks/use-household";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";

import { HouseholdPicker } from "@/components/preserve-app/households";
import { HouseholdDashboard } from "@/components/preserve-app/inventory";
import {
  AuthRequiredScreen,
  NamePromptDialog,
} from "@/components/preserve-app/session";
import * as m from "@/paraglide/messages/_index.js";

// --- Root Component ---

export function PreserveApp() {
  const { householdId, setHouseholdId } = useHouseholdId();
  const authErrorCode = readAuthErrorCode();
  const currentUserQuery = useQuery({
    queryKey: ["auth", "me"],
    queryFn: fetchCurrentUser,
    retry: false,
  });
  const householdsQuery = $api.useQuery("get", "/api/household", undefined, {
    enabled: !!currentUserQuery.data,
  });

  useEffect(() => {
    if (!householdId || !householdsQuery.data) return;
    if (
      !householdsQuery.data.some((household) => household.id === householdId)
    ) {
      setHouseholdId(null);
    }
  }, [householdId, householdsQuery.data, setHouseholdId]);

  if (currentUserQuery.isLoading) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-background">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (currentUserQuery.error) {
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
            <Button onClick={() => currentUserQuery.refetch()}>
              {m.button_try_again()}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const currentUser = currentUserQuery.data;

  if (!currentUser) {
    return <AuthRequiredScreen authErrorCode={authErrorCode} />;
  }

  if (householdsQuery.isLoading) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-background">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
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
                onClick={() => householdsQuery.refetch()}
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

  const households = householdsQuery.data ?? [];
  const household = householdId
    ? households.find((candidate) => candidate.id === householdId)
    : null;

  if (!household) {
    return (
      <>
        <NamePromptDialog user={currentUser} />
        <HouseholdPicker households={households} user={currentUser} />
      </>
    );
  }

  return (
    <>
      <NamePromptDialog user={currentUser} />
      <HouseholdDashboard
        household={household}
        households={households}
        user={currentUser}
      />
    </>
  );
}
