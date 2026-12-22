import type { TollPoint } from "@407-tolls/core";
import rawGantries from "./407-gantries.json";
import rawHighwayGeometry from "./407-highway-geometry.json";

export const gantries = rawGantries as unknown as TollPoint[];
export const highwayGeometry = rawHighwayGeometry as Array<[number, number]>;
