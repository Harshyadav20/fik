/** Website content an admin can edit. Contact details stay blank, and hidden, until filled in. */
export const SETTING_DEFAULTS = {
  announcement: "",
  heroHeading: "Make a real difference, close to home.",
  heroText:
    "Find meaningful ways to volunteer, discover community campaigns, and connect with organisations working for a better tomorrow.",
  aboutText:
    "EcoCare Mission connects people who want to help with local work that needs them.\n\nWe run six initiatives of our own, from blood donation camps to rainwater harvesting workshops. We also give approved NGOs a place to publish their campaigns, so you can find everything happening near you in one search.\n\nEvery listing tells you the date, the address and what to expect. After an event, coordinators record who attended and what was achieved, and those records are the only source for the figures we publish.",
  mission:
    "Make it simple for anyone to find useful volunteer work nearby, and help community organisations reach the people they need.",
  vision:
    "Neighbourhoods where people look after one another and the environment they share.",
  contactEmail: "",
  contactPhone: "",
  contactAddress: "",
  mapUrl: "",
  facebookUrl: "",
  instagramUrl: "",
  youtubeUrl: "",
};

export type SettingKey = keyof typeof SETTING_DEFAULTS;
export type Settings = Record<SettingKey, string>;
export const SETTING_KEYS = Object.keys(SETTING_DEFAULTS) as SettingKey[];
