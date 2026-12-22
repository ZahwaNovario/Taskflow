import { notFound } from "next/navigation";

// Unknown paths inside a locale render src/app/[locale]/not-found.tsx (with the real <html lang>).
export default function CatchAllPage() {
  notFound();
}
