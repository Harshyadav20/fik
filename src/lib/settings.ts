import "server-only";
import { cache } from "react";
import { db } from "@/db";
import { siteSettings } from "@/db/schema";
import { SETTING_DEFAULTS, type SettingKey, type Settings } from "./setting-keys";

export const getSettings = cache(async (): Promise<Settings> => {
  const settings: Settings = { ...SETTING_DEFAULTS };
  for (const row of await db.select().from(siteSettings)) {
    if (row.key in settings) settings[row.key as SettingKey] = row.value;
  }
  return settings;
});
