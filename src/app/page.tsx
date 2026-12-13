import { Suspense } from "react";
import { getEnrichedMcuCatalog } from "@/lib/tmdb";
import { HomeExperience } from "@/components/HomeExperience";

async function CatalogLoader() {
  const catalog = await getEnrichedMcuCatalog();
  return <HomeExperience catalog={catalog} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#050507] flex items-center justify-center font-mono text-xs uppercase tracking-[0.24em] text-white/50">
          Loading Multiverse Timeline...
        </div>
      }
    >
      <CatalogLoader />
    </Suspense>
  );
}
