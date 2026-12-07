import { z } from "zod";
import { addDays } from "./calendar";
export const taskListFilters = z.object({
  search: z.string().trim().max(160).optional(),
  required: z.enum(["required", "optional"]).optional(),
  lastCheck: z.enum(["today", "week", "month", "never"]).optional(),
  taskGroupId: z.uuid().optional(),
  deviceId: z.uuid().optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
}).strict();
type FilterableTask = {
  currentVersion: {name: string; required: boolean} | null;
  latestVersion: {name: string; required: boolean};
  deviceName: string;
  deviceQrCode: string | null;
  lastResult: {businessDate: string} | null;
};
export function matchesTaskFilters(t: FilterableTask, filters: z.infer<typeof taskListFilters>, today: string) {
  const definition = t.currentVersion ?? t.latestVersion;
  // Czech search ignores case and diacritics, for both names and QR codes.
  const normalize = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("cs-CZ");
  if (filters.search && !normalize(`${definition.name} ${t.deviceName} ${t.deviceQrCode ?? ""}`).includes(normalize(filters.search))) return false;
  if (filters.required && definition.required !== (filters.required === "required")) return false;
  if (filters.lastCheck === "never") return t.lastResult === null;
  if (filters.lastCheck) {
    const from = addDays(today, filters.lastCheck === "today" ? 0 : filters.lastCheck === "week" ? -6 : -29);
    if (!t.lastResult || t.lastResult.businessDate < from || t.lastResult.businessDate > today) return false;
  }
  return true;
}
