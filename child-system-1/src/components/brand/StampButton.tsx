import React from "react";

const tones = {
  royal: "bg-royal text-cream",
  oxblood: "bg-oxblood text-cream",
  butter: "bg-butter text-oxblood",
  sky: "bg-sky text-oxblood",
  outline: "bg-transparent text-oxblood border-2 border-oxblood",
};

const sizes = {
  sm: "px-4 py-2 text-base",
  md: "px-6 py-3 text-lg",
  lg: "px-8 py-4 text-lg",
};

export interface StampButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  as?: any;
  to?: string;
  tone?: keyof typeof tones;
  size?: keyof typeof sizes;
  className?: string;
  children?: React.ReactNode;
}

export const StampButton: React.FC<StampButtonProps> = ({
  as: Component = "button",
  tone = "royal",
  size = "md",
  className = "",
  children,
  ...props
}) => {
  return (
    <Component
      className={`group relative inline-flex items-center justify-center gap-2 wobbly-sm font-body font-medium stamp-shadow-sm transition-all duration-150 ease-[cubic-bezier(.22,1,.36,1)] hover:-translate-y-0.5 active:translate-x-[4px] active:translate-y-[4px] active:shadow-none disabled:pointer-events-none disabled:opacity-50 ${tones[tone]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </Component>
  );
};
