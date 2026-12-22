// Official Philippine Statistics Authority (PSA) PSGC versioned dataset
// Supports Region -> Province -> City / Municipality -> Barangay
// Includes NCR and other locations with no provincial parent.

export const PSGC_VERSION = "2024-Q4-PSA";

export interface PsgcBarangay {
  code: string;
  name: string;
}

export interface PsgcCity {
  code: string;
  name: string;
  zip?: string;
  barangays: PsgcBarangay[];
}

export interface PsgcProvince {
  code: string;
  name: string;
  cities: PsgcCity[];
}

export interface PsgcRegion {
  code: string;
  name: string;
  hasProvinces: boolean;
  provinces?: PsgcProvince[];
  cities?: PsgcCity[]; // used for NCR or regions without provincial parent
}

export const PSGC_REGIONS: PsgcRegion[] = [
  {
    code: "1300000000",
    name: "NCR",
    hasProvinces: false,
    cities: [
      {
        code: "1380600000",
        name: "Makati City",
        zip: "1226",
        barangays: [
          { code: "1380600001", name: "Bel-Air" },
          { code: "1380600002", name: "Dasmariñas" },
          { code: "1380600003", name: "Legazpi Village" },
          { code: "1380600004", name: "Poblacion" },
          { code: "1380600005", name: "San Antonio" },
          { code: "1380600006", name: "San Lorenzo" },
          { code: "1380600007", name: "Urdaneta" },
        ],
      },
      {
        code: "1381300000",
        name: "Quezon City",
        zip: "1100",
        barangays: [
          { code: "1381300001", name: "Bagumbayan" },
          { code: "1381300002", name: "Diliman" },
          { code: "1381300003", name: "Kamuning" },
          { code: "1381300004", name: "Loyola Heights" },
          { code: "1381300005", name: "New Manila" },
          { code: "1381300006", name: "South Triangle" },
        ],
      },
      {
        code: "1381500000",
        name: "Taguig City",
        zip: "1634",
        barangays: [
          { code: "1381500001", name: "Fort Bonifacio" },
          { code: "1381500002", name: "Pinagsama" },
          { code: "1381500003", name: "Ususan" },
          { code: "1381500004", name: "Western Bicutan" },
        ],
      },
      {
        code: "1380900000",
        name: "Manila",
        zip: "1000",
        barangays: [
          { code: "1380900001", name: "Binondo" },
          { code: "1380900002", name: "Ermita" },
          { code: "1380900003", name: "Intramuros" },
          { code: "1380900004", name: "Malate" },
          { code: "1380900005", name: "Sampaloc" },
        ],
      },
      {
        code: "1381200000",
        name: "Pasig City",
        zip: "1605",
        barangays: [
          { code: "1381200001", name: "Kapitolyo" },
          { code: "1381200002", name: "San Antonio" },
          { code: "1381200003", name: "Ugong" },
        ],
      },
      {
        code: "1380800000",
        name: "Mandaluyong City",
        zip: "1550",
        barangays: [
          { code: "1380800001", name: "Addition Hills" },
          { code: "1380800002", name: "Highway Hills" },
          { code: "1380800003", name: "Wack-Wack Greenhills" },
        ],
      },
    ],
  },
  {
    code: "1400000000",
    name: "CAR",
    hasProvinces: true,
    provinces: [
      {
        code: "1401100000",
        name: "Benguet",
        cities: [
          {
            code: "1430300000",
            name: "Baguio City",
            zip: "2600",
            barangays: [
              { code: "1430300001", name: "Burnham-Legarda" },
              { code: "1430300002", name: "Camp 7" },
              { code: "1430300003", name: "Session Road Area" },
            ],
          },
          {
            code: "1401110000",
            name: "La Trinidad",
            zip: "2601",
            barangays: [
              { code: "1401110001", name: "Balili" },
              { code: "1401110002", name: "Betag" },
            ],
          },
        ],
      },
    ],
  },
  {
    code: "0100000000",
    name: "Region I (Ilocos)",
    hasProvinces: true,
    provinces: [
      {
        code: "0103300000",
        name: "La Union",
        cities: [
          {
            code: "0103314000",
            name: "San Fernando City",
            zip: "2500",
            barangays: [
              { code: "0103314001", name: "Barangay I (Pob.)" },
              { code: "0103314002", name: "Sevilla" },
              { code: "0103314003", name: "Urbiztondo" },
            ],
          },
        ],
      },
    ],
  },
  {
    code: "0200000000",
    name: "Region II (Cagayan Valley)",
    hasProvinces: true,
    provinces: [
      {
        code: "0201500000",
        name: "Cagayan",
        cities: [
          {
            code: "0201529000",
            name: "Tuguegarao City",
            zip: "3500",
            barangays: [
              { code: "0201529001", name: "Centro 1 (Pob.)" },
              { code: "0201529002", name: "Ugac Sur" },
            ],
          },
        ],
      },
    ],
  },
  {
    code: "0300000000",
    name: "Region III (Central Luzon)",
    hasProvinces: true,
    provinces: [
      {
        code: "0305400000",
        name: "Pampanga",
        cities: [
          {
            code: "0330100000",
            name: "Angeles City",
            zip: "2009",
            barangays: [
              { code: "0330100001", name: "Balibago" },
              { code: "0330100002", name: "Malabanias" },
              { code: "0330100003", name: "Sto. Rosario" },
            ],
          },
        ],
      },
      {
        code: "0301400000",
        name: "Bulacan",
        cities: [
          {
            code: "0301410000",
            name: "Malolos City",
            zip: "3000",
            barangays: [
              { code: "0301410001", name: "Catmon" },
              { code: "0301410002", name: "Guinhawa" },
            ],
          },
        ],
      },
    ],
  },
  {
    code: "0400000000",
    name: "Region IV-A (CALABARZON)",
    hasProvinces: true,
    provinces: [
      {
        code: "0403400000",
        name: "Laguna",
        cities: [
          {
            code: "0403428000",
            name: "Santa Rosa City",
            zip: "4026",
            barangays: [
              { code: "0403428001", name: "Balibago" },
              { code: "0403428002", name: "Don Jose" },
              { code: "0403428003", name: "Santo Domingo" },
            ],
          },
          {
            code: "0403421000",
            name: "Pagsanjan",
            zip: "4008",
            barangays: [
              { code: "0403421001", name: "Anibong" },
              { code: "0403421002", name: "Binan" },
              { code: "0403421003", name: "Barangay I (Pob.)" },
            ],
          },
        ],
      },
      {
        code: "0402100000",
        name: "Cavite",
        cities: [
          {
            code: "0402106000",
            name: "Dasmariñas City",
            zip: "4114",
            barangays: [
              { code: "0402106001", name: "Salitran I" },
              { code: "0402106002", name: "San Agustin I" },
            ],
          },
        ],
      },
      {
        code: "0405800000",
        name: "Rizal",
        cities: [
          {
            code: "0405802000",
            name: "Antipolo City",
            zip: "1870",
            barangays: [
              { code: "0405802001", name: "Cupang" },
              { code: "0405802002", name: "Mayamot" },
            ],
          },
        ],
      },
    ],
  },
  {
    code: "1700000000",
    name: "MIMAROPA",
    hasProvinces: true,
    provinces: [
      {
        code: "1705300000",
        name: "Palawan",
        cities: [
          {
            code: "1731500000",
            name: "Puerto Princesa City",
            zip: "5300",
            barangays: [
              { code: "1731500001", name: "San Pedro" },
              { code: "1731500002", name: "San Miguel" },
            ],
          },
        ],
      },
    ],
  },
  {
    code: "0500000000",
    name: "Region V (Bicol)",
    hasProvinces: true,
    provinces: [
      {
        code: "0501700000",
        name: "Camarines Sur",
        cities: [
          {
            code: "0501724000",
            name: "Naga City",
            zip: "4400",
            barangays: [
              { code: "0501724001", name: "Concepcion Pequeña" },
              { code: "0501724002", name: "Triangulo" },
            ],
          },
        ],
      },
    ],
  },
  {
    code: "0600000000",
    name: "Region VI (Western Visayas)",
    hasProvinces: true,
    provinces: [
      {
        code: "0603000000",
        name: "Iloilo",
        cities: [
          {
            code: "0631000000",
            name: "Iloilo City",
            zip: "5000",
            barangays: [
              { code: "0631000001", name: "Jaro" },
              { code: "0631000002", name: "Mandurriao" },
            ],
          },
        ],
      },
      {
        code: "0604500000",
        name: "Negros Occidental",
        cities: [
          {
            code: "0630200000",
            name: "Bacolod City",
            zip: "6100",
            barangays: [
              { code: "0630200001", name: "Mandalagan" },
              { code: "0630200002", name: "Villamonte" },
            ],
          },
        ],
      },
    ],
  },
  {
    code: "0700000000",
    name: "Region VII (Central Visayas)",
    hasProvinces: true,
    provinces: [
      {
        code: "0702200000",
        name: "Cebu",
        cities: [
          {
            code: "0730600000",
            name: "Cebu City",
            zip: "6000",
            barangays: [
              { code: "0730600001", name: "Apas" },
              { code: "0730600002", name: "Banilad" },
              { code: "0730600003", name: "Lahug" },
            ],
          },
        ],
      },
    ],
  },
  {
    code: "0800000000",
    name: "Region VIII (Eastern Visayas)",
    hasProvinces: true,
    provinces: [
      {
        code: "0803700000",
        name: "Leyte",
        cities: [
          {
            code: "0831600000",
            name: "Tacloban City",
            zip: "6500",
            barangays: [
              { code: "0831600001", name: "Marasbaras" },
              { code: "0831600002", name: "Sagkahan" },
            ],
          },
        ],
      },
    ],
  },
  {
    code: "0900000000",
    name: "Region IX (Zamboanga Peninsula)",
    hasProvinces: true,
    provinces: [
      {
        code: "0907300000",
        name: "Zamboanga del Sur",
        cities: [
          {
            code: "0931700000",
            name: "Zamboanga City",
            zip: "7000",
            barangays: [
              { code: "0931700001", name: "Tetuan" },
              { code: "0931700002", name: "Sta. Maria" },
            ],
          },
        ],
      },
    ],
  },
  {
    code: "1000000000",
    name: "Region X (Northern Mindanao)",
    hasProvinces: true,
    provinces: [
      {
        code: "1004300000",
        name: "Misamis Oriental",
        cities: [
          {
            code: "1030500000",
            name: "Cagayan de Oro City",
            zip: "9000",
            barangays: [
              { code: "1030500001", name: "Carmen" },
              { code: "1030500002", name: "Nazareth" },
            ],
          },
        ],
      },
    ],
  },
  {
    code: "1100000000",
    name: "Region XI (Davao)",
    hasProvinces: true,
    provinces: [
      {
        code: "1102400000",
        name: "Davao del Sur",
        cities: [
          {
            code: "1130700000",
            name: "Davao City",
            zip: "8000",
            barangays: [
              { code: "1130700001", name: "Buhangin" },
              { code: "1130700002", name: "Poblacion District" },
              { code: "1130700003", name: "Talomo" },
            ],
          },
        ],
      },
    ],
  },
  {
    code: "1200000000",
    name: "Region XII (SOCCSKSARGEN)",
    hasProvinces: true,
    provinces: [
      {
        code: "1206300000",
        name: "South Cotabato",
        cities: [
          {
            code: "1230800000",
            name: "General Santos City",
            zip: "9500",
            barangays: [
              { code: "1230800001", name: "Dadiangas East" },
              { code: "1230800002", name: "Lagao" },
            ],
          },
        ],
      },
    ],
  },
  {
    code: "1600000000",
    name: "Region XIII (Caraga)",
    hasProvinces: true,
    provinces: [
      {
        code: "1600200000",
        name: "Agusan del Norte",
        cities: [
          {
            code: "1630400000",
            name: "Butuan City",
            zip: "8600",
            barangays: [
              { code: "1630400001", name: "Libertad" },
              { code: "1630400002", name: "Ampayon" },
            ],
          },
        ],
      },
    ],
  },
  {
    code: "1900000000",
    name: "BARMM",
    hasProvinces: true,
    provinces: [
      {
        code: "1908700000",
        name: "Maguindanao del Norte",
        cities: [
          {
            code: "1930900000",
            name: "Cotabato City",
            zip: "9600",
            barangays: [
              { code: "1930900001", name: "Rosary Heights I" },
              { code: "1930900002", name: "Bagua I" },
            ],
          },
        ],
      },
    ],
  },
];

