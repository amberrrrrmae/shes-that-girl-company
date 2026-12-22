'use client';

import React, { useMemo } from 'react';
import {
  getPostalCodeOptions,
  PH_PSGC_REGIONS,
  PSGC_VERSION,
  PsgcAddressValue,
} from '@/lib/psgc-data';

interface PhAddressSelectorProps {
  value: PsgcAddressValue;
  onChange: (next: PsgcAddressValue) => void;
  variant?: 'storefront' | 'studio';
  showPostalCode?: boolean;
  legacyPostalCode?: string;
  errors?: Partial<Record<'region' | 'province' | 'city' | 'barangay' | 'postalCode', string>>;
}

export function PhAddressSelector({
  value,
  onChange,
  variant = 'storefront',
  showPostalCode = false,
  legacyPostalCode,
  errors,
}: PhAddressSelectorProps) {
  const selectedRegion = useMemo(
    () => PH_PSGC_REGIONS.find((r) => r.name === value.region) || null,
    [value.region]
  );

  const provinceOptions = useMemo(() => {
    if (!selectedRegion || !selectedRegion.hasProvinces) return [];
    return selectedRegion.provinces.map((p) => p.name);
  }, [selectedRegion]);

  const cityOptions = useMemo(() => {
    if (!selectedRegion) return [];
    if (!selectedRegion.hasProvinces) {
      return selectedRegion.provinces[0]?.cities || [];
    }
    const prov = selectedRegion.provinces.find((p) => p.name === value.province);
    return prov ? prov.cities : [];
  }, [selectedRegion, value.province]);

  const barangayOptions = useMemo(() => {
    const city = cityOptions.find((c) => c.name === value.city);
    return city ? city.barangays : [];
  }, [cityOptions, value.city]);

  const postalOptions = useMemo(
    () => getPostalCodeOptions(value.region, value.province, value.city, value.barangay),
    [value.region, value.province, value.city, value.barangay]
  );

  const hasLegacyMismatch = Boolean(
    showPostalCode &&
      legacyPostalCode &&
      postalOptions.length > 0 &&
      !postalOptions.some((o) => o.code === legacyPostalCode)
  );

  const resolveNextPostal = (
    region: string,
    province: string,
    city: string,
    barangay: string,
    currentPostal?: string
  ): string => {
    const opts = getPostalCodeOptions(region, province, city, barangay);
    if (opts.length === 1) return opts[0].code;
    if (opts.length > 1 && currentPostal && opts.some((o) => o.code === currentPostal)) {
      return currentPostal;
    }
    return '';
  };

  const isStudio = variant === 'studio';
  const labelCls = isStudio
    ? 'text-[10px] uppercase tracking-wider text-alabaster/60 block mb-1'
    : 'label-xs text-espresso/60 block mb-1';
  const selectCls = isStudio
    ? 'w-full h-9 bg-alabaster/5 border border-alabaster/20 px-2.5 text-[12px] text-alabaster focus:outline-none focus:border-terracotta disabled:opacity-45'
    : 'w-full h-11 border border-espresso/25 bg-alabaster px-3 text-[13px] text-espresso focus:outline-none focus:border-espresso disabled:opacity-45 cursor-pointer';
  const optCls = isStudio ? 'bg-espresso text-alabaster' : 'bg-alabaster text-espresso';

  return (
    <div className="space-y-3" data-psgc-version={PSGC_VERSION}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {/* Region */}
        <div>
          <label className={labelCls}>Region *</label>
          <select
            value={value.region}
            onChange={(e) => {
              const nextRegionName = e.target.value;
              onChange({
                region: nextRegionName,
                province: '',
                city: '',
                barangay: '',
                postalCode: '',
              });
            }}
            aria-label="Region"
            className={selectCls}
          >
            <option value="" className={optCls}>Select region</option>
            {PH_PSGC_REGIONS.map((r) => (
              <option key={r.code} value={r.name} className={optCls}>
                {r.name}
              </option>
            ))}
          </select>
          {errors?.region && (
            <p role="alert" className="text-red-700 text-[11px] mt-1">{errors.region}</p>
          )}
        </div>

        {/* Province (disabled / empty for NCR per official PSA hierarchy) */}
        <div>
          <label className={labelCls}>
            Province {selectedRegion && !selectedRegion.hasProvinces ? '(N/A · Direct HUC)' : '*'}
          </label>
          <select
            value={selectedRegion?.hasProvinces ? value.province : ''}
            disabled={!selectedRegion || !selectedRegion.hasProvinces}
            onChange={(e) =>
              onChange({
                ...value,
                province: e.target.value,
                city: '',
                barangay: '',
                postalCode: '',
              })
            }
            aria-label="Province"
            className={selectCls}
          >
            <option value="" className={optCls}>
              {!selectedRegion
                ? 'Select region first'
                : !selectedRegion.hasProvinces
                ? 'No provincial parent (NCR)'
                : 'Select province'}
            </option>
            {provinceOptions.map((provName) => (
              <option key={provName} value={provName} className={optCls}>
                {provName}
              </option>
            ))}
          </select>
          {errors?.province && (
            <p role="alert" className="text-red-700 text-[11px] mt-1">{errors.province}</p>
          )}
        </div>

        {/* City / Municipality */}
        <div>
          <label className={labelCls}>City / Municipality *</label>
          <select
            value={value.city}
            disabled={cityOptions.length === 0}
            onChange={(e) => {
              const nextCity = e.target.value;
              const nextPostal = resolveNextPostal(
                value.region,
                value.province,
                nextCity,
                '',
                value.postalCode
              );
              onChange({
                ...value,
                city: nextCity,
                barangay: '',
                postalCode: nextPostal,
              });
            }}
            aria-label="City / Municipality"
            className={selectCls}
          >
            <option value="" className={optCls}>
              {cityOptions.length === 0 ? 'Select region/province first' : 'Select city / municipality'}
            </option>
            {cityOptions.map((c) => (
              <option key={c.name} value={c.name} className={optCls}>
                {c.name}
              </option>
            ))}
          </select>
          {errors?.city && (
            <p role="alert" className="text-red-700 text-[11px] mt-1">{errors.city}</p>
          )}
        </div>

        {/* Barangay */}
        <div>
          <label className={labelCls}>Barangay *</label>
          <select
            value={value.barangay}
            disabled={barangayOptions.length === 0}
            onChange={(e) => {
              const nextBrgy = e.target.value;
              const nextPostal = resolveNextPostal(
                value.region,
                value.province,
                value.city,
                nextBrgy,
                value.postalCode
              );
              onChange({
                ...value,
                barangay: nextBrgy,
                postalCode: nextPostal,
              });
            }}
            aria-label="Barangay"
            className={selectCls}
          >
            <option value="" className={optCls}>
              {barangayOptions.length === 0 ? 'Select city first' : 'Select barangay'}
            </option>
            {barangayOptions.map((b) => (
              <option key={b} value={b} className={optCls}>
                {b}
              </option>
            ))}
          </select>
          {errors?.barangay && (
            <p role="alert" className="text-red-700 text-[11px] mt-1">{errors.barangay}</p>
          )}
        </div>

        {/* Dependent Postal Code Dropdown (directly below Barangay) */}
        {showPostalCode && (
          <div className="md:col-span-2">
            <label className={labelCls}>Postal Code *</label>
            <select
              value={value.postalCode || ''}
              disabled={!value.city || (postalOptions.length === 0 && !legacyPostalCode)}
              onChange={(e) =>
                onChange({
                  ...value,
                  postalCode: e.target.value,
                })
              }
              aria-label="Postal Code"
              className={selectCls}
            >
              {postalOptions.length === 0 && !legacyPostalCode ? (
                <option value="" className={optCls}>
                  {value.city
                    ? 'No verified PHLPost code available for this selection.'
                    : 'Select city / barangay first'}
                </option>
              ) : (
                <>
                  {postalOptions.length > 1 && (
                    <option value="" className={optCls}>
                      Select postal code
                    </option>
                  )}
                  {postalOptions.map((opt) => (
                    <option key={`${opt.code}-${opt.area}`} value={opt.code} className={optCls}>
                      {opt.code} — {opt.area}
                    </option>
                  ))}
                  {hasLegacyMismatch && legacyPostalCode && (
                    <option value={legacyPostalCode} className={optCls}>
                      {legacyPostalCode} — Saved (unverified, confirm or choose above)
                    </option>
                  )}
                  {postalOptions.length === 0 && legacyPostalCode && (
                    <option value={legacyPostalCode} className={optCls}>
                      {legacyPostalCode} — Saved (unverified)
                    </option>
                  )}
                </>
              )}
            </select>
            {hasLegacyMismatch && (
              <p role="status" className="text-[11px] text-terracotta mt-1">
                Saved code <strong>{legacyPostalCode}</strong> could not be verified for this location. Please confirm or select the correct PHLPost code.
              </p>
            )}
            {postalOptions.length === 0 && value.city && (
              <p role="status" className="text-[11px] text-espresso/60 mt-1">
                No verified PHLPost code available for this selection.
              </p>
            )}
            {errors?.postalCode && (
              <p role="alert" className="text-red-700 text-[11px] mt-1">{errors.postalCode}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
