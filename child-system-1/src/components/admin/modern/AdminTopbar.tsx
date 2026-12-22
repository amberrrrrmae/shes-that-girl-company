import React from "react";
import { BellIcon, MailIcon } from "./AdminIcons";

interface AdminTopbarProps {
  leftSlot?: React.ReactNode;
  unreadMessages: number;
  unreadNotifications?: number;
  notificationsOpen?: boolean;
  notificationsPanel?: React.ReactNode;
  onOpenMessages: () => void;
  onOpenNotifications: () => void;
}

export const AdminTopbar: React.FC<AdminTopbarProps> = ({
  leftSlot,
  unreadMessages,
  unreadNotifications = 0,
  notificationsOpen = false,
  notificationsPanel,
  onOpenMessages,
  onOpenNotifications,
}) => {
  return (
    <div className="bar">
      {leftSlot}
      <div className="tools relative" data-testid="topbar-right-cluster">
        <button
          type="button"
          className="ib"
          onClick={onOpenMessages}
          aria-label={`Messages, ${unreadMessages} unread`}
          title="Email Outbox"
        >
          <MailIcon />
          {unreadMessages > 0 && <span className="cnt">{unreadMessages}</span>}
        </button>

        <button
          type="button"
          className="ib"
          onClick={onOpenNotifications}
          aria-label={`Notifications, ${unreadNotifications} alerts`}
          aria-expanded={notificationsOpen}
          title="System Notifications"
        >
          <BellIcon />
          {unreadNotifications > 0 && (
            <span className="cnt">{unreadNotifications > 99 ? "99+" : unreadNotifications}</span>
          )}
        </button>

        {notificationsOpen && notificationsPanel}
      </div>
    </div>
  );
};
