import React from "react";
import { CheckIcon, InventoryIcon, OrdersIcon, SecurityIcon } from "./AdminIcons";

interface AttentionItem {
  id: string;
  title: string;
  subtitle: string;
  count: number;
  icon: React.ReactNode;
  onClick: () => void;
}

interface AdminAttentionCardProps {
  ordersToPack: number;
  ordersToVerify: number;
  lowStockCount: number;
  onOpenOrders: () => void;
  onOpenInventory: () => void;
}

export const AdminAttentionCard: React.FC<AdminAttentionCardProps> = ({
  ordersToPack,
  ordersToVerify,
  lowStockCount,
  onOpenOrders,
  onOpenInventory,
}) => {
  const totalAttention = ordersToPack + ordersToVerify + lowStockCount;
  const items: AttentionItem[] = [
    {
      id: "pack",
      title: "Orders to pack",
      subtitle: "Paid, waiting on the atelier",
      count: ordersToPack,
      icon: <OrdersIcon />,
      onClick: onOpenOrders,
    },
    {
      id: "verify",
      title: "Orders to verify",
      subtitle: "Payment proof to review",
      count: ordersToVerify,
      icon: <SecurityIcon />,
      onClick: onOpenOrders,
    },
    {
      id: "low-stock",
      title: "Low-stock items",
      subtitle: "Running low on the shelf",
      count: lowStockCount,
      icon: <InventoryIcon />,
      onClick: onOpenInventory,
    },
  ];

  return (
    <div className="tile attn">
      <div className="row">
        <div>
          <h3>Needs attention</h3>
          <div className="sub">Things worth doing today</div>
        </div>
        <span className={`ok ${totalAttention > 0 ? "warn" : ""}`}>
          <CheckIcon />
          {totalAttention === 0 ? "All clear" : `${totalAttention} pending`}
        </span>
      </div>

      <div className="three">
        {items.map((it) => (
          <button key={it.id} type="button" className="q" onClick={it.onClick}>
            <span className="chip">{it.icon}</span>
            <span>
              <b>{it.title}</b>
              <small>{it.subtitle}</small>
            </span>
            <span className={`n num ${it.count > 0 ? "has-items" : ""}`}>{it.count}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
