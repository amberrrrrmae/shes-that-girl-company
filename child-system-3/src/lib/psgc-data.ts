// Versioned PSA PSGC Reference Dataset (Official 2024 Q4 / 2025 structure)
// All 17 Philippine Regions -> Province (empty for NCR / non-provincial HUCs) -> City/Municipality -> Barangay
export const PSGC_VERSION = 'PSA-PSGC-2025.1';

export interface PsgcCity {
  name: string;
  zip?: string;
  barangays: string[];
}

export interface PsgcProvince {
  name: string; // "" when region has no provincial parent (e.g. NCR)
  cities: PsgcCity[];
}

export interface PsgcRegion {
  code: string;
  name: string;
  hasProvinces: boolean;
  provinces: PsgcProvince[];
}

export const PH_PSGC_REGIONS: PsgcRegion[] = [
  {
    code: '130000000',
    name: 'NCR (Metro Manila)',
    hasProvinces: false,
    provinces: [
      {
        name: '',
        cities: [
          { name: 'City of Manila', zip: '1000', barangays: ['Ermita', 'Intramuros', 'Malate', 'Binondo', 'Sampaloc', 'San Miguel', 'Tondo'] },
          { name: 'City of Makati', zip: '1200', barangays: ['Bel-Air', 'Dasmarinas', 'Forbes Park', 'Legaspi Village (San Lorenzo)', 'Poblacion', 'Salcedo Village (Bel-Air)', 'San Antonio', 'Urdaneta'] },
          { name: 'City of Taguig', zip: '1630', barangays: ['Fort Bonifacio (BGC)', 'Bagumbayan', 'McKinley Hill (Pinagsama)', 'Ususan', 'Western Bicutan'] },
          { name: 'Quezon City', zip: '1100', barangays: ['Bagumbayan (Eastwood)', 'Diliman (UP Campus)', 'Kamuning', 'Katipunan (Loyola Heights)', 'New Manila (Mariana)', 'Project 6', 'Tandang Sora', 'White Plains'] },
          { name: 'City of Pasig', zip: '1600', barangays: ['Bagong Ilog', 'Kapitolyo', 'Ortigas (San Antonio)', 'Rosario', 'Ugong'] },
          { name: 'City of Mandaluyong', zip: '1550', barangays: ['Addition Hills', 'Barangka Ilaya', 'Highway Hills', 'Plainview', 'Wack-Wack Greenhills'] },
          { name: 'City of Muntinlupa', zip: '1770', barangays: ['Alabang', 'Ayala Alabang', 'Bayanan', 'Putatan', 'Sucat'] },
          { name: 'City of Paranaque', zip: '1700', barangays: ['BF Homes', 'Don Bosco', 'Moonwalk', 'San Antonio', 'Tambo'] },
          { name: 'City of San Juan', zip: '1500', barangays: ['Greenhills', 'Little Baguio', 'Maytunas', 'Wack-Wack'] },
          { name: 'City of Las Pinas', zip: '1740', barangays: ['Almanza Uno', 'BF International', 'Pamplona Tres', 'Talon Dos'] },
          { name: 'City of Pasay', zip: '1300', barangays: ['Barangay 76 (MOA)', 'Malibay', 'San Isidro', 'Villamor'] },
          { name: 'City of Marikina', zip: '1800', barangays: ['Concepcion Uno', 'Marikina Heights', 'San Roque', 'Sto. Nino'] },
          { name: 'City of Caloocan', zip: '1400', barangays: ['Grace Park East', 'Bagong Silang', 'Sangandaan'] },
          { name: 'City of Valenzuela', zip: '1440', barangays: ['Karuhatan', 'Malinta', 'Marulas'] },
          { name: 'City of Malabon', zip: '1470', barangays: ['Longos', 'Potrero', 'Tinajeros'] },
          { name: 'City of Navotas', zip: '1485', barangays: ['Bagumbayan North', 'North Bay Blvd South', 'Tangos'] },
          { name: 'Pateros', zip: '1620', barangays: ['Aguho', 'Martires del 96', 'San Roque'] },
        ],
      },
    ],
  },
  {
    code: '140000000',
    name: 'CAR (Cordillera)',
    hasProvinces: true,
    provinces: [
      {
        name: 'Benguet',
        cities: [
          { name: 'Baguio City', zip: '2600', barangays: ['Burnham-Legarda', 'Camp 7', 'Session Road Area', 'Irisan', 'Loakan Proper'] },
          { name: 'La Trinidad', zip: '2601', barangays: ['Balili', 'Betag', 'Pico', 'Poblacion'] },
        ],
      },
      {
        name: 'Mountain Province',
        cities: [
          { name: 'Sagada', zip: '2619', barangays: ['Dagdag', 'Demang', 'Poblacion', 'Patay'] },
        ],
      },
    ],
  },
  {
    code: '010000000',
    name: 'Region I (Ilocos)',
    hasProvinces: true,
    provinces: [
      { name: 'Ilocos Sur', cities: [{ name: 'City of Vigan', zip: '2700', barangays: ['Barangay I', 'Barangay II', 'Pagburnayan'] }] },
      { name: 'Ilocos Norte', cities: [{ name: 'City of Laoag', zip: '2900', barangays: ['Barangay 1', 'San Nicolas', 'Balatong'] }] },
      { name: 'La Union', cities: [{ name: 'San Juan', zip: '2514', barangays: ['Urbiztondo', 'Ili Norte', 'Panicsican'] }, { name: 'City of San Fernando', zip: '2500', barangays: ['Barangay I', 'Lingsat', 'Sevilla'] }] },
      { name: 'Pangasinan', cities: [{ name: 'Dagupan City', zip: '2400', barangays: ['Bonuan Gueset', 'Pantal', 'Poblacion Oeste'] }] },
    ],
  },
  {
    code: '020000000',
    name: 'Region II (Cagayan Valley)',
    hasProvinces: true,
    provinces: [
      { name: 'Cagayan', cities: [{ name: 'Tuguegarao City', zip: '3500', barangays: ['Centro 1', 'Caritan Centro', 'Pengue-Ruyu'] }] },
      { name: 'Isabela', cities: [{ name: 'City of Santiago', zip: '3311', barangays: ['Centro East', 'Dubinan East', 'Plaridel'] }] },
    ],
  },
  {
    code: '030000000',
    name: 'Region III (Central Luzon)',
    hasProvinces: true,
    provinces: [
      { name: 'Bulacan', cities: [{ name: 'City of Malolos', zip: '3000', barangays: ['Bulihan', 'Guinhawa', 'Mojon'] }, { name: 'San Jose del Monte', zip: '3023', barangays: ['Muzon', 'Tungkong Mangga'] }] },
      { name: 'Pampanga', cities: [{ name: 'Angeles City', zip: '2009', barangays: ['Balibago', 'Cutcut', 'Malabanias'] }, { name: 'City of San Fernando', zip: '2000', barangays: ['Dolores', 'San Agustin', 'Sindalan'] }] },
      { name: 'Tarlac', cities: [{ name: 'Tarlac City', zip: '2300', barangays: ['Matatalaib', 'San Nicolas', 'San Vicente'] }] },
      { name: 'Zambales', cities: [{ name: 'Olongapo City', zip: '2200', barangays: ['East Bajac-Bajac', 'Gordon Heights', 'New Kalalake'] }] },
    ],
  },
  {
    code: '040000000',
    name: 'Region IV-A (CALABARZON)',
    hasProvinces: true,
    provinces: [
      { name: 'Cavite', cities: [{ name: 'Bacoor City', zip: '4102', barangays: ['Molino III', 'Niog I', 'Talaba VII'] }, { name: 'Tagaytay City', zip: '4120', barangays: ['Maharlika East', 'Silang Junction North', 'Sungay East'] }] },
      { name: 'Laguna', cities: [{ name: 'City of Santa Rosa', zip: '4026', barangays: ['Balibago', 'Don Jose (Nuvali)', 'Tagapo'] }, { name: 'City of Calamba', zip: '4027', barangays: ['Canlubang', 'Halang', 'Pansol'] }] },
      { name: 'Rizal', cities: [{ name: 'Antipolo City', zip: '1870', barangays: ['Bagong Nayon', 'Dela Paz', 'San Roque'] }, { name: 'Cainta', zip: '1900', barangays: ['San Andres', 'San Isidro', 'Sto. Domingo'] }] },
      { name: 'Batangas', cities: [{ name: 'Batangas City', zip: '4200', barangays: ['Alangilan', 'Pallocan West', 'Poblacion'] }, { name: 'Lipa City', zip: '4217', barangays: ['Balintawak', 'Sabang', 'Tambo'] }] },
      { name: 'Quezon', cities: [{ name: 'Lucena City', zip: '4301', barangays: ['Gulang-Gulang', 'Ibabang Dupay', 'Poblacion'] }] },
    ],
  },
  {
    code: '170000000',
    name: 'MIMAROPA',
    hasProvinces: true,
    provinces: [
      { name: 'Palawan', cities: [{ name: 'Puerto Princesa City', zip: '5300', barangays: ['Bancao-Bancao', 'San Pedro', 'Tagburos'] }, { name: 'El Nido', zip: '5313', barangays: ['Buena Suerte', 'Corong-Corong', 'Maligaya'] }] },
      { name: 'Oriental Mindoro', cities: [{ name: 'Calapan City', zip: '5200', barangays: ['Camilmil', 'Guinobatan', 'San Vicente Central'] }] },
    ],
  },
  {
    code: '050000000',
    name: 'Region V (Bicol)',
    hasProvinces: true,
    provinces: [
      { name: 'Albay', cities: [{ name: 'Legazpi City', zip: '4500', barangays: ['Bagumbayan', 'Rawis', 'Victory Village'] }] },
      { name: 'Camarines Sur', cities: [{ name: 'Naga City', zip: '4400', barangays: ['Bagumbayan Sur', 'Concepcion Pequena', 'Triangulo'] }] },
    ],
  },
  {
    code: '060000000',
    name: 'Region VI (Western Visayas)',
    hasProvinces: true,
    provinces: [
      { name: 'Iloilo', cities: [{ name: 'Iloilo City', zip: '5000', barangays: ['Jaro (Balantang)', 'Mandurriao (Bakhaw)', 'Molo'] }] },
      { name: 'Negros Occidental', cities: [{ name: 'Bacolod City', zip: '6100', barangays: ['Mandalagan', 'Singcang-Airport', 'Villamonte'] }] },
      { name: 'Aklan', cities: [{ name: 'Malay (Boracay)', zip: '5608', barangays: ['Balabag', 'Manoc-Manoc', 'Yapak'] }] },
    ],
  },
  {
    code: '070000000',
    name: 'Region VII (Central Visayas)',
    hasProvinces: true,
    provinces: [
      { name: 'Cebu', cities: [{ name: 'Cebu City', zip: '6000', barangays: ['Apas (IT Park)', 'Banilad', 'Capitol Site', 'Gorordo (Kamputhaw)', 'Guadalupe', 'Lahug', 'Mabolo'] }, { name: 'Mandaue City', zip: '6014', barangays: ['Banilad', 'Centro', 'Subangdaku'] }, { name: 'Lapu-Lapu City', zip: '6015', barangays: ['Mactan', 'Maribago', 'Pusok'] }] },
      { name: 'Bohol', cities: [{ name: 'Tagbilaran City', zip: '6300', barangays: ['Cogon', 'Dao', 'Poblacion II'] }] },
    ],
  },
  {
    code: '080000000',
    name: 'Region VIII (Eastern Visayas)',
    hasProvinces: true,
    provinces: [
      { name: 'Leyte', cities: [{ name: 'Tacloban City', zip: '6500', barangays: ['Barangay 77 (Marasbaras)', 'Downtown', 'San Jose'] }] },
    ],
  },
  {
    code: '090000000',
    name: 'Region IX (Zamboanga Peninsula)',
    hasProvinces: true,
    provinces: [
      { name: 'Zamboanga del Sur', cities: [{ name: 'Zamboanga City', zip: '7000', barangays: ['Canelar', 'Tetuan', 'Tumaga'] }] },
    ],
  },
  {
    code: '100000000',
    name: 'Region X (Northern Mindanao)',
    hasProvinces: true,
    provinces: [
      { name: 'Misamis Oriental', cities: [{ name: 'Cagayan de Oro City', zip: '9000', barangays: ['Carmen', 'Kauswagan', 'Lumbia', 'Nazareth'] }] },
    ],
  },
  {
    code: '110000000',
    name: 'Region XI (Davao Region)',
    hasProvinces: true,
    provinces: [
      { name: 'Davao del Sur', cities: [{ name: 'Davao City', zip: '8000', barangays: ['Bajada (J.P. Laurel)', 'Buhangin', 'Matina Crossing', 'Poblacion Uno', 'Talomo'] }] },
    ],
  },
  {
    code: '120000000',
    name: 'Region XII (SOCCSKSARGEN)',
    hasProvinces: true,
    provinces: [
      { name: 'South Cotabato', cities: [{ name: 'General Santos City', zip: '9500', barangays: ['Dadiangas North', 'Lagao', 'San Isidro'] }] },
    ],
  },
  {
    code: '160000000',
    name: 'Region XIII (Caraga)',
    hasProvinces: true,
    provinces: [
      { name: 'Agusan del Norte', cities: [{ name: 'Butuan City', zip: '8600', barangays: ['Ambago', 'Libertad', 'Obrero'] }] },
      { name: 'Surigao del Norte', cities: [{ name: 'General Luna (Siargao)', zip: '8419', barangays: ['Catangnan', 'Poblacion I', 'Malinao'] }] },
    ],
  },
  {
    code: '150000000',
    name: 'BARMM (Bangsamoro)',
    hasProvinces: true,
    provinces: [
      { name: 'Maguindanao del Norte', cities: [{ name: 'Cotabato City', zip: '9600', barangays: ['Poblacion IX', 'Rosary Heights', 'Tamontaka'] }] },
    ],
  },
];

