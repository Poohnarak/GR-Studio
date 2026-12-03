export type FilmLookSourceType = 'original' | 'user-contributed' | 'third-party';

export interface FilmLookSource {
  type: FilmLookSourceType;
  url: string;
  author: string;
  commit?: string;
}

export interface FilmLook {
  id: string;
  name: string;
  version: string;
  description?: string;
  license: string;
  source: FilmLookSource;
  files?: string[];
  cameraCompatibility?: string[];
  attribution?: string;
  modifications?: string;
}

export interface CatalogImportResult {
  looks: FilmLook[];
  errors: string[];
}

const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SOURCE_TYPES = new Set<FilmLookSourceType>(['original', 'user-contributed', 'third-party']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function nonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function stringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

export function validateFilmLook(value: unknown, index = 0): { look?: FilmLook; errors: string[] } {
  const prefix = `Record ${index + 1}`;
  const errors: string[] = [];
  if (!isRecord(value)) return { errors: [`${prefix}: expected a JSON object.`] };

  if (!nonEmptyString(value.id) || !ID_PATTERN.test(value.id)) errors.push(`${prefix}: id must use lowercase letters, numbers, and hyphens.`);
  if (!nonEmptyString(value.name)) errors.push(`${prefix}: name is required.`);
  if (!nonEmptyString(value.version)) errors.push(`${prefix}: version is required.`);
  if (!nonEmptyString(value.license)) errors.push(`${prefix}: license is required.`);

  const source = value.source;
  if (!isRecord(source)) {
    errors.push(`${prefix}: source must be an object.`);
  } else {
    if (!SOURCE_TYPES.has(source.type as FilmLookSourceType)) errors.push(`${prefix}: source.type must be original, user-contributed, or third-party.`);
    if (!nonEmptyString(source.url)) errors.push(`${prefix}: source.url is required.`);
    else {
      try { const url = new URL(source.url); if (url.protocol !== 'https:') errors.push(`${prefix}: source.url must use HTTPS.`); } catch { errors.push(`${prefix}: source.url must be a valid URL.`); }
    }
    if (!nonEmptyString(source.author)) errors.push(`${prefix}: source.author is required.`);
    if (source.commit !== undefined && typeof source.commit !== 'string') errors.push(`${prefix}: source.commit must be a string.`);
  }

  for (const key of ['files', 'cameraCompatibility'] as const) {
    if (value[key] !== undefined && !stringArray(value[key])) errors.push(`${prefix}: ${key} must be an array of strings.`);
  }
  for (const key of ['description', 'attribution', 'modifications'] as const) {
    if (value[key] !== undefined && typeof value[key] !== 'string') errors.push(`${prefix}: ${key} must be a string.`);
  }

  if (errors.length) return { errors };
  return {
    look: {
      id: value.id as string,
      name: value.name as string,
      version: value.version as string,
      license: value.license as string,
      source: source as unknown as FilmLookSource,
      ...(typeof value.description === 'string' ? { description: value.description } : {}),
      ...(Array.isArray(value.files) ? { files: value.files as string[] } : {}),
      ...(Array.isArray(value.cameraCompatibility) ? { cameraCompatibility: value.cameraCompatibility as string[] } : {}),
      ...(typeof value.attribution === 'string' ? { attribution: value.attribution } : {}),
      ...(typeof value.modifications === 'string' ? { modifications: value.modifications } : {}),
    },
    errors: [],
  };
}

export function parseCatalogImport(text: string): CatalogImportResult {
  let parsed: unknown;
  try { parsed = JSON.parse(text); }
  catch { return { looks: [], errors: ['The selected file is not valid JSON.'] }; }

  const records = Array.isArray(parsed) ? parsed : [parsed];
  if (records.length === 0) return { looks: [], errors: ['The catalog file is empty.'] };

  const looks: FilmLook[] = [];
  const errors: string[] = [];
  records.forEach((record, index) => {
    const result = validateFilmLook(record, index);
    if (result.look) looks.push(result.look);
    errors.push(...result.errors);
  });

  const seen = new Set<string>();
  for (const look of looks) {
    if (seen.has(look.id)) errors.push(`Duplicate id in import: ${look.id}.`);
    seen.add(look.id);
  }
  return { looks: errors.length ? [] : looks, errors };
}

export const CATALOG_STORAGE_KEY = 'gr-studio.catalog.v1';
export const FAVORITES_STORAGE_KEY = 'gr-studio.favorites.v1';

export function readStoredCatalog(): FilmLook[] {
  try {
    const raw = localStorage.getItem(CATALOG_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const results = parsed.map((record, index) => validateFilmLook(record, index));
    return results.every((result) => result.look) ? results.map((result) => result.look!) : [];
  } catch { return []; }
}

export function readStoredFavorites(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch { return []; }
}
