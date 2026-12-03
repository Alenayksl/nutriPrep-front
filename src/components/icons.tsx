import type { ReactNode, SVGProps } from "react";

// Thin-stroke monochrome line icons (stroke-width 1.5, currentColor), as the design system asks.
type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function LineIcon({ size = 20, children, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export const LogoIcon = (p: IconProps) => (
  <LineIcon {...p}>
    <path d="M4 12h16a8 8 0 0 1-16 0Z" />
    <path d="M12 12c0-4 2.5-7 6-7 0 3.5-2.5 7-6 7Z" />
  </LineIcon>
);
export const MenuIcon = (p: IconProps) => (
  <LineIcon {...p}>
    <path d="M4 6h16M4 12h16M4 18h16" />
  </LineIcon>
);
export const CloseIcon = (p: IconProps) => (
  <LineIcon {...p}>
    <path d="M18 6 6 18M6 6l12 12" />
  </LineIcon>
);
export const PlusIcon = (p: IconProps) => (
  <LineIcon {...p}>
    <path d="M12 5v14M5 12h14" />
  </LineIcon>
);
export const ArrowRightIcon = (p: IconProps) => (
  <LineIcon {...p}>
    <path d="M5 12h14M12 5l7 7-7 7" />
  </LineIcon>
);
export const HomeIcon = (p: IconProps) => (
  <LineIcon {...p}>
    <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
  </LineIcon>
);
export const SearchIcon = (p: IconProps) => (
  <LineIcon {...p}>
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </LineIcon>
);
export const CalendarIcon = (p: IconProps) => (
  <LineIcon {...p}>
    <rect width="18" height="18" x="3" y="4" rx="2" />
    <path d="M16 2v4M8 2v4M3 10h18" />
  </LineIcon>
);
export const UsersIcon = (p: IconProps) => (
  <LineIcon {...p}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
  </LineIcon>
);
export const UserIcon = (p: IconProps) => (
  <LineIcon {...p}>
    <circle cx="12" cy="8" r="5" />
    <path d="M20 21a8 8 0 0 0-16 0" />
  </LineIcon>
);
export const ChartIcon = (p: IconProps) => (
  <LineIcon {...p}>
    <path d="M12 20V10M18 20V4M6 20v-4" />
  </LineIcon>
);
export const CheckCircleIcon = (p: IconProps) => (
  <LineIcon {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="m8.5 12 2.5 2.5 4.5-5" />
  </LineIcon>
);
export const AlertIcon = (p: IconProps) => (
  <LineIcon {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 8v4M12 16h.01" />
  </LineIcon>
);

// Colorful clay-style food illustrations for the 3D buttons. Color only lives here.
function FoodIcon({ size = 24, children }: { size?: number; children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      {children}
    </svg>
  );
}

export const foodIcons = {
  "high-protein": (size?: number) => (
    <FoodIcon size={size}>
      <path d="M10 18c-3-4-2-10 3-12 5-2 10 2 11 7 1 4-2 8-6 9l-4 5c-1 1-3 1-4 0s-1-3 0-4l2-2c-1-1-1.5-2-2-3Z" fill="#D97706" stroke="#92400E" strokeWidth="1.5" />
      <circle cx="8" cy="25" r="2.5" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.2" />
      <ellipse cx="16" cy="11" rx="3" ry="2" fill="#F59E0B" />
    </FoodIcon>
  ),
  "low-calorie": (size?: number) => (
    <FoodIcon size={size}>
      <path d="M6 16c0 6.5 4.5 11 10 11s10-4.5 10-11H6Z" fill="#22C55E" stroke="#15803D" strokeWidth="1.5" />
      <circle cx="12" cy="13.5" r="3" fill="#EF4444" />
      <circle cx="19" cy="13" r="3.2" fill="#FACC15" />
      <circle cx="16" cy="15" r="2.6" fill="#86EFAC" />
    </FoodIcon>
  ),
  "high-carb": (size?: number) => (
    <FoodIcon size={size}>
      <path d="M7 14c0-4 4-7 9-7s9 3 9 7c0 2-1 3-2 3.5V24a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2v-6.5C8 17 7 16 7 14Z" fill="#FDE68A" stroke="#B45309" strokeWidth="1.5" />
      <path d="M9 12c0-3 3.2-5 7-5s7 2 7 5" fill="#D97706" />
      <rect x="12" y="16" width="8" height="6" rx="1" fill="#FEF3C7" />
    </FoodIcon>
  ),
  "low-fat": (size?: number) => (
    <FoodIcon size={size}>
      <ellipse cx="16" cy="17" rx="9" ry="11" fill="#4ADE80" stroke="#15803D" strokeWidth="1.5" />
      <ellipse cx="16" cy="18" rx="6.5" ry="8.5" fill="#BBF7D0" />
      <circle cx="16" cy="19" r="4" fill="#92400E" />
      <circle cx="14.7" cy="17.7" r="1.1" fill="#B45309" />
    </FoodIcon>
  ),
  Breakfast: (size?: number) => (
    <FoodIcon size={size}>
      <path d="M8 12h13v8a5 5 0 0 1-5 5h-3a5 5 0 0 1-5-5v-8Z" fill="#D97706" stroke="#92400E" strokeWidth="1.5" />
      <path d="M21 14h2a3 3 0 0 1 0 6h-2" stroke="#92400E" strokeWidth="1.5" />
    </FoodIcon>
  ),
  Lunch: (size?: number) => (
    <FoodIcon size={size}>
      <circle cx="16" cy="16" r="6" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.5" />
      <path d="M16 4v3M16 25v3M4 16h3M25 16h3" stroke="#CA8A04" strokeWidth="1.5" strokeLinecap="round" />
    </FoodIcon>
  ),
  Dinner: (size?: number) => (
    <FoodIcon size={size}>
      <path d="M21 18a7 7 0 0 1-9-9 7 7 0 1 0 9 9Z" fill="#818CF8" stroke="#4338CA" strokeWidth="1.5" />
    </FoodIcon>
  ),
};

export type FoodIconName = keyof typeof foodIcons;

export const LogOutIcon = (p: IconProps) => (
  <LineIcon {...p}>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <path d="m16 17 5-5-5-5M21 12H9" />
  </LineIcon>
);

export const EyeIcon = (p: IconProps) => (
  <LineIcon {...p}>
    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </LineIcon>
);
export const EyeOffIcon = (p: IconProps) => (
  <LineIcon {...p}>
    <path d="M10.7 5.1A10 10 0 0 1 12 5c7 0 10 7 10 7a13 13 0 0 1-1.7 2.7M6.6 6.6A13 13 0 0 0 2 12s3 7 10 7a9.7 9.7 0 0 0 5.4-1.6" />
    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M2 2l20 20" />
  </LineIcon>
);
export const FilterIcon = (p: IconProps) => (
  <LineIcon {...p}>
    <path d="M4 6h16M7 12h10M10 18h4" />
  </LineIcon>
);
export const EditIcon = (p: IconProps) => (
  <LineIcon {...p}>
    <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
  </LineIcon>
);
export const TrashIcon = (p: IconProps) => (
  <LineIcon {...p}>
    <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" />
  </LineIcon>
);
export const LockIcon = (p: IconProps) => (
  <LineIcon {...p}>
    <rect x="4" y="11" width="16" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </LineIcon>
);
