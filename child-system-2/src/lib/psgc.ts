import { ShippingZone } from '../types';

export const INDEPENDENT_PROVINCE_OPTION = '__INDEPENDENT__';
export const NCR_REGION_CODE = '1300000000';
export const NIR_REGION_CODE = '1800000000';

export interface PsgcRegion {
  code: string;
  sourceCode: string;
  name: string;
  regionName: string;
  label: string;
  islandGroup: string;
  isNcr: boolean;
}

export interface PsgcProvince {
  code: string;
  sourceCode: string;
  name: string;
  regionCode: string;
}

export interface PsgcCity {
  code: string;
  sourceCode: string;
  name: string;
  regionCode: string;
  provinceCode: string | null;
  isCity: boolean;
  isIndependent: boolean;
}

export interface PsgcBarangay {
  code: string;
  sourceCode: string;
  name: string;
  cityCode: string;
}

export interface PsgcDataset {
  release: string;
  version: string;
  barangayApi: string;
  counts: {
    regions: number;
    provinces: number;
    citiesMunicipalities: number;
    independentCities: number;
  };
  regionsWithIndependentCities: string[];
  regions: PsgcRegion[];
  provinces: PsgcProvince[];
  cities: PsgcCity[];
}

export interface PhilippineAddressValue {
  region: string;
  region_code?: string;
  province: string;
  province_code?: string | null;
  city: string;
  city_code?: string;
  barangay: string;
  barangay_code?: string;
}

let datasetPromise: Promise<PsgcDataset> | null = null;
let cachedDataset: PsgcDataset | null = null;
const barangayCache = new Map<string, PsgcBarangay[]>();

