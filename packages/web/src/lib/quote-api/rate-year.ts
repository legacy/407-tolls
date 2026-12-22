import { z } from "zod";
import { RateYearSchema } from "@407-tolls/core";

export const publishedRateYearQuery = z.string()
  .regex(/^[0-9]{4}$/)
  .transform(Number)
  .pipe(RateYearSchema);

export const quoteRateYearQuery = publishedRateYearQuery.optional();
