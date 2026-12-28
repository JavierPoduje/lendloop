"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignInButton, UserButton, useAuth } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import Button from "@/components/ui/Button";

export default function Nav() {
  const pathname = usePathname();
  // useAuth knows the session from the server render, so the links are there from the first paint.
  const { isLoaded, isSignedIn } = useAuth();
  const me = useQuery(api.users.me);

  // Signed-out visitors only see the wordmark and the sign-in button; every app page needs an account.
  const links = !isSignedIn ? [] : [
    { href: "/tools", label: "Tools" },
    { href: "/my-listings", label: "My listings" },
    { href: "/my-requests", label: "My requests" },
    { href: "/incoming", label: "Incoming" },
    ...(me?.role === "admin" ? [{ href: "/admin", label: "Admin" }] : []),
  ];

  return (
    <header className="border-b border-line">
      <nav className="mx-auto flex max-w-page flex-wrap items-center justify-between gap-x-5 gap-y-2 px-5 py-3">
        <Link href="/" className="inline-flex items-baseline gap-px rounded-sm font-display text-heading text-ink">
          LendLoop
          <span aria-hidden="true" className="size-1.5 rounded-pill bg-honey" />
        </Link>
        {/* On phones the links take their own row and scroll sideways. */}
        <ul className="order-last -mx-3 flex w-[calc(100%+1.5rem)] gap-0.5 overflow-x-auto px-3 pb-0.5 [scrollbar-width:none] sm:order-none sm:mx-0 sm:mr-auto sm:w-auto sm:overflow-visible sm:p-0">
          {links.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex h-8 items-center whitespace-nowrap rounded-pill px-3 text-sm ${
                    active ? "bg-moss-tint font-semibold text-moss-ink" : "font-medium text-ink-muted hover:bg-surface-sunken hover:text-ink"
                  }`}
                >
                  {link.label}
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="flex items-center">
          {isLoaded && isSignedIn && <UserButton />}
          {isLoaded && !isSignedIn && (
            <SignInButton>
              <Button variant="primary" size="sm">
                Sign in
              </Button>
            </SignInButton>
          )}
        </div>
      </nav>
    </header>
  );
}
