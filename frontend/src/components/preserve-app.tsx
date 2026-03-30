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
              Unable to load session
            </h1>
            <p className="text-sm text-muted-foreground">
              The frontend could not determine whether you are signed in.
            </p>
            <Button onClick={() => currentUserQuery.refetch()}>
              Try again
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
              Unable to load households
            </h1>
            <p className="text-sm text-muted-foreground">
              Your session is active, but the household list could not be
              loaded.
            </p>
            <div className="flex justify-center gap-2">
              <Button
                variant="outline"
                onClick={() => householdsQuery.refetch()}
              >
                Try again
              </Button>
              <form method="post" action="/auth/logout">
                <Button type="submit">Sign out</Button>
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
