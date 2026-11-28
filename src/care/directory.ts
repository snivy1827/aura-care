import type { Hospital, Localized, Resource, Topic } from "./types";

export interface DirectoryDocument {
  version: 1;
  hospitals: Hospital[];
}
export interface HospitalDirectoryProvider {
  load(signal?: AbortSignal): Promise<Hospital[]>;
}
const TOPICS = new Set<Topic>([
  "sleep",
  "workload",
  "relationships",
  "emotions",
  "practical",
  "general",
]);
export function validHospitalId(id: unknown): id is string {
  return typeof id === "string" && /^[a-z][a-z0-9-]{0,63}$/.test(id);
}
const text = (v: unknown) =>
  typeof v === "string" && v.trim().length > 0 && v.length <= 2000;
function localized(v: unknown): v is Localized {
  return (
    !!v &&
    typeof v === "object" &&
    text((v as Localized).zh) &&
    text((v as Localized).en)
  );
}

export function parseDirectory(input: unknown): Hospital[] {
  if (!input || typeof input !== "object")
    throw new Error("Expected a versioned directory object.");
  const doc = input as DirectoryDocument;
  if (
    doc.version !== 1 ||
    !Array.isArray(doc.hospitals) ||
    !doc.hospitals.length ||
    doc.hospitals.length > 100
  )
    throw new Error("Directory version must be 1 with 1–100 hospitals.");
  const hospitalIds = new Set<string>(),
    resourceIds = new Set<string>();
  return doc.hospitals.map((h, index) => {
    if (
      !h ||
      !validHospitalId(h.id) ||
      hospitalIds.has(h.id) ||
      !localized(h.name) ||
      !localized(h.short) ||
      !/^#[0-9a-f]{6}$/i.test(h.accent ?? "") ||
      !Array.isArray(h.resources) ||
      h.resources.length < 1 ||
      h.resources.length > 1000
    )
      throw new Error(`Invalid or duplicate hospital at index ${index}.`);
    hospitalIds.add(h.id);
    const resources = h.resources.map((r, i): Resource => {
      const fields = [
        "title",
        "description",
        "format",
        "hours",
        "access",
        "nextSlot",
        "source",
      ] as const;
      if (
        !r ||
        !validHospitalId(r.id) ||
        resourceIds.has(r.id) ||
        !TOPICS.has(r.topic) ||
        fields.some((f) => !localized(r[f])) ||
        typeof r.updated !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(r.updated) ||
        Number.isNaN(Date.parse(r.updated)) ||
        new Date(r.updated).toISOString().slice(0, 10) !== r.updated
      )
        throw new Error(
          `Invalid or duplicate resource at hospital ${index}, resource ${i}.`,
        );
      resourceIds.add(r.id);
      return {
        id: r.id,
        topic: r.topic,
        title: r.title,
        description: r.description,
        format: r.format,
        hours: r.hours,
        access: r.access,
        nextSlot: r.nextSlot,
        source: r.source,
        updated: r.updated,
      };
    });
    return {
      id: h.id,
      name: h.name,
      short: h.short,
      accent: h.accent,
      resources,
    };
  });
}

export function jsonDirectoryProvider(
  url: string,
  fetcher: typeof fetch = fetch,
): HospitalDirectoryProvider {
  return {
    async load(signal) {
      const response = await fetcher(url, { signal });
      if (!response.ok)
        throw new Error(`Directory request failed (${response.status}).`);
      return parseDirectory(await response.json());
    },
  };
}
