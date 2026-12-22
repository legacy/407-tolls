import type { LngLatBounds, Map as MapLibreMap } from "maplibre-gl";

export function trackRouteCamera(map: MapLibreMap) {
  let routeBounds: LngLatBounds | null = null;

  function fitRoute(bounds: LngLatBounds, duration: number) {
    const { clientWidth, clientHeight } = map.getContainer();
    if (!clientWidth || !clientHeight) return;
    map.fitBounds(bounds, {
      padding: Math.min(80, clientWidth / 3, clientHeight / 3),
      duration,
    });
  }

  map.on("move", ({ originalEvent }) => {
    // Leave the camera where the user put it until they select a different route.
    if (originalEvent) routeBounds = null;
  });

  map.on("resize", () => {
    if (!routeBounds) return;
    const { clientWidth, clientHeight } = map.getContainer();
    const markerInset = 20;
    const isClipped = [routeBounds.getNorthWest(), routeBounds.getSouthEast()].some(coordinate => {
      const { x, y } = map.project(coordinate);
      return x < markerInset || x > clientWidth - markerInset
        || y < markerInset || y > clientHeight - markerInset;
    });
    if (isClipped) fitRoute(routeBounds, 0);
  });

  return (bounds: LngLatBounds | null) => {
    if (!bounds && routeBounds) map.stop();
    routeBounds = bounds;
    if (bounds) fitRoute(bounds, 800);
  };
}
