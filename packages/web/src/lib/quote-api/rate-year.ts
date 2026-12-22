import { z } from "zod";
import { RateYearSchema } from "@407-tolls/core";

export const quoteRateYearQuery = z.string()
  .regex(/^[0-9]{4}$/)
  .transform(Number)
  .pipe(RateYearSchema)
  .optional();