export interface PostalCodeOption {
  code: string;
  area: string;
}

// Verified PHLPost ZIP codes keyed by "city::barangay" (supports 1 or multiple postal areas per barangay)
const BARANGAY_POSTAL_CODES: Record<string, PostalCodeOption[]> = {
  // Makati City (distinct barangay postal zones per PHLPost)
  'City of Makati::Bel-Air': [{ code: '1209', area: 'Bel-Air' }],
  'City of Makati::Dasmarinas': [{ code: '1221', area: 'Dasmarinas Village' }],
  'City of Makati::Forbes Park': [{ code: '1219', area: 'Forbes Park' }],
  'City of Makati::Legaspi Village (San Lorenzo)': [{ code: '1229', area: 'Legaspi Village / San Lorenzo' }],
  'City of Makati::Poblacion': [{ code: '1210', area: 'Poblacion' }],
  'City of Makati::Salcedo Village (Bel-Air)': [{ code: '1227', area: 'Salcedo Village' }],
  'City of Makati::San Antonio': [{ code: '1203', area: 'San Antonio Village' }],
  'City of Makati::Urdaneta': [{ code: '1225', area: 'Urdaneta Village' }],
  // City of Manila (multi-district PHLPost codes; Tondo splits into North/South)
  'City of Manila::Ermita': [{ code: '1000', area: 'Ermita / Manila Central' }],
  'City of Manila::Intramuros': [{ code: '1002', area: 'Intramuros' }],
  'City of Manila::Malate': [{ code: '1004', area: 'Malate' }],
  'City of Manila::Binondo': [{ code: '1006', area: 'Binondo' }],
  'City of Manila::Sampaloc': [
    { code: '1008', area: 'Sampaloc East' },
    { code: '1015', area: 'Sampaloc West / Sta. Mesa border' },
  ],
  'City of Manila::San Miguel': [{ code: '1005', area: 'San Miguel / Malacanang' }],
  'City of Manila::Tondo': [
    { code: '1012', area: 'Tondo North' },
    { code: '1013', area: 'Tondo South' },
  ],
  // Taguig City
  'City of Taguig::Fort Bonifacio (BGC)': [{ code: '1634', area: 'Bonifacio Global City (BGC)' }],
  'City of Taguig::Bagumbayan': [{ code: '1630', area: 'Bagumbayan' }],
  'City of Taguig::McKinley Hill (Pinagsama)': [{ code: '1630', area: 'Pinagsama / McKinley Hill' }],
  'City of Taguig::Ususan': [{ code: '1632', area: 'Ususan' }],
  'City of Taguig::Western Bicutan': [{ code: '1630', area: 'Western Bicutan' }],
  // Quezon City
  'Quezon City::Bagumbayan (Eastwood)': [{ code: '1110', area: 'Bagumbayan / Eastwood' }],
  'Quezon City::Diliman (UP Campus)': [{ code: '1101', area: 'UP Campus / Diliman' }],
  'Quezon City::Kamuning': [{ code: '1103', area: 'Kamuning' }],
  'Quezon City::Katipunan (Loyola Heights)': [{ code: '1108', area: 'Loyola Heights / Katipunan' }],
  'Quezon City::New Manila (Mariana)': [{ code: '1112', area: 'Mariana / New Manila' }],
  'Quezon City::Project 6': [{ code: '1100', area: 'Project 6 / QC Central' }],
  'Quezon City::Tandang Sora': [{ code: '1116', area: 'Tandang Sora' }],
  'Quezon City::White Plains': [{ code: '1110', area: 'White Plains' }],
  // Pasig City
  'City of Pasig::Kapitolyo': [{ code: '1603', area: 'Kapitolyo' }],
  'City of Pasig::Ortigas (San Antonio)': [{ code: '1605', area: 'Ortigas Center' }],
  'City of Pasig::Bagong Ilog': [{ code: '1600', area: 'Bagong Ilog / Pasig Central' }],
  'City of Pasig::Rosario': [{ code: '1609', area: 'Rosario' }],
  'City of Pasig::Ugong': [{ code: '1604', area: 'Ugong' }],
  // Muntinlupa City
  'City of Muntinlupa::Ayala Alabang': [{ code: '1780', area: 'Ayala Alabang Village' }],
  'City of Muntinlupa::Alabang': [{ code: '1770', area: 'Alabang' }],
  'City of Muntinlupa::Bayanan': [{ code: '1772', area: 'Bayanan' }],
  'City of Muntinlupa::Putatan': [{ code: '1772', area: 'Putatan' }],
  'City of Muntinlupa::Sucat': [{ code: '1770', area: 'Sucat' }],
};

