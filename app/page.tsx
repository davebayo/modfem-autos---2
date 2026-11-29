"use client";

import { useState } from "react";
import { useVehicles } from "@/lib/store";
import { GridOverlay } from "@/components/GridOverlay";
import { IgnitionPreloader } from "@/components/IgnitionPreloader";
import { DistressHero } from "@/components/DistressHero";
import { BottomFooter } from "@/components/BottomFooter";
import { LandedCostDrawer } from "@/components/LandedCostDrawer";
import { NavigationDrawer } from "@/components/NavigationDrawer";
import { TopNav } from "@/components/TopNav";
import { ProcessGate } from "@/components/ProcessGate";
import { EditorialDealerSignoff } from "@/components/EditorialDealerSignoff";

export default function Home() {
  // The whole live inventory feeds the hero's weighted showcase (flagship
  // GLA first with ~2.4x dwell — see lib/hero-queue.ts).
  const allVehicles = useVehicles();

  const [ignitionComplete, setIgnitionComplete] = useState(false);
  const [replayKey, setReplayKey] = useState(0);
  const [drawerVehicleId, setDrawerVehicleId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const drawerVehicle = allVehicles.find((v) => v.id === drawerVehicleId) ?? null;

  if (allVehicles.length === 0) {
    return <div className="min-h-screen bg-zinc-950" />;
  }

  return (
    <div className="relative w-full bg-zinc-950 text-white">
      <IgnitionPreloader
        onComplete={() => setIgnitionComplete(true)}
        replayKey={replayKey}
      />

      {/* Phones/tablets get the same sticky nav as every other route (logo
          home link + hamburger drawer); the desktop hero keeps its own
          floating HeroNav, which is hidden below lg. */}
      <TopNav className="lg:hidden" onOpenMenu={() => setMenuOpen(true)} />

      <div className="relative">
        <GridOverlay />
        <DistressHero
          vehicles={allVehicles}
          onOpenLandedCostDrawer={setDrawerVehicleId}
          ignitionComplete={ignitionComplete}
          overlayOpen={drawerVehicle !== null || menuOpen}
        />
      </div>

      <ProcessGate />
      <EditorialDealerSignoff />

      <BottomFooter
        onOpenMenu={() => setMenuOpen(true)}
        onReplayIgnition={() => {
          setIgnitionComplete(false);
          setReplayKey((prev) => prev + 1);
        }}
      />

      {drawerVehicle && (
        <LandedCostDrawer
          vehicle={drawerVehicle}
          isOpen
          onClose={() => setDrawerVehicleId(null)}
        />
      )}
      <NavigationDrawer isOpen={menuOpen} onClose={() => setMenuOpen(false)} />
    </div>
  );
}
