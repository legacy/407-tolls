"use client";

import { Component, Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { Card } from "../ui/card";
import type { HighwayMapProps } from "./highway-map";
import { MapPlaceholder } from "./map-placeholder";
import { ZoneLegend } from "./zone-legend";

const HighwayMap = lazy(() => import("./highway-map").then(module => ({ default: module.HighwayMap })));

type MapViewportProps = Omit<HighwayMapProps, "mapReady" | "onReady"> & { calculatorReady: boolean };
type CalculatorMapProps = Omit<MapViewportProps, "onUnavailable">;

function MapViewport({ calculatorReady, ...props }: MapViewportProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"waiting" | "loading" | "ready">("waiting");
  const showMap = useCallback(() => setStatus("ready"), []);

  useEffect(() => {
    if (!calculatorReady || status !== "waiting" || !viewport.current) return;
    if (typeof IntersectionObserver === "undefined") {
      setStatus("loading");
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      setStatus("loading");
    }, { rootMargin: "200px" });
    observer.observe(viewport.current);
    return () => observer.disconnect();
  }, [calculatorReady, status]);

  const choosingEntry = props.selectionTarget === "entry";
  const replacing = choosingEntry ? props.entryId : props.exitId;
  const target = choosingEntry ? "entrance" : "exit";
  const selectionPrompt = replacing ? `Select a new ${target}` : `Select an ${target}`;

  return (
    <>
      {props.onInterchangeClick && (
        <p role="status" className="flex min-h-10 items-center px-3 text-sm font-medium text-slate-700 sm:px-4">
          {status === "ready" ? selectionPrompt : ""}
        </p>
      )}
      <div ref={viewport} className="relative h-[280px] w-full overflow-hidden rounded-lg sm:h-[320px]">
        <Suspense fallback={null}>
          {status !== "waiting" && <HighwayMap {...props} mapReady={status === "ready"} onReady={showMap} />}
        </Suspense>
        {status !== "ready" && <MapPlaceholder loading={status === "loading"} />}
      </div>
    </>
  );
}

export class CalculatorMap extends Component<CalculatorMapProps> {
  state = { unavailable: false };

  static getDerivedStateFromError() {
    return { unavailable: true };
  }

  private showUnavailable = () => {
    this.setState({ unavailable: true });
  };

  render() {
    if (this.state.unavailable) {
      return (
        <Card className="px-4 py-3 text-sm text-slate-700">
          <p role="status">Map unavailable. Choose your entry and exit in the calculator.</p>
        </Card>
      );
    }

    return (
      <Card>
        <div className="p-1">
          <MapViewport {...this.props} onUnavailable={this.showUnavailable} />
        </div>
        <div className="px-5 py-3">
          <ZoneLegend />
        </div>
      </Card>
    );
  }
}
