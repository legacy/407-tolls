import type {
  VehicleClass,
  VehicleClassId,
  VehicleRates,
  RateKey,
  DayType,
  Direction,
  WeekdaySlot,
  WeekendSlot,
  Zone,
} from "../types";
import type { RateYear } from "../types";
import { getRateSchedule, getRateYear } from "./rate-year";

const vehicleMetadata = {
  motorcycle: {
    id: "motorcycle",
    apiId: 1,
    name: "Motorcycle",
    description: "Two or three-wheeled motor vehicles.",
    hasTransponderOption: false,
    requiresTransponder: false,
  },
  light: {
    id: "light",
    apiId: 2,
    name: "Light Vehicle",
    description: "Cars, vans, SUVs, small pick-up trucks (under 5,000 kg).",
    hasTransponderOption: true,
    requiresTransponder: false,
  },
  medium: {
    id: "medium",
    apiId: 3,
    name: "Medium Vehicle",
    description: "Sprinter vans, large pick-up trucks and SUVs, trucks and vans towing a trailer (under 5,000 kg).",
    hasTransponderOption: true,
    requiresTransponder: false,
  },
  heavy_single: {
    id: "heavy_single",
    apiId: 4,
    name: "Heavy Single-Unit",
    description: "Buses, trucks, tractors (over 5,000 kg).",
    hasTransponderOption: true,
    requiresTransponder: true,
  },
  heavy_multi: {
    id: "heavy_multi",
    apiId: 6,
    name: "Heavy Multi-Unit",
    description: "Trucks and tractors with trailers (over 5,000 kg).",
    hasTransponderOption: true,
    requiresTransponder: true,
  },
} satisfies Record<VehicleClassId, Omit<VehicleClass, keyof VehicleRates>>;

export const VEHICLE_CLASSES = Object.values(vehicleMetadata);

export function getVehicleClass({
  id,
  rateYear = getRateYear(),
}: {
  id: VehicleClassId;
  rateYear?: RateYear;
}): VehicleClass {
  if (!Object.hasOwn(vehicleMetadata, id)) throw new Error(`Unknown vehicle class: ${id}`);
  return { ...vehicleMetadata[id], ...getRateSchedule(rateYear).vehicles[id] };
}

export function buildRateKey({
  dayType,
  direction,
  slot,
  zone,
}: {
  dayType: DayType;
  direction: Direction;
  slot: WeekdaySlot | WeekendSlot;
  zone: Zone;
}): RateKey {
  return `${dayType}:${direction}:${slot}:${zone}` as RateKey;
}

export function getRate({
  vehicleClassId,
  key,
}: {
  vehicleClassId: VehicleClassId;
  key: RateKey;
}): number {
  const vc = getVehicleClass({ id: vehicleClassId });
  const rate = vc.rates[key];
  if (rate === undefined) throw new Error(`Unknown rate key: ${key} for ${vehicleClassId}`);
  return rate;
}