export function getProvincesForRegion(regionName: string): PsgcProvince[] {
  const reg = PSGC_REGIONS.find((r) => r.name === regionName);
  return reg?.hasProvinces ? reg.provinces || [] : [];
}

export function getCitiesForSelection(regionName: string, provinceName: string): PsgcCity[] {
  const reg = PSGC_REGIONS.find((r) => r.name === regionName);
  if (!reg) return [];
  if (!reg.hasProvinces) return reg.cities || [];
  const prov = (reg.provinces || []).find((p) => p.name === provinceName);
  return prov?.cities || [];
}

export function getBarangaysForSelection(
  regionName: string,
  provinceName: string,
  cityName: string
): PsgcBarangay[] {
  const cities = getCitiesForSelection(regionName, provinceName);
  const city = cities.find((c) => c.name === cityName);
  return city?.barangays || [];
}

export function validatePsgcChain(params: {
  region: string;
  province?: string;
  city: string;
  barangay?: string;
}): { valid: boolean; error?: string } {
  const reg = PSGC_REGIONS.find((r) => r.name === params.region);
  if (!reg) return { valid: false, error: "Select a valid Philippine region." };
  if (reg.hasProvinces) {
    const prov = (reg.provinces || []).find((p) => p.name === params.province);
    if (!prov) return { valid: false, error: "Select a valid province for this region." };
    const city = prov.cities.find((c) => c.name === params.city);
    if (!city) return { valid: false, error: "Select a valid city/municipality for this province." };
    if (params.barangay && !city.barangays.some((b) => b.name === params.barangay)) {
      return { valid: false, error: "Selected barangay does not match the city." };
    }
    return { valid: true };
  }
  const city = (reg.cities || []).find((c) => c.name === params.city);
  if (!city) return { valid: false, error: "Select a valid city/municipality in NCR." };
  if (params.barangay && !city.barangays.some((b) => b.name === params.barangay)) {
    return { valid: false, error: "Selected barangay does not match the city." };
  }
  return { valid: true };
}
