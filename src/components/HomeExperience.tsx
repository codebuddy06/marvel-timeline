"use client";

import { useCallback, useMemo, useState } from "react";
import type { EnrichedMcuTitle } from "@/lib/mcu";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Preloader } from "@/components/preloader/Preloader";
import { HeroSection } from "@/components/hero/HeroSection";
import { SnapPortalSequence } from "@/components/story/SnapPortalSequence";
import { TimelineScrubber } from "@/components/timeline/TimelineScrubber";
import { PhaseProgressRail } from "@/components/timeline/PhaseProgressRail";
import { SacredTimeline } from "@/components/timeline/SacredTimeline";
import { HolographicInspector } from "@/components/timeline/HolographicInspector";
import { TitleDetailModal } from "@/components/timeline/TitleDetailModal";
import { WatchTrackerHud } from "@/components/hud/WatchTrackerHud";
import { MyRatingsSection } from "@/components/ratings/MyRatingsSection";
import { DoomsdayPlanner } from "@/components/doomsday/DoomsdayPlanner";
import { FanExtrasSection } from "@/components/extras/FanExtrasSection";
import { FaqAndDropList } from "@/components/extras/FaqAndDropList";
import { CommandPalette } from "@/components/extras/CommandPalette";
import { MongoSyncProvider } from "@/components/providers/MongoSyncProvider";
import { useWatchStore } from "@/store/useWatchStore";

export function HomeExperience({
  catalog,
}: {
  catalog: EnrichedMcuTitle[];
}) {
  const [preloaderDone, setPreloaderDone] = useState(false);
  const [selectedTitle, setSelectedTitle] = useState<EnrichedMcuTitle | null>(
    null
  );
  const [expandedTitle, setExpandedTitle] = useState<EnrichedMcuTitle | null>(
    null
  );
  const focusMode = useWatchStore((s) => s.focusMode);

  const handlePreloaderComplete = useCallback(() => {
    setPreloaderDone(true);
  }, []);

  const mainIds = useMemo(
    () => catalog.filter((t) => !t.isLegacy && !t.isXMen).map((t) => t.id),
    [catalog]
  );

  return (
    <div className="relative flex-1 flex flex-col">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50 film-grain"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-40 cinema-vignette"
      />
      <MongoSyncProvider />
      <Preloader onComplete={handlePreloaderComplete} />
      {!focusMode && (
        <Navbar
          watchedTotalIds={mainIds}
          totalCatalogCount={catalog.length}
        />
      )}
      {!focusMode && <PhaseProgressRail />}

      <CommandPalette
        catalog={catalog}
        selectedTitle={selectedTitle}
        onSelectTitle={setSelectedTitle}
        onExpandModal={setExpandedTitle}
      />

      <HolographicInspector
        title={selectedTitle}
        allTitles={catalog}
        onSelectTitle={setSelectedTitle}
        onExpandModal={setExpandedTitle}
        onClose={() => setSelectedTitle(null)}
      />

      <TitleDetailModal
        title={expandedTitle}
        allTitles={catalog}
        onSelectTitle={(t) => {
          setExpandedTitle(t);
          setSelectedTitle(t);
        }}
        onClose={() => setExpandedTitle(null)}
      />

      <WatchTrackerHud catalog={catalog} onSelectTitle={setSelectedTitle} />

      <main className="relative z-10 flex-1">
        <HeroSection
          ready={preloaderDone}
          catalog={catalog}
          onSelectTitle={setSelectedTitle}
        />
        <SnapPortalSequence catalog={catalog} onSelectTitle={setSelectedTitle} />
        <TimelineScrubber
          catalog={catalog}
          selectedId={selectedTitle?.id ?? null}
          onSelectTitle={setSelectedTitle}
        />
        <SacredTimeline
          catalog={catalog}
          selectedId={selectedTitle?.id ?? null}
          onSelectTitle={setSelectedTitle}
          onExpandModal={setExpandedTitle}
        />
        <DoomsdayPlanner catalog={catalog} onSelectTitle={setSelectedTitle} />
        <MyRatingsSection catalog={catalog} onSelectTitle={setSelectedTitle} />
        <FanExtrasSection catalog={catalog} />
        <FaqAndDropList />
      </main>

      <Footer />
    </div>
  );
}
