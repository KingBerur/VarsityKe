"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  ChatIcon,
  HomeIcon,
  PlusSquareIcon,
  SearchIcon,
  UserIcon,
  UsersIcon,
} from "./ui/Icons";

interface NavTabProps {
  href: string;
  label: string;
  ariaLabel?: string;
  Icon: React.ComponentType<{ size?: number; filled?: boolean }>;
  active: boolean;
}

function NavTab({ href, label, ariaLabel, Icon, active }: NavTabProps) {
  return (
    <Link
      href={href}
      className={cn("vk-bottom-nav__item", active && "is-active")}
      aria-label={ariaLabel ?? label}
      title={ariaLabel ?? label}
      aria-current={active ? "page" : undefined}
    >
      <span className="vk-bottom-nav__item__icon">
        <Icon filled={active} size={21} />
      </span>
      <span className="vk-bottom-nav__item__label">{label}</span>
    </Link>
  );
}

const LEFT_TABS: Array<{
  href: string;
  label: string;
  ariaLabel?: string;
  Icon: React.ComponentType<{ size?: number; filled?: boolean }>;
}> = [
  { href: "/", label: "Home", Icon: HomeIcon },
  { href: "/discover", label: "Discover", Icon: SearchIcon },
];

const RIGHT_TABS: Array<{
  href: string;
  label: string;
  ariaLabel?: string;
  Icon: React.ComponentType<{ size?: number; filled?: boolean }>;
}> = [
  {
    href: "/communities",
    label: "Groups",
    ariaLabel: "Communities",
    Icon: UsersIcon,
  },
  { href: "/chats", label: "Chats", Icon: ChatIcon },
  { href: "/profile", label: "Profile", Icon: UserIcon },
];

export function BottomNav() {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/") {
      return pathname === "/";
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <nav className="vk-bottom-nav" aria-label="Primary navigation">
      {LEFT_TABS.map((tab) => (
        <NavTab key={tab.href} {...tab} active={isActive(tab.href)} />
      ))}

      <Link
        href="/new-post"
        className={cn(
          "vk-bottom-nav__create",
          isActive("/new-post") && "is-active"
        )}
        aria-label="New post"
        aria-current={isActive("/new-post") ? "page" : undefined}
      >
        <PlusSquareIcon size={19} />
        <span className="vk-bottom-nav__item__label">Post</span>
      </Link>

      {RIGHT_TABS.map((tab) => (
        <NavTab key={tab.href} {...tab} active={isActive(tab.href)} />
      ))}
    </nav>
  );
}
