export const CAMERA_PROFILES = [
  { target: 'gr3-2.10', label: 'RICOH GR III / GR IIIx · earlier firmware profile' },
  { target: 'gr3-2.21', label: 'RICOH GR III / GR IIIx · later firmware profile' },
  { target: 'gr4-1.11', label: 'RICOH GR IV · firmware 1.11' },
  { target: 'gr4-1.20', label: 'RICOH GR IV · firmware 1.20' },
  { target: 'gr4-1.20-0528', label: 'RICOH GR IV · firmware 1.20 (May 28 build)' },
  { target: 'gr4-1.21', label: 'RICOH GR IV · firmware 1.21' },
] as const;

export interface CameraProfile { schema: string; target: string; grkitVersion: string; source: string; sourceCatalog: string; base_gamma: number[]; }
const cache = new Map<string, Promise<CameraProfile>>();

export function loadCameraProfile(target: string): Promise<CameraProfile> {
  let pending = cache.get(target);
  if (!pending) {
    pending = fetch(`${import.meta.env.BASE_URL}camera-profiles/${target}.json`).then(async (response) => {
      if (!response.ok) throw new Error(`Camera profile could not be loaded (${response.status}).`);
      const profile = await response.json() as CameraProfile;
      if (profile.schema !== 'gr-studio-camera-profile-v1' || profile.target !== target || profile.base_gamma.length !== 256 || !profile.base_gamma.every((value) => Number.isInteger(value) && value >= 0 && value <= 16384)) {
        throw new Error('Camera profile failed validation.');
      }
      return profile;
    });
    cache.set(target, pending);
    pending.catch(() => cache.delete(target));
  }
  return pending;
}
