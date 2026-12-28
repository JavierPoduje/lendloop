"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignInButton, UserButton, useUser } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

const focusRing =
  "rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2";

export default function Nav() {
  const pathname = usePathname();
  const { isLoaded, isSignedIn } = useUser();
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
    <header className="border-b border-stone-200 bg-stone-50">
      <nav className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-3">
        <div className="flex items-center gap-6">
          <Link href="/" className={`text-lg font-semibold text-stone-900 ${focusRing}`}>
            LendLoop
          </Link>
          <ul className="flex flex-wrap gap-4 text-sm">
            {links.map((link) => {
              const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={`${focusRing} ${
                      active ? "font-medium text-emerald-700" : "text-stone-600 hover:text-stone-900"
                    }`}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="flex items-center">
          {isLoaded && isSignedIn && <UserButton />}
          {isLoaded && !isSignedIn && (
            <SignInButton>
              <button
                type="button"
                className={`bg-emerald-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-800 ${focusRing}`}
              >
                Sign in
              </button>
            </SignInButton>
          )}
        </div>
      </nav>
    </header>
  );
}
