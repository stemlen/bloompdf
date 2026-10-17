import { LogoMark } from "@/components/art/Logo";

export default function Loading() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4" role="status" aria-live="polite">
      <div className="relative">
        <span className="absolute inset-0 rounded-[14px] bg-primary/30 animate-ping" />
        <LogoMark size={48} className="relative animate-float" />
      </div>
      <p className="font-hand text-[22px] text-primary">blooming…</p>
      <span className="sr-only">Loading</span>
    </div>
  );
}
