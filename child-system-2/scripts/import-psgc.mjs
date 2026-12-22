import fs from 'node:fs';
import path from 'node:path';

const API_BASE = 'https://psgc.gitlab.io/api';
const OUT_FILE = path.resolve(process.cwd(), 'public/data/psgc-2025.json');

// Official RA 12000 (Negros Island Region Act, enacted June 2024) PSGC assignments
const NIR_CODE = '1800000000';
const NIR_PROVINCE_CODES = new Set([
  '0604500000', // Negros Occidental
  '0704600000', // Negros Oriental
  '0706100000', // Siquijor
]);
const INDEPENDENT_CITY_CODES = new Map([
  ['0630200000', NIR_CODE],       // City of Bacolod (HUC in NIR)
  ['0990101000', '0900000000'],   // City of Isabela (Region IX, no province)
  ['1903804000', '1900000000'],   // City of Cotabato (BARMM, no province)
]);

const REGION_DISPLAY_ORDER = [
  '1300000000', // NCR
  '1400000000', // CAR
  '0100000000', // I
  '0200000000', // II
  '0300000000', // III
  '0400000000', // IV-A
  '1700000000', // MIMAROPA
  '0500000000', // V
  '0600000000', // VI
  '1800000000', // NIR
  '0700000000', // VII
  '0800000000', // VIII
  '0900000000', // IX
  '1000000000', // X
  '1100000000', // XI
  '1200000000', // XII
  '1600000000', // Caraga
  '1900000000', // BARMM
];

async function fetchJson(endpoint) {
  const res = await fetch(`${API_BASE}${endpoint}`);
  if (!res.ok) throw new Error(`Failed ${endpoint}: HTTP ${res.status}`);
  return res.json();
}

async function main() {
  const [rawRegions, rawProvinces, rawCities] = await Promise.all([
    fetchJson('/regions/'),
    fetchJson('/provinces/'),
    fetchJson('/cities-municipalities/'),
  ]);

  // Deduplicate regions by 10-digit PSGC code
  const regionsMap = new Map();
  for (const r of rawRegions) {
    const code = String(r.psgc10DigitCode || r.code).trim();
    const label = r.regionName
      ? `${r.regionName} (${r.name})`
      : String(r.name).trim();
    regionsMap.set(code, {
      code,
      sourceCode: String(r.code).trim(),
      name: String(r.name).trim(),
      regionName: String(r.regionName || r.name).trim(),
      label,
      islandGroup: String(r.islandGroupCode || '').trim(),
      isNcr: code === '1300000000',
    });
  }

  // Ensure Negros Island Region (RA 12000) is present exactly once
  regionsMap.set(NIR_CODE, {
    code: NIR_CODE,
    sourceCode: '180000000',
    name: 'Negros Island Region',
    regionName: 'NIR',
    label: 'NIR (Negros Island Region)',
    islandGroup: 'visayas',
    isNcr: false,
  });

  // Deduplicate provinces by 10-digit PSGC code and map source 9-digit -> 10-digit
  const provSourceTo10 = new Map();
  const provincesMap = new Map();
  for (const p of rawProvinces) {
    const code = String(p.psgc10DigitCode || p.code).trim();
    const sourceCode = String(p.code).trim();
    provSourceTo10.set(sourceCode, code);
    const baseRegion10 = `${String(p.regionCode).slice(0, 2)}00000000`;
    const regionCode = NIR_PROVINCE_CODES.has(code) ? NIR_CODE : baseRegion10;
    provincesMap.set(code, {
      code,
      sourceCode,
      name: String(p.name).trim(),
      regionCode,
    });
  }

  // Deduplicate cities/municipalities by 10-digit PSGC code
  const citiesMap = new Map();
  for (const c of rawCities) {
    const code = String(c.psgc10DigitCode || c.code).trim();
    const sourceCode = String(c.code).trim();
    const name = String(c.name).trim();
    const isNcr = String(c.regionCode).startsWith('13');

    let regionCode = `${String(c.regionCode).slice(0, 2)}00000000`;
    let provinceCode = c.provinceCode ? provSourceTo10.get(String(c.provinceCode).trim()) || null : null;
    let isIndependent = false;

    if (isNcr) {
      regionCode = '1300000000';
      provinceCode = null;
      isIndependent = false;
    } else if (INDEPENDENT_CITY_CODES.has(code)) {
      regionCode = INDEPENDENT_CITY_CODES.get(code);
      provinceCode = null;
      isIndependent = true;
    } else if (provinceCode && NIR_PROVINCE_CODES.has(provinceCode)) {
      regionCode = NIR_CODE;
    } else if (!provinceCode) {
      isIndependent = true;
    }

    citiesMap.set(code, {
      code,
      sourceCode,
      name,
      regionCode,
      provinceCode,
      isCity: Boolean(c.isCity),
      isIndependent,
    });
  }

  // Sort deterministically so reruns produce identical output
  const orderIdx = code => {
    const i = REGION_DISPLAY_ORDER.indexOf(code);
    return i === -1 ? 999 : i;
  };
  const regions = Array.from(regionsMap.values()).sort(
    (a, b) => orderIdx(a.code) - orderIdx(b.code) || a.code.localeCompare(b.code)
  );
  const provinces = Array.from(provincesMap.values()).sort(
    (a, b) => a.name.localeCompare(b.name) || a.code.localeCompare(b.code)
  );
  const cities = Array.from(citiesMap.values()).sort(
    (a, b) => a.name.localeCompare(b.name) || a.code.localeCompare(b.code)
  );

  // Track which regions have both provinces AND independent cities
  const regionsWithIndependentCities = Array.from(
    new Set(cities.filter(c => c.isIndependent).map(c => c.regionCode))
  ).sort();

  const payload = {
    release: 'PSA PSGC (via psgc.gitlab.io) + RA 12000 NIR (18 Regions)',
    version: '2025-nir-v1',
    barangayApi: `${API_BASE}/cities-municipalities/{sourceCode}/barangays/`,
    counts: {
      regions: regions.length,
      provinces: provinces.length,
      citiesMunicipalities: cities.length,
      independentCities: cities.filter(c => c.isIndependent).length,
    },
    regionsWithIndependentCities,
    regions,
    provinces,
    cities,
  };

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(payload));
  console.log('IMPORT_OK:', JSON.stringify(payload.counts), 'indep_regions:', regionsWithIndependentCities);
}

main().catch(err => {
  console.error('IMPORT_FAIL:', err);
  process.exit(1);
});
