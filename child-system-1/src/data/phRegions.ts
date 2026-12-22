export const PH_REGIONS = [
  "NCR",
  "CAR",
  "Region I (Ilocos)",
  "Region II (Cagayan Valley)",
  "Region III (Central Luzon)",
  "Region IV-A (CALABARZON)",
  "MIMAROPA",
  "Region V (Bicol)",
  "Region VI (Western Visayas)",
  "Region VII (Central Visayas)",
  "Region VIII (Eastern Visayas)",
  "Region IX (Zamboanga Peninsula)",
  "Region X (Northern Mindanao)",
  "Region XI (Davao)",
  "Region XII (SOCCSKSARGEN)",
  "Region XIII (Caraga)",
  "BARMM",
] as const;

export type PhRegion = (typeof PH_REGIONS)[number];

const CITY_OR_PROVINCE_MAP: [RegExp, PhRegion][] = [
  [/ncr|metro manila|makati|manila|quezon city|taguig|bgc|pasig|mandaluyong|pasay|san juan|marikina|muntinlupa|paranaque|las pinas|caloocan|malabon|navotas|valenzuela|pateros/i, "NCR"],
  [/car|cordillera|baguio|benguet|ifugao|kalinga|apayao|abra|mountain province/i, "CAR"],
  [/ilocos|la union|pangasinan|vigan|laoag|dagupan|san fernando/i, "Region I (Ilocos)"],
  [/cagayan valley|tuguegarao|isabela|nueva vizcaya|quirino|batanes|santiago/i, "Region II (Cagayan Valley)"],
  [/central luzon|bulacan|pampanga|angeles|tarlac|zambales|olongapo|bataan|nueva ecija|aurora|clark|malolos|meycauayan/i, "Region III (Central Luzon)"],
  [/calabarzon|iv-a|cavite|laguna|batangas|rizal|quezon|antipolo|sta\.?\s?rosa|calamba|tagaytay|lucena|lipa|dasmarinas|bacoor/i, "Region IV-A (CALABARZON)"],
  [/mimaropa|palawan|puerto princesa|mindoro|marinduque|romblon/i, "MIMAROPA"],
  [/bicol|albay|legazpi|naga|camarines|sorsogon|catanduanes|masbate/i, "Region V (Bicol)"],
  [/western visayas|iloilo|bacolod|negros occidental|aklan|boracay|capiz|antique|guimaras/i, "Region VI (Western Visayas)"],
  [/central visayas|cebu|bohol|lapu-lapu|mandaue|negros oriental|dumaguete|siquijor|tagbilaran/i, "Region VII (Central Visayas)"],
  [/eastern visayas|tacloban|leyte|samar|ormoc|biliran/i, "Region VIII (Eastern Visayas)"],
  [/zamboanga|dipolog|pagadian|dapitan/i, "Region IX (Zamboanga Peninsula)"],
  [/northern mindanao|cagayan de oro|cdo|iligan|bukidnon|misamis|camiguin|lanao del norte|ozamiz/i, "Region X (Northern Mindanao)"],
  [/davao|tagum|digos|panabo|mati/i, "Region XI (Davao)"],
  [/soccsksargen|general santos|gensan|koronadal|cotabato|sarangani|sultan kudarat/i, "Region XII (SOCCSKSARGEN)"],
  [/caraga|butuan|surigao|agusan|dinagat/i, "Region XIII (Caraga)"],
  [/barmm|bangsamoro|marawi|maguindanao|basilan|sulu|tawi-tawi/i, "BARMM"],
];

export function normalizePhRegion(regionOrCity?: string, province?: string): PhRegion {
  const combined = `${regionOrCity || ""} ${province || ""}`.trim();
  if (!combined) return "NCR";
  for (const [rx, reg] of CITY_OR_PROVINCE_MAP) {
    if (rx.test(combined)) return reg;
  }
  return "NCR";
}
