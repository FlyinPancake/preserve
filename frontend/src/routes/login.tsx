import { createFileRoute, redirect } from "@tanstack/react-router";
import { fetchCurrentUser, readAuthErrorCode } from "@/lib/api/auth";
import { AuthRequiredScreen } from "@/components/preserve-app/session";

export const Route = createFileRoute("/login")({
  beforeLoad: async () => {
    const user = await fetchCurrentUser();
    if (user) {
      throw redirect({ to: "/" });
    }
  },
  component: LoginPage,
});

function LoginPage() {
  const authErrorCode = readAuthErrorCode();
  return <AuthRequiredScreen authErrorCode={authErrorCode} />;
}
