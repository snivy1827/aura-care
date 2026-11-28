import type { Measurement } from "./measurements";
export type Lang = "zh" | "en";
export type Topic =
  "sleep" | "workload" | "relationships" | "emotions" | "practical" | "general";
export type Localized = { zh: string; en: string };
export interface Hospital {
  id: string;
  name: Localized;
  short: Localized;
  accent: string;
  resources: Resource[];
}
export interface Resource {
  id: string;
  title: Localized;
  description: Localized;
  topic: Topic;
  format: Localized;
  hours: Localized;
  access: Localized;
  nextSlot: Localized;
  source: Localized;
  updated: string;
}
export interface CheckIn {
  id: string;
  hospital: string;
  persona: string;
  date: string;
  values: number[];
  note: string;
  immediateSupport: boolean;
  simulated?: boolean;
  recordedAt?: string;
}
export interface Booking {
  id: string;
  hospital: string;
  persona: string;
  resource: string;
  created: string;
}
export interface SavedState {
  version: 1;
  checkins: CheckIn[];
  bookings: Booking[];
  measurements: Measurement[];
  checkinHistory: CheckIn[];
  seeded: boolean;
}
export const tr = (value: Localized, lang: Lang) => value[lang];
export const txt = (lang: Lang, zh: string, en: string) =>
  lang === "zh" ? zh : en;