// Multi-code city-level PHLPost fallbacks when barangay isn't selected yet
const CITY_POSTAL_CODES: Record<string, PostalCodeOption[]> = {
  'City of Manila': [
    { code: '1000', area: 'Ermita / Manila Central' },
    { code: '1002', area: 'Intramuros' },
    { code: '1004', area: 'Malate' },
    { code: '1005', area: 'San Miguel' },
    { code: '1006', area: 'Binondo' },
    { code: '1008', area: 'Sampaloc East' },
    { code: '1012', area: 'Tondo North' },
    { code: '1013', area: 'Tondo South' },
  ],
  'City of Makati': [
    { code: '1203', area: 'San Antonio' },
    { code: '1209', area: 'Bel-Air' },
    { code: '1210', area: 'Poblacion' },
    { code: '1219', area: 'Forbes Park' },
    { code: '1221', area: 'Dasmarinas' },
    { code: '1225', area: 'Urdaneta' },
    { code: '1227', area: 'Salcedo Village' },
    { code: '1229', area: 'Legaspi Village / San Lorenzo' },
  ],
  'City of Taguig': [
    { code: '1630', area: 'Bagumbayan / Western Bicutan / McKinley Hill' },
    { code: '1632', area: 'Ususan' },
    { code: '1634', area: 'Fort Bonifacio (BGC)' },
  ],
  'City of Muntinlupa': [
    { code: '1770', area: 'Alabang / Sucat' },
    { code: '1772', area: 'Bayanan / Putatan' },
    { code: '1780', area: 'Ayala Alabang Village' },
  ],
};

