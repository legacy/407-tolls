import type { Interchange } from "@407-tolls/core";

import rawInterchanges from "./407-interchanges.json";

export const interchanges = rawInterchanges as unknown as Interchange[];
