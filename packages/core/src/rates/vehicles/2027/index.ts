import type { VehicleClassId, VehicleRates } from "../../../types";
import { motorcycle } from "./motorcycle";
import { light } from "./light";
import { medium } from "./medium";
import { heavySingle } from "./heavy-single";
import { heavyMulti } from "./heavy-multi";

export const vehicleRates2027 = {
  motorcycle,
  light,
  medium,
  heavy_single: heavySingle,
  heavy_multi: heavyMulti,
} satisfies Record<VehicleClassId, VehicleRates>;
