import createClient from "openapi-fetch";
import createQueryClient from "openapi-react-query";
import type { paths } from "./types.gen";

export const api = createClient<paths>({ baseUrl: "/" });
export const $api = createQueryClient(api);
