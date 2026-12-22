import React from "react";

interface AdminPageHeaderProps {
  dateLabel: string;
  greeting: string;
  firstName: string;
  rightSlot?: React.ReactNode;
}

export const AdminPageHeader: React.FC<AdminPageHeaderProps> = ({
  dateLabel,
  greeting,
  firstName,
  rightSlot,
}) => {
  return (
    <div className="head">
      <div>
        <small>{dateLabel}</small>
        <h1>
          {greeting}, <span>{firstName}</span>
        </h1>
      </div>
      {rightSlot}
    </div>
  );
};
