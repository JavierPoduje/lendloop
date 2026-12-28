"use client";

import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { ConvexReactClient, useConvexAuth, useMutation } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { useAuth, useUser } from "@clerk/nextjs";
import { api } from "@/convex/_generated/api";

if (!process.env.NEXT_PUBLIC_CONVEX_URL) {
  throw new Error("Missing NEXT_PUBLIC_CONVEX_URL in your .env.local file");
}

const convex = new ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL);

const StoredUserContext = createContext(false);

// Queries that call requireUser pass "skip" until this is true.
export function useIsUserStored(): boolean {
  return useContext(StoredUserContext);
}

// Adapted from the Convex Clerk auth guide: stores the signed-in user once per identity.
function StoreUser({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useConvexAuth();
  const { user } = useUser();
  const userId = user?.id;
  const [storedFor, setStoredFor] = useState<string | null>(null);
  const storeUser = useMutation(api.users.store);

  useEffect(() => {
    if (!isAuthenticated || !userId) return;
    let current = true;
    storeUser().then(
      () => {
        if (current) setStoredFor(userId);
      },
      (error) => console.error(error),
    );
    return () => {
      current = false;
    };
  }, [isAuthenticated, storeUser, userId]);

  const stored = isAuthenticated && storedFor !== null && storedFor === userId;
  return <StoredUserContext.Provider value={stored}>{children}</StoredUserContext.Provider>;
}

export default function ConvexClientProvider({ children }: { children: ReactNode }) {
  return (
    <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
      <StoreUser>{children}</StoreUser>
    </ConvexProviderWithClerk>
  );
}
