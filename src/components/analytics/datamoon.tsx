"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { isPrivatePath } from "@/lib/analytics";
import { datamoonScript } from "@/lib/datamoon";

/** Datamoon visitor identification on marketing pages only. See lib/datamoon. */
export function Datamoon() {
  const pathname = usePathname();
  const isPrivate = isPrivatePath(pathname);

  // Moving into /apply or /portal doesn't reload the page, so the scripts would
  // still be running there, and they have no off switch. Reloading drops them.
  useEffect(() => {
    if (isPrivate && "pixelClientId" in window) window.location.reload();
  }, [isPrivate]);

  if (isPrivate) return null;
  return <Script id="datamoon" strategy="afterInteractive">{datamoonScript}</Script>;
}
