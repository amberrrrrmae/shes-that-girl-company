import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Loader2, RefreshCw, Search, AlertCircle } from 'lucide-react';
import {
  INDEPENDENT_PROVINCE_OPTION,
  NCR_REGION_CODE,
  PhilippineAddressValue,
  PsgcBarangay,
  PsgcDataset,
  fetchBarangaysForCity,
  getCitiesForSelection,
  getProvincesForRegion,
  loadPsgcDataset,
  regionHasIndependentCities,
} from '../../lib/psgc';

interface OptionItem {
  value: string;
  label: string;
  sublabel?: string;
}

interface SearchableSelectProps {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  options: OptionItem[];
  disabled?: boolean;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  onChange: (value: string, option?: OptionItem) => void;
}

const SearchableSelect: React.FC<SearchableSelectProps> = ({
  id,
  label,
  value,
  placeholder,
  options,
  disabled,
  loading,
  error,
  onRetry,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const selected = options.find(o => o.value === value);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      o => o.label.toLowerCase().includes(q) || (o.sublabel || '').toLowerCase().includes(q)
    );
  }, [options, query]);

  useEffect(() => {
    if (open) {
      setHighlight(0);
      requestAnimationFrame(() => searchRef.current?.focus({ preventScroll: true }));
    } else {
      setQuery('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  const handleSelect = (opt: OptionItem) => {
    onChange(opt.value, opt);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <label htmlFor={id} className="block font-body text-xs font-semibold text-[#702044] mb-1">
        {label}
      </label>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          if (!disabled) setOpen(prev => !prev);
        }}
        className={`flex h-10 w-full items-center justify-between gap-2 rounded-xl border px-3 text-left font-body text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E86A9B] ${
          disabled
            ? 'cursor-not-allowed border-[#702044]/10 bg-[#FDF0F6]/70 text-[#702044]/50'
            : 'border-[#702044]/20 bg-white text-[#702044] hover:border-[#702044]/45'
        }`}
      >
        <span className={`min-w-0 truncate ${selected ? 'text-[#702044]' : 'text-[#702044]/50'}`}>
          {loading ? 'Loading…' : selected ? selected.label : placeholder}
        </span>
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#E86A9B]" />
        ) : (
          <ChevronDown
            className={`h-3.5 w-3.5 shrink-0 text-[#702044]/60 transition-transform ${
              open ? 'rotate-180' : ''
            }`}
          />
        )}
      </button>

      {error && (
        <div className="mt-1 flex items-center justify-between gap-2 text-[10.5px] font-semibold text-[#c52d5c]">
          <span className="min-w-0 truncate">{error}</span>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#c52d5c]/30 bg-white px-2 py-0.5 text-[10px] hover:bg-[#FBE4EE]"
            >
              <RefreshCw className="h-2.5 w-2.5" /> Retry
            </button>
          )}
        </div>
      )}

      {open && !disabled && (
        <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-[260] overflow-hidden rounded-xl border border-[#702044]/20 bg-[#FFFDF9] shadow-lift">
          {options.length > 6 && (
            <div className="flex items-center gap-2 border-b border-[#702044]/10 bg-[#FDF0F6]/70 px-2.5 py-2">
              <Search className="h-3.5 w-3.5 shrink-0 text-[#702044]/50" />
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={e => {
                  setQuery(e.target.value);
                  setHighlight(0);
                }}
                onKeyDown={e => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setHighlight(h => Math.min(filtered.length - 1, h + 1));
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setHighlight(h => Math.max(0, h - 1));
                  } else if (e.key === 'Enter') {
                    e.preventDefault();
                    if (filtered[highlight]) handleSelect(filtered[highlight]);
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    setOpen(false);
                  }
                }}
                placeholder={`Search ${label.replace(' *', '').toLowerCase()}…`}
                className="w-full bg-transparent font-body text-xs text-[#702044] placeholder:text-[#702044]/45 focus:outline-none"
              />
            </div>
          )}
          <ul role="listbox" className="max-h-52 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <li className="px-3 py-2.5 text-center font-body text-xs text-[#702044]/55">
                No matching locations
              </li>
            ) : (
              filtered.map((opt, idx) => {
                const isSel = opt.value === value;
                return (
                  <li key={opt.value}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSel}
                      onMouseEnter={() => setHighlight(idx)}
                      onClick={() => handleSelect(opt)}
                      className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left font-body text-xs transition-colors ${
                        isSel
                          ? 'bg-[#702044] text-[#FFF7FB] font-semibold'
                          : idx === highlight
                            ? 'bg-[#FBE4EE]/75 text-[#702044]'
                            : 'text-[#702044]/85 hover:bg-[#FBE4EE]/60'
                      }`}
                    >
                      <span className="min-w-0 truncate">{opt.label}</span>
                      {opt.sublabel && (
                        <span
                          className={`shrink-0 text-[10px] ${
                            isSel ? 'text-[#F6B4CE]' : 'text-[#702044]/45'
                          }`}
                        >
                          {opt.sublabel}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
};

export interface PhilippineAddressSelectorProps {
  value: PhilippineAddressValue;
  onChange: (next: PhilippineAddressValue) => void;
  idPrefix?: string;
  needsLegacyConfirmation?: boolean;
  legacyOriginalText?: string;
}

export const PhilippineAddressSelector: React.FC<PhilippineAddressSelectorProps> = ({
  value,
  onChange,
  idPrefix = 'ph-addr',
  needsLegacyConfirmation = false,
  legacyOriginalText,
}) => {
  const [dataset, setDataset] = useState<PsgcDataset | null>(null);
  const [loadError, setLoadError] = useState('');
  const [loadingDataset, setLoadingDataset] = useState(true);

  const [barangays, setBarangays] = useState<PsgcBarangay[]>([]);
  const [brgyLoading, setBrgyLoading] = useState(false);
  const [brgyError, setBrgyError] = useState('');
  const brgyReqRef = useRef(0);

  const fetchDataset = () => {
    setLoadingDataset(true);
    setLoadError('');
    loadPsgcDataset()
      .then(data => {
        setDataset(data);
        setLoadingDataset(false);
      })
      .catch(err => {
        setLoadError(err?.message || 'Unable to load official Philippine address list.');
        setLoadingDataset(false);
      });
  };

  useEffect(() => {
    fetchDataset();
  }, []);

  const loadBarangays = (cityCode: string) => {
    if (!dataset || !cityCode) {
      setBarangays([]);
      setBrgyError('');
      setBrgyLoading(false);
      return;
    }
    const seq = ++brgyReqRef.current;
    setBrgyLoading(true);
    setBrgyError('');
    fetchBarangaysForCity(dataset, cityCode).then(res => {
      if (seq !== brgyReqRef.current) return; // Ignore stale response after parent change
      setBrgyLoading(false);
      if (res.error) {
        setBarangays([]);
        setBrgyError(res.error);
      } else {
        setBarangays(res.data);
      }
    });
  };

  useEffect(() => {
    if (dataset && value.city_code) {
      loadBarangays(value.city_code);
    } else {
      brgyReqRef.current += 1;
      setBarangays([]);
      setBrgyError('');
      setBrgyLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset, value.city_code]);

  const regionOptions: OptionItem[] = useMemo(
    () =>
      (dataset?.regions || []).map(r => ({
        value: r.code,
        label: r.label,
      })),
    [dataset]
  );

  const isNcr = value.region_code === NCR_REGION_CODE;
  const hasIndependent = Boolean(
    dataset && value.region_code && regionHasIndependentCities(dataset, value.region_code)
  );

  const provinceOptions: OptionItem[] = useMemo(() => {
    if (!dataset || !value.region_code || isNcr) return [];
    const list: OptionItem[] = getProvincesForRegion(dataset, value.region_code).map(p => ({
      value: p.code,
      label: p.name,
    }));
    if (hasIndependent) {
      list.unshift({
        value: INDEPENDENT_PROVINCE_OPTION,
        label: 'Independent city (No province)',
        sublabel: 'HUC / ICC',
      });
    }
    return list;
  }, [dataset, value.region_code, isNcr, hasIndependent]);

  const selectedProvinceDropdownValue = isNcr
    ? ''
    : value.province_code === null && value.region_code && hasIndependent
      ? INDEPENDENT_PROVINCE_OPTION
      : value.province_code || '';

  const cityOptions: OptionItem[] = useMemo(() => {
    if (!dataset || !value.region_code) return [];
    if (!isNcr && !selectedProvinceDropdownValue) return [];
    return getCitiesForSelection(
      dataset,
      value.region_code,
      isNcr ? null : selectedProvinceDropdownValue
    ).map(c => ({
      value: c.code,
      label: c.name,
      sublabel: c.isIndependent ? 'Independent' : c.isCity ? 'City' : 'Mun.',
    }));
  }, [dataset, value.region_code, isNcr, selectedProvinceDropdownValue]);

  const barangayOptions: OptionItem[] = useMemo(
    () =>
      barangays.map(b => ({
        value: b.code,
        label: b.name,
      })),
    [barangays]
  );

  if (loadError) {
    return (
      <div className="rounded-2xl border border-[#c52d5c]/30 bg-[#FBE4EE]/60 p-3 text-xs text-[#702044] flex items-center justify-between gap-3">
        <span className="flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-[#c52d5c] shrink-0" />
          <span>{loadError}</span>
        </span>
        <button
          type="button"
          onClick={fetchDataset}
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#702044] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#4E122D]"
        >
          <RefreshCw className="h-3 w-3" /> Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {needsLegacyConfirmation && (
        <div className="rounded-xl border border-[#E86A9B]/45 bg-[#FDF0F6] px-3 py-2 text-[11px] text-[#702044]">
          <p className="font-semibold">Please confirm your exact location</p>
          {legacyOriginalText && (
            <p className="mt-0.5 text-[#702044]/70">Saved text: {legacyOriginalText}</p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* 1. Region */}
        <SearchableSelect
          id={`${idPrefix}-region`}
          label="Region *"
          value={value.region_code || ''}
          placeholder="Select region"
          options={regionOptions}
          loading={loadingDataset}
          onChange={(code, opt) => {
            const nextIsNcr = code === NCR_REGION_CODE;
            onChange({
              region: opt?.label || '',
              region_code: code,
              province: '',
              province_code: nextIsNcr ? null : undefined,
              city: '',
              city_code: undefined,
              barangay: '',
              barangay_code: undefined,
            });
          }}
        />

        {/* 2. Province */}
        <SearchableSelect
          id={`${idPrefix}-province`}
          label={isNcr ? 'Province (Not applicable)' : 'Province *'}
          value={selectedProvinceDropdownValue}
          placeholder={
            !value.region_code
              ? 'Select region first'
              : isNcr
                ? 'Not applicable (NCR)'
                : 'Select province'
          }
          options={provinceOptions}
          disabled={!value.region_code || isNcr || loadingDataset}
          onChange={(code, opt) => {
            const isIndep = code === INDEPENDENT_PROVINCE_OPTION;
            onChange({
              ...value,
              province: isIndep ? '' : opt?.label || '',
              province_code: isIndep ? null : code,
              city: '',
              city_code: undefined,
              barangay: '',
              barangay_code: undefined,
            });
          }}
        />

        {/* 3. City / Municipality */}
        <SearchableSelect
          id={`${idPrefix}-city`}
          label="City / Municipality *"
          value={value.city_code || ''}
          placeholder={
            !value.region_code
              ? 'Select region first'
              : !isNcr && !selectedProvinceDropdownValue
                ? 'Select province first'
                : 'Select city / municipality'
          }
          options={cityOptions}
          disabled={!value.region_code || (!isNcr && !selectedProvinceDropdownValue) || loadingDataset}
          onChange={(code, opt) => {
            onChange({
              ...value,
              city: opt?.label || '',
              city_code: code,
              barangay: '',
              barangay_code: undefined,
            });
          }}
        />

        {/* 4. Barangay */}
        <SearchableSelect
          id={`${idPrefix}-barangay`}
          label="Barangay *"
          value={value.barangay_code || ''}
          placeholder={
            !value.city_code
              ? 'Select city first'
              : brgyLoading
                ? 'Loading barangays…'
                : 'Select barangay'
          }
          options={barangayOptions}
          disabled={!value.city_code || brgyLoading}
          loading={brgyLoading}
          error={brgyError}
          onRetry={() => value.city_code && loadBarangays(value.city_code)}
          onChange={(code, opt) => {
            onChange({
              ...value,
              barangay: opt?.label || '',
              barangay_code: code,
            });
          }}
        />
      </div>
    </div>
  );
};
