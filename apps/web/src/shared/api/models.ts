import type { getMe, listPlants, listLocations, listUsers } from "./api-client";
export type Plant = Awaited<ReturnType<typeof listPlants>>[number];
export type Location = Awaited<ReturnType<typeof listLocations>>[number];
export type UserPage = Awaited<ReturnType<typeof listUsers>>;
export type User = UserPage["items"][number];
export type Me = Pick<
  Awaited<ReturnType<typeof getMe>>,
  "id" | "displayName" | "roleCode" | "plants"
>;
