"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/library", label: "Library" },
  { href: "/generate", label: "Generate" },
  { href: "/review", label: "Review" },
  { href: "/export", label: "Export" },
  { href: "/brands", label: "Brands" },
] as const;

const adminLinks = [
  { href: "/admin/users", label: "Users" },
] as const;

type NavLinksProps = {
  isGlobalAdmin: boolean;
};

export function NavLinks({ isGlobalAdmin }: NavLinksProps) {
  const pathname = usePathname();

  return (
    <nav className="flex items-center gap-4">
      {links.map(({ href, label }) => {
        const isActive = pathname === href || pathname.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            className={
              isActive
                ? "font-medium text-foreground"
                : "text-muted-foreground hover:text-foreground transition-colors"
            }
          >
            {label}
          </Link>
        );
      })}
      {isGlobalAdmin && (
        <div className="ml-2 pl-4 border-l flex items-center gap-3">
          {adminLinks.map(({ href, label }) => {
            const isActive =
              pathname === href || pathname.startsWith(href + "/");
            return (
              <Link
                key={href}
                href={href}
                className={
                  isActive
                    ? "font-medium text-foreground text-sm"
                    : "text-muted-foreground hover:text-foreground transition-colors text-sm"
                }
              >
                Admin: {label}
              </Link>
            );
          })}
        </div>
      )}
    </nav>
  );
}
