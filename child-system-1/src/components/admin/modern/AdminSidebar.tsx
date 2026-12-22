import React from "react";
import {
  AnalyticsIcon,
  ChevronsUpDownIcon,
  CouponsIcon,
  CustomersIcon,
  DashboardIcon,
  InventoryIcon,
  OrdersIcon,
  ProductsIcon,
  ReportsIcon,
  RewardsIcon,
  ServiceDeskIcon,
  SettingsIcon,
  ShippingIcon,
} from "./AdminIcons";

export interface NavGroup {
  title: string;
  items: { id: string; label: string }[];
}

export const MODERN_NAV_GROUPS: NavGroup[] = [
  {
    title: "Overview",
    items: [{ id: "dashboard", label: "Dashboard" }],
  },
  {
    title: "Commerce",
    items: [
      { id: "products", label: "Products & catalog" },
      { id: "inventory", label: "Inventory & stock" },
      { id: "orders", label: "Orders" },
      { id: "shipping", label: "Shipping" },
      { id: "coupons", label: "Coupons & vouchers" },
    ],
  },
  {
    title: "People",
    items: [
      { id: "customers", label: "Customers" },
      { id: "rewards", label: "Rewards & credits" },
      { id: "desk", label: "Service desk" },
    ],
  },
  {
    title: "Insights",
    items: [
      { id: "reports", label: "Reports" },
      { id: "analytics", label: "Analytics" },
    ],
  },
  {
    title: "System",
    items: [
      { id: "settings", label: "Settings & admin" },
    ],
  },
];

const renderNavIcon = (id: string) => {
  switch (id) {
    case "dashboard":
      return <DashboardIcon />;
    case "products":
      return <ProductsIcon />;
    case "inventory":
      return <InventoryIcon />;
    case "orders":
      return <OrdersIcon />;
    case "shipping":
      return <ShippingIcon />;
    case "coupons":
      return <CouponsIcon />;
    case "customers":
      return <CustomersIcon />;
    case "rewards":
      return <RewardsIcon />;
    case "desk":
      return <ServiceDeskIcon />;
    case "reports":
      return <ReportsIcon />;
    case "analytics":
      return <AnalyticsIcon />;
    case "settings":
    default:
      return <SettingsIcon />;
  }
};

interface AdminSidebarProps {
  activeModule: string;
  onSelectModule: (id: string) => void;
  userName: string;
  userRole: string;
  profileMenuOpen: boolean;
  onToggleProfileMenu: () => void;
  onCloseProfileMenu: () => void;
  onLogout: () => Promise<void> | void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  activeModule,
  onSelectModule,
  userName,
  userRole,
  profileMenuOpen,
  onToggleProfileMenu,
  onCloseProfileMenu,
  onLogout,
}) => {
  const initials = userName
    ? userName
        .split(" ")
        .filter(Boolean)
        .map((w) => w[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "ER";

  return (
    <aside className="side relative" aria-label="Atelier Backstage Sidebar">
      <div className="brand">
        <div className="logo">P</div>
        <div>
          <b>Atelier Backstage</b>
          <span>Poise on Paper</span>
        </div>
      </div>

      <nav className="nav" aria-label="Main">
        {MODERN_NAV_GROUPS.map((group) => (
          <React.Fragment key={group.title}>
            <div className="grp">{group.title}</div>
            {group.items.map((item) => {
              const isActive = activeModule === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className="item"
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => {
                    onSelectModule(item.id);
                    onCloseProfileMenu();
                  }}
                >
                  {renderNavIcon(item.id)}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </React.Fragment>
        ))}
      </nav>

      {profileMenuOpen && (
        <div
          className="absolute bottom-[74px] left-3 right-3 rounded-2xl p-1.5 z-50"
          style={{
            background: "var(--card)",
            boxShadow: "0 0 0 1px var(--line), 0 24px 48px -32px rgba(60, 30, 20, 0.25)",
          }}
        >
          <button
            type="button"
            onClick={() => {
              onSelectModule("settings");
              onCloseProfileMenu();
            }}
            className="w-full h-9 px-3 rounded-xl flex items-center text-[13px] font-semibold text-left hover:bg-[var(--bg)] cursor-pointer"
          >
            Settings &amp; admin
          </button>
          <button
            type="button"
            onClick={async () => {
              await onLogout();
            }}
            className="w-full h-9 px-3 rounded-xl flex items-center text-[13px] font-semibold text-left text-[var(--blush-ink)] hover:bg-[var(--blush)] cursor-pointer"
          >
            Sign out
          </button>
        </div>
      )}

      <button
        type="button"
        className="me"
        aria-label="Open profile menu"
        aria-expanded={profileMenuOpen}
        onClick={onToggleProfileMenu}
      >
        <div className="avatar">{initials}</div>
        <div className="min-w-0">
          <b className="truncate">{userName}</b>
          <span className="truncate">{userRole}</span>
        </div>
        <ChevronsUpDownIcon />
      </button>
    </aside>
  );
};
