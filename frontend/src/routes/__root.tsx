import { createRootRouteWithContext, HeadContent, Outlet } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import type { QueryClient } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useLocale } from "@/hooks/use-locale";

export interface RouterContext {
  queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<RouterContext>()({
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
    <TooltipProvider delayDuration={300} key={locale}>
      <HeadContent />
      <Outlet />
      <TanStackRouterDevtools position="bottom-right" />
    </TooltipProvider>
  );
}