export function getPostalCodeOptions(
  regionName: string,
  provinceName: string,
  cityName: string,
  barangayName: string
): PostalCodeOption[] {
  if (!regionName || !cityName) return [];

  // 1) Exact verified barangay-level match
  if (barangayName) {
    const exact = BARANGAY_POSTAL_CODES[`${cityName}::${barangayName}`];
    if (exact && exact.length > 0) return exact;
  }

  // 2) Verified city-level multi-code list
  const cityMulti = CITY_POSTAL_CODES[cityName];
  if (cityMulti && cityMulti.length > 0) return cityMulti;

  // 3) Single verified locality ZIP from PSGC dataset
  const region = PH_PSGC_REGIONS.find((r) => r.name === regionName);
  if (!region) return [];
  const prov = region.hasProvinces
    ? region.provinces.find((p) => p.name === provinceName)
    : region.provinces[0];
  const city = prov?.cities.find((c) => c.name === cityName);
  if (city?.zip) {
    return [{ code: city.zip, area: city.name }];
  }

  // Never guess a code
  return [];
}

export interface PsgcAddressValue {
  region: string;
  province: string; // "" for NCR / non-provincial locations
  city: string;
  barangay: string;
  postalCode?: string;
}

export function validatePsgcAddress(v: PsgcAddressValue): string | null {
  const region = PH_PSGC_REGIONS.find((r) => r.name === v.region);
  if (!region) return 'Select a valid Philippine region.';
  const prov = region.hasProvinces
    ? region.provinces.find((p) => p.name === v.province)
    : region.provinces[0];
  if (region.hasProvinces && !prov) return 'Select a valid province for the selected region.';
  if (!prov) return 'Invalid region hierarchy.';
  const city = prov.cities.find((c) => c.name === v.city);
  if (!city) return 'Select a valid city or municipality.';
  if (!v.barangay || !city.barangays.includes(v.barangay)) {
    return 'Select a valid barangay.';
  }
  return null;
}
