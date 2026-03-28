import { createFileRoute } from "@tanstack/react-router";
import { FreshMarket } from "@/components/fresh-market";

export const Route = createFileRoute("/")({ component: FreshMarket });
