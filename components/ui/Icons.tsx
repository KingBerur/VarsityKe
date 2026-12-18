import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & {
  filled?: boolean;
  size?: number;
};

const base = (size = 22): SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
});

export function HomeIcon({ filled, size = 24, ...rest }: IconProps) {
  return (
    <svg {...base(size)} fill={filled ? "currentColor" : "none"} {...rest}>
      <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1v-9.5Z" />
    </svg>
  );
}

export function SearchIcon({
  filled: _filled,
  size = 24,
  ...rest
}: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

export function PlusSquareIcon({ filled, size = 24, ...rest }: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <rect
        x="3"
        y="3"
        width="18"
        height="18"
        rx="5"
        fill={filled ? "currentColor" : "none"}
      />
      <path
        d="M12 8v8M8 12h8"
        stroke={filled ? "var(--bg)" : "currentColor"}
      />
    </svg>
  );
}

export function ChatIcon({ filled, size = 24, ...rest }: IconProps) {
  return (
    <svg {...base(size)} fill={filled ? "currentColor" : "none"} {...rest}>
      <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.5 0-2.9-.38-4.12-1.05L3 20l1.15-4.7A8.46 8.46 0 0 1 4 11.5 8.5 8.5 0 1 1 21 11.5Z" />
    </svg>
  );
}

export function UserIcon({ filled, size = 24, ...rest }: IconProps) {
  return (
    <svg {...base(size)} fill={filled ? "currentColor" : "none"} {...rest}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6" />
    </svg>
  );
}

export function HeartIcon({ filled, size = 22, ...rest }: IconProps) {
  return (
    <svg {...base(size)} fill={filled ? "currentColor" : "none"} {...rest}>
      <path d="M12 20.5s-7.5-4.6-9.5-9A5.4 5.4 0 0 1 12 6.2a5.4 5.4 0 0 1 9.5 5.3c-2 4.4-9.5 9-9.5 9Z" />
    </svg>
  );
}

export function CommentIcon({
  filled: _filled,
  size = 22,
  ...rest
}: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <path d="M21 12a8.5 8.5 0 0 1-8.5 8.5 8.9 8.9 0 0 1-3.8-.85L3 21l1.35-5.1A8.5 8.5 0 1 1 21 12Z" />
    </svg>
  );
}

export function ShareIcon({
  filled: _filled,
  size = 22,
  ...rest
}: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <path d="M22 3 11 14" />
      <path d="m22 3-7 19-4-8-8-4 19-7Z" />
    </svg>
  );
}

export function BookmarkIcon({ filled, size = 22, ...rest }: IconProps) {
  return (
    <svg {...base(size)} fill={filled ? "currentColor" : "none"} {...rest}>
      <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1Z" />
    </svg>
  );
}

export function BellIcon({
  filled: _filled,
  size = 22,
  ...rest
}: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <path d="M6 9a6 6 0 1 1 12 0c0 4.5 2 6 2 6H4s2-1.5 2-6Z" />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </svg>
  );
}

export function BackIcon({
  filled: _filled,
  size = 22,
  ...rest
}: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}

export function CloseIcon({
  filled: _filled,
  size = 18,
  ...rest
}: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

export function ComposeIcon({
  filled: _filled,
  size = 22,
  ...rest
}: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.375 2.625a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4Z" />
    </svg>
  );
}

export function InfoIcon({
  filled: _filled,
  size = 22,
  ...rest
}: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </svg>
  );
}

export function CameraIcon({
  filled: _filled,
  size = 18,
  ...rest
}: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <path d="M14.5 4h-5L7.5 6H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-3.5l-2-2Z" />
      <circle cx="12" cy="12.5" r="3.5" />
    </svg>
  );
}

export function SettingsIcon({
  filled: _filled,
  size = 20,
  ...rest
}: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  );
}

export function ChevronRightIcon({
  filled: _filled,
  size = 18,
  ...rest
}: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

export function ContrastIcon({
  filled: _filled,
  size = 20,
  ...rest
}: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3a9 9 0 0 0 0 18Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function RefreshIcon({
  filled: _filled,
  size = 20,
  ...rest
}: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

export function LogOutIcon({
  filled: _filled,
  size = 20,
  ...rest
}: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

export function TrashIcon({ filled: _f, size = 18, ...rest }: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <path d="M3 6h18" />
      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  );
}

export function UsersIcon({
  filled,
  size = 24,
  ...rest
}: IconProps) {
  return (
    <svg {...base(size)} fill={filled ? "currentColor" : "none"} {...rest}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

export function FeedbackIcon({
  filled: _filled,
  size = 22,
  ...rest
}: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.4 0-2.7-.4-3.9-1.1L3 20l1.2-4.6A8.5 8.5 0 1 1 21 11.5Z" />
      <path d="M8.5 10.5 12 14l3.5-3.5" />
    </svg>
  );
}

export function ShieldIcon({
  filled: _filled,
  size = 20,
  ...rest
}: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <path d="M12 3 5 6v6c0 4.8 3 8.2 7 9.5 4-1.3 7-4.7 7-9.5V6l-7-3Z" />
      <path d="m9.5 12 1.7 1.7 3.5-3.5" />
    </svg>
  );
}

export function FileTextIcon({
  filled: _filled,
  size = 20,
  ...rest
}: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7Z" />
      <path d="M14 2v5h5" />
      <path d="M9 13h6" />
      <path d="M9 17h4" />
    </svg>
  );
}

export function UpdateIcon({
  filled: _filled,
  size = 20,
  ...rest
}: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 16V8" />
      <path d="m8.5 11.5 3.5-3.5 3.5 3.5" />
    </svg>
  );
}

export function MoreVerticalIcon({
  filled: _filled,
  size = 18,
  ...rest
}: IconProps) {
  return (
    <svg {...base(size)} {...rest}>
      <circle cx="12" cy="6" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="12" cy="18" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

