import Image from "next/image";
import { cn } from "@/lib/utils";

/** The BloomPDF app icon (public/logo.png). */
export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <Image src="/logo.png" alt="" aria-hidden width={size} height={size} className={cn("object-contain", className)} style={{ width: size, height: size }} />
  );
}

/**
 * The full BloomPDF logo. Both files are cut from public/BloomPDF.png without
 * its empty margins; the dark one has the "Bloom" lettering lightened so it can
 * be read on a dark background.
 */
export function Logo({ className }: { className?: string }) {
  const shared = cn("h-9 w-auto", className);
  return (
    <>
      <Image src="/brand/bloompdf-logo.png" alt="BloomPDF" width={407} height={132} priority className={cn(shared, "dark:hidden")} />
      <Image src="/brand/bloompdf-logo-dark.png" alt="BloomPDF" width={407} height={132} priority className={cn(shared, "hidden dark:block")} />
    </>
  );
}
