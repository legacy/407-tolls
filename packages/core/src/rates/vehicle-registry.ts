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

export const VEHICLE_CLASS_THRESHOLDS = {
  weightKg: 5000,
  lengthMetres: 6.09,
  heightMetres: 2.03,
} as const;

const { weightKg, lengthMetres, heightMetres } = VEHICLE_CLASS_THRESHOLDS;
const weightLabel = `${weightKg.toLocaleString("en-CA")} kg`;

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
    description: `Cars, vans, SUVs and small pickups under ${weightLabel}, shorter than ${lengthMetres} m and under ${heightMetres} m tall. See Medium for vans, SUVs or pickups towing a trailer.`,
    hasTransponderOption: true,
    requiresTransponder: false,
  },
  medium: {
    id: "medium",
    apiId: 3,
    name: "Medium Vehicle",
    description: `Under ${weightLabel} and at least ${lengthMetres} m long or at least ${heightMetres} m tall. Also covers vans, pickups and SUVs in that weight range when towing a trailer.`,
    hasTransponderOption: true,
    requiresTransponder: false,
  },
  heavy_single: {
    id: "heavy_single",
    apiId: 4,
    name: "Heavy Single-Unit",
    description: `A truck, tractor or bus without a trailer, with a gross or registered gross weight over ${weightLabel}.`,
    hasTransponderOption: true,
    requiresTransponder: true,
  },
  heavy_multi: {
    id: "heavy_multi",
    apiId: 6,
    name: "Heavy Multi-Unit",
    description: `A truck or tractor towing one or more trailers, with a gross or registered gross weight over ${weightLabel}.`,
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
