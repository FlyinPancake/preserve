import { HeadContent, Outlet, createRootRoute } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useLocale } from "@/hooks/use-locale";

const queryClient = new QueryClient();

export const Route = createRootRoute({
  head: () => ({
    meta: [
      {
        charSet: "utf-8",
      },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1",
      },
      {
        title: "Preserve",
      },
    ],
  }),
  component: RootComponent,
});

function RootComponent() {
  const { locale } = useLocale();

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={300} key={locale}>
        <HeadContent />
        <Outlet />
        <TanStackRouterDevtools position="bottom-right" />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
