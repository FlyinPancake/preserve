import { createFileRoute } from "@tanstack/react-router";
import { PreserveApp } from "@/components/preserve-app";

export const Route = createFileRoute("/")({ component: PreserveApp });
