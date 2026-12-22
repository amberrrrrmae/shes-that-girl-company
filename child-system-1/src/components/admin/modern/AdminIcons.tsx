import React from "react";

interface IconProps {
  className?: string;
}

export const DashboardIcon: React.FC<IconProps> = ({ className = "i" }) => (
  <svg className={className} aria-hidden="true" viewBox="0 0 24 24">
    <rect className="d" width="7" height="9" x="3" y="3" rx="2" />
    <rect className="d" width="7" height="5" x="14" y="3" rx="2" />
    <rect className="d" width="7" height="9" x="14" y="12" rx="2" />
    <rect className="d" width="7" height="5" x="3" y="16" rx="2" />
  </svg>
);

export const ProductsIcon: React.FC<IconProps> = ({ className = "i" }) => (
  <svg className={className} aria-hidden="true" viewBox="0 0 24 24">
    <path className="d" d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
    <path d="m3.3 7 8.7 5 8.7-5" />
    <path d="M12 22V12" />
  </svg>
);

export const InventoryIcon: React.FC<IconProps> = ({ className = "i" }) => (
  <svg className={className} aria-hidden="true" viewBox="0 0 24 24">
    <rect className="d" width="20" height="5" x="2" y="3" rx="1.5" />
    <path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8" />
    <path d="M10 12h4" />
  </svg>
);

export const OrdersIcon: React.FC<IconProps> = ({ className = "i" }) => (
  <svg className={className} aria-hidden="true" viewBox="0 0 24 24">
    <path className="d" d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
    <path d="M3 6h18" />
    <path d="M16 10a4 4 0 0 1-8 0" />
  </svg>
);

export const ShippingIcon: React.FC<IconProps> = ({ className = "i" }) => (
  <svg className={className} aria-hidden="true" viewBox="0 0 24 24">
    <path className="d" d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
    <path d="M15 18H9" />
    <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
    <circle cx="17" cy="18" r="2" />
    <circle cx="7" cy="18" r="2" />
  </svg>
);

export const CouponsIcon: React.FC<IconProps> = ({ className = "i" }) => (
  <svg className={className} aria-hidden="true" viewBox="0 0 24 24">
    <path className="d" d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z" />
    <circle cx="7.5" cy="7.5" r=".5" fill="currentColor" />
  </svg>
);

export const CustomersIcon: React.FC<IconProps> = ({ className = "i" }) => (
  <svg className={className} aria-hidden="true" viewBox="0 0 24 24">
    <circle className="d" cx="9" cy="7" r="4" />
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

export const RewardsIcon: React.FC<IconProps> = ({ className = "i" }) => (
  <svg className={className} aria-hidden="true" viewBox="0 0 24 24">
    <rect className="d" x="3" y="8" width="18" height="4" rx="1" />
    <path d="M12 8v13" />
    <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
    <path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
  </svg>
);

export const ServiceDeskIcon: React.FC<IconProps> = ({ className = "i" }) => (
  <svg className={className} aria-hidden="true" viewBox="0 0 24 24">
    <circle className="d" cx="12" cy="12" r="10" />
    <path d="m4.93 4.93 4.24 4.24" />
    <path d="m14.83 9.17 4.24-4.24" />
    <path d="m14.83 14.83 4.24 4.24" />
    <path d="m9.17 14.83-4.24 4.24" />
    <circle cx="12" cy="12" r="4" />
  </svg>
);

export const ReportsIcon: React.FC<IconProps> = ({ className = "i" }) => (
  <svg className={className} aria-hidden="true" viewBox="0 0 24 24">
    <path className="d" d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
    <path d="M14 2v4a2 2 0 0 0 2 2h4" />
    <path d="M10 9H8" />
    <path d="M16 13H8" />
    <path d="M16 17H8" />
  </svg>
);

export const AnalyticsIcon: React.FC<IconProps> = ({ className = "i" }) => (
  <svg className={className} aria-hidden="true" viewBox="0 0 24 24">
    <path d="M3 3v18h18" />
    <path d="M18 17V9" />
    <path d="M13 17V5" />
    <path d="M8 17v-3" />
  </svg>
);

export const SecurityIcon: React.FC<IconProps> = ({ className = "i" }) => (
  <svg className={className} aria-hidden="true" viewBox="0 0 24 24">
    <path className="d" d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
  </svg>
);

export const SettingsIcon: React.FC<IconProps> = ({ className = "i" }) => (
  <svg className={className} aria-hidden="true" viewBox="0 0 24 24">
    <line x1="21" x2="14" y1="4" y2="4" />
    <line x1="10" x2="3" y1="4" y2="4" />
    <line x1="21" x2="12" y1="12" y2="12" />
    <line x1="8" x2="3" y1="12" y2="12" />
    <line x1="21" x2="16" y1="20" y2="20" />
    <line x1="12" x2="3" y1="20" y2="20" />
    <line x1="14" x2="14" y1="2" y2="6" />
    <line x1="8" x2="8" y1="10" y2="14" />
    <line x1="16" x2="16" y1="18" y2="22" />
  </svg>
);

export const ChevronsUpDownIcon: React.FC<IconProps> = ({ className = "i" }) => (
  <svg className={className} aria-hidden="true" viewBox="0 0 24 24">
    <path d="m7 15 5 5 5-5" />
    <path d="m7 9 5-5 5 5" />
  </svg>
);

export const SearchIcon: React.FC<IconProps> = ({ className = "i" }) => (
  <svg className={className} aria-hidden="true" viewBox="0 0 24 24">
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </svg>
);

export const MailIcon: React.FC<IconProps> = ({ className = "i" }) => (
  <svg className={className} aria-hidden="true" viewBox="0 0 24 24">
    <rect className="d" width="20" height="16" x="2" y="4" rx="3" />
    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
  </svg>
);

export const BellIcon: React.FC<IconProps> = ({ className = "i" }) => (
  <svg className={className} aria-hidden="true" viewBox="0 0 24 24">
    <path className="d" d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
  </svg>
);

export const MoonIcon: React.FC<IconProps> = ({ className = "i" }) => (
  <svg className={className} aria-hidden="true" viewBox="0 0 24 24">
    <path className="d" d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
  </svg>
);

export const CheckIcon: React.FC<IconProps> = ({ className = "i" }) => (
  <svg className={className} aria-hidden="true" viewBox="0 0 24 24">
    <path d="M20 6 9 17l-5-5" />
  </svg>
);
