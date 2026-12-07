import { AsyncLocalStorage } from "node:async_hooks";
// Server-generated correlation only. Never populate this from an untrusted header.
export const requestContext = new AsyncLocalStorage<{ requestId: string }>();