function normalizeText(s?: string | null): string {
  return (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\b(city of|municipality of|region|province)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export async function loadPsgcDataset(): Promise<PsgcDataset> {
  if (cachedDataset) return cachedDataset;
  if (!datasetPromise) {
    datasetPromise = fetch('/data/psgc-2025.json')
      .then(res => {
        if (!res.ok) throw new Error(`Failed to load PSGC dataset (HTTP ${res.status})`);
        return res.json() as Promise<PsgcDataset>;
      })
      .then(data => {
        cachedDataset = data;
        return data;
      })
      .catch(err => {
        datasetPromise = null;
        throw err;
      });
  }
  return datasetPromise;
}

export function getProvincesForRegion(dataset: PsgcDataset, regionCode: string): PsgcProvince[] {
  if (!regionCode || regionCode === NCR_REGION_CODE) return [];
  return dataset.provinces.filter(p => p.regionCode === regionCode);
}

export function regionHasIndependentCities(dataset: PsgcDataset, regionCode: string): boolean {
  if (!regionCode || regionCode === NCR_REGION_CODE) return false;
  return dataset.regionsWithIndependentCities.includes(regionCode);
}

export function getCitiesForSelection(
  dataset: PsgcDataset,
  regionCode: string,
  provinceCode: string | null | undefined
): PsgcCity[] {
  if (!regionCode) return [];
  if (regionCode === NCR_REGION_CODE) {
    return dataset.cities.filter(c => c.regionCode === NCR_REGION_CODE);
  }
  if (provinceCode === INDEPENDENT_PROVINCE_OPTION || provinceCode === null) {
    return dataset.cities.filter(c => c.regionCode === regionCode && c.isIndependent);
  }
  if (!provinceCode) return [];
  return dataset.cities.filter(c => c.regionCode === regionCode && c.provinceCode === provinceCode);
}

export async function fetchBarangaysForCity(
  dataset: PsgcDataset,
  cityCode: string
): Promise<{ data: PsgcBarangay[]; error?: string }> {
  if (!cityCode) return { data: [] };
  const cached = barangayCache.get(cityCode);
  if (cached) return { data: cached };

  const city = dataset.cities.find(c => c.code === cityCode);
  if (!city) return { data: [], error: 'City or municipality not found in PSGC dataset.' };

  try {
    const endpoint = dataset.barangayApi.replace('{sourceCode}', city.sourceCode);
    const res = await fetch(endpoint);
    if (!res.ok) {
      return { data: [], error: `Unable to load barangays (HTTP ${res.status}).` };
    }
    const raw = (await res.json()) as any[];
    const seen = new Set<string>();
    const list: PsgcBarangay[] = [];
    for (const b of Array.isArray(raw) ? raw : []) {
      const code = String(b.psgc10DigitCode || b.code || '').trim();
      if (!code || seen.has(code)) continue;
      seen.add(code);
      list.push({
        code,
        sourceCode: String(b.code || '').trim(),
        name: String(b.name || '').trim(),
        cityCode,
      });
    }
    list.sort((a, b) => a.name.localeCompare(b.name) || a.code.localeCompare(b.code));
    barangayCache.set(cityCode, list);
    return { data: list };
  } catch (err: any) {
    return { data: [], error: err?.message || 'Network error while loading barangays.' };
  }
}

export interface LegacyResolution {
  resolved: PhilippineAddressValue;
  needsConfirmation: boolean;
}

export function resolveLegacyAddress(
  dataset: PsgcDataset,
  addr: Partial<PhilippineAddressValue>
): LegacyResolution {
  // Already has valid PSGC codes?
  if (addr.region_code && addr.city_code && addr.barangay_code) {
    const region = dataset.regions.find(r => r.code === addr.region_code);
    const city = dataset.cities.find(c => c.code === addr.city_code);
    if (region && city && city.regionCode === region.code) {
      const provOk =
        region.isNcr
          ? !addr.province_code
          : city.isIndependent
            ? addr.province_code === null || !addr.province_code
            : addr.province_code === city.provinceCode;
      if (provOk) {
        return {
          resolved: {
            region: region.label,
            region_code: region.code,
            province: city.provinceCode
              ? dataset.provinces.find(p => p.code === city.provinceCode)?.name || addr.province || ''
              : '',
            province_code: city.provinceCode,
            city: city.name,
            city_code: city.code,
            barangay: addr.barangay || '',
            barangay_code: addr.barangay_code,
          },
          needsConfirmation: false,
        };
      }
    }
  }

  // Attempt reliable text-only match (only accept unique match)
  const rNorm = normalizeText(addr.region);
  const pNorm = normalizeText(addr.province);
  const cNorm = normalizeText(addr.city);

  const regionMatches = rNorm
    ? dataset.regions.filter(
        r =>
          normalizeText(r.name) === rNorm ||
          normalizeText(r.regionName) === rNorm ||
          normalizeText(r.label) === rNorm ||
          (rNorm === 'ncr' && r.isNcr) ||
          (rNorm === 'nir' && r.code === NIR_REGION_CODE)
      )
    : [];

  if (regionMatches.length !== 1) {
    return {
      resolved: {
        region: addr.region || '',
        region_code: undefined,
        province: addr.province || '',
        province_code: undefined,
        city: addr.city || '',
        city_code: undefined,
        barangay: addr.barangay || '',
        barangay_code: undefined,
      },
      needsConfirmation: Boolean(addr.region || addr.city || addr.barangay),
    };
  }

  const region = regionMatches[0];
  let provinceCode: string | null | undefined = undefined;
  let provinceName = '';

  if (region.isNcr) {
    provinceCode = null;
  } else if (pNorm) {
    const pMatches = dataset.provinces.filter(
      p => p.regionCode === region.code && normalizeText(p.name) === pNorm
    );
    if (pMatches.length === 1) {
      provinceCode = pMatches[0].code;
      provinceName = pMatches[0].name;
    }
  } else if (regionHasIndependentCities(dataset, region.code)) {
    provinceCode = null;
  }

  const cityCandidates =
    provinceCode !== undefined ? getCitiesForSelection(dataset, region.code, provinceCode) : [];
  const cityMatches = cNorm
    ? cityCandidates.filter(c => normalizeText(c.name) === cNorm)
    : [];

  if (cityMatches.length === 1) {
    return {
      resolved: {
        region: region.label,
        region_code: region.code,
        province: provinceName,
        province_code: provinceCode ?? null,
        city: cityMatches[0].name,
        city_code: cityMatches[0].code,
        barangay: addr.barangay || '',
        barangay_code: undefined, // Confirm barangay explicitly
      },
      needsConfirmation: true,
    };
  }

  return {
    resolved: {
      region: region.label,
      region_code: region.code,
      province: provinceName,
      province_code: provinceCode,
      city: addr.city || '',
      city_code: undefined,
      barangay: addr.barangay || '',
      barangay_code: undefined,
    },
    needsConfirmation: true,
  };
}

export async function validatePhilippineAddress(
  addr: PhilippineAddressValue
): Promise<{ valid: boolean; error?: string }> {
  const dataset = await loadPsgcDataset();

  if (!addr.region_code) return { valid: false, error: 'Please select a Region.' };
  const region = dataset.regions.find(r => r.code === addr.region_code);
  if (!region) return { valid: false, error: 'Selected Region is invalid.' };

  if (!addr.city_code) return { valid: false, error: 'Please select a City / Municipality.' };
  const city = dataset.cities.find(c => c.code === addr.city_code);
  if (!city) return { valid: false, error: 'Selected City / Municipality is invalid.' };
  if (city.regionCode !== region.code) {
    return { valid: false, error: 'Selected City / Municipality does not belong to the chosen Region.' };
  }

  if (region.isNcr) {
    if (addr.province_code) {
      return { valid: false, error: 'NCR addresses must not specify a province.' };
    }
  } else if (city.isIndependent) {
    if (addr.province_code && addr.province_code !== INDEPENDENT_PROVINCE_OPTION) {
      return { valid: false, error: 'Independent cities must have no province selected.' };
    }
  } else {
    if (!addr.province_code) {
      return { valid: false, error: 'Please select a Province.' };
    }
    const prov = dataset.provinces.find(p => p.code === addr.province_code);
    if (!prov || prov.regionCode !== region.code) {
      return { valid: false, error: 'Selected Province does not belong to the chosen Region.' };
    }
    if (city.provinceCode !== prov.code) {
      return { valid: false, error: 'Selected City / Municipality does not belong to the chosen Province.' };
    }
  }

  if (!addr.barangay_code) return { valid: false, error: 'Please select a Barangay.' };
  const brgyRes = await fetchBarangaysForCity(dataset, city.code);
  if (brgyRes.error) {
    return { valid: false, error: brgyRes.error };
  }
  const brgy = brgyRes.data.find(b => b.code === addr.barangay_code);
  if (!brgy) {
    return { valid: false, error: 'Selected Barangay does not belong to the chosen City / Municipality.' };
  }

  return { valid: true };
}

// Match official PSGC region_code first; return null if no active zone rate exists (never invent ₱0)
const REGION_CODE_BY_ALIAS = new Map<string, string>([
  ['ncr', '1300000000'],
  ['metro manila', '1300000000'],
  ['national capital', '1300000000'],
  ['car', '1400000000'],
  ['cordillera', '1400000000'],
  ['region i', '0100000000'],
  ['ilocos', '0100000000'],
  ['region ii', '0200000000'],
  ['cagayan valley', '0200000000'],
  ['region iii', '0300000000'],
  ['central luzon', '0300000000'],
  ['region iv a', '0400000000'],
  ['calabarzon', '0400000000'],
  ['mimaropa', '1700000000'],
  ['region iv b', '1700000000'],
  ['region v', '0500000000'],
  ['bicol', '0500000000'],
  ['region vi', '0600000000'],
  ['western visayas', '0600000000'],
  ['nir', '1800000000'],
  ['negros island', '1800000000'],
  ['region vii', '0700000000'],
  ['central visayas', '0700000000'],
  ['region viii', '0800000000'],
  ['eastern visayas', '0800000000'],
  ['region ix', '0900000000'],
  ['zamboanga peninsula', '0900000000'],
  ['region x', '1000000000'],
  ['northern mindanao', '1000000000'],
  ['region xi', '1100000000'],
  ['davao', '1100000000'],
  ['region xii', '1200000000'],
  ['soccsksargen', '1200000000'],
  ['region xiii', '1600000000'],
  ['caraga', '1600000000'],
  ['barmm', '1900000000'],
  ['bangsamoro', '1900000000'],
]);

export function inferRegionCode(label?: string): string | undefined {
  const n = normalizeText(label);
  if (!n) return undefined;
  for (const [alias, code] of REGION_CODE_BY_ALIAS.entries()) {
    if (n === alias || n.includes(alias)) return code;
  }
  return undefined;
}

export function findShippingZoneForRegion(
  zones: ShippingZone[],
  regionCode?: string,
  regionName?: string
): ShippingZone | null {
  const targetCode = regionCode || inferRegionCode(regionName);
  const active = (zones || []).filter(z => z.is_active !== false);
  if (targetCode) {
    const exact = active.find(z => z.region_code === targetCode);
    if (exact) return exact;
    const byAlias = active.find(z => inferRegionCode(z.region || z.name) === targetCode);
    if (byAlias) return byAlias;
  }
  if (regionName) {
    const targetNorm = normalizeText(regionName);
    const byName = active.find(
      z => normalizeText(z.region) === targetNorm || normalizeText(z.name) === targetNorm
    );
    if (byName) return byName;
  }
  return null;
}
