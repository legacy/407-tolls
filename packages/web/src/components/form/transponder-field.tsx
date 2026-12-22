import { useId } from "react";
import type { VehicleClass } from "@407-tolls/core";
import { formatDollars } from "@/lib/format";
import { Toggle } from "../ui/toggle";
import { RadioCards } from "../ui/radio-cards";

export function TransponderField({
  vehicleClass,
  commute = false,
  checked,
  onChange,
}: {
  vehicleClass: VehicleClass;
  commute?: boolean;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const hintId = useId();
  if (vehicleClass.id === "motorcycle") {
    if (!commute) return null;
    return (
      <RadioCards
        label="Motorcycle billing"
        value={checked ? "with" : "without"}
        options={[
          {
            value: "without",
            label: "No transponder on account",
            detail: `${formatDollars(vehicleClass.monthlyAccountFeeCents)}/mo account fee`,
          },
          { value: "with", label: "Account has a transponder", detail: "No account fee" },
        ]}
        onChange={(value) => onChange(value === "with")}
      />
    );
  }

  return (
    <div className="space-y-1.5">
      <Toggle
        checked={checked}
        onChange={onChange}
        label={vehicleClass.requiresTransponder ? "I have a heavy transponder" : "I have a transponder"}
        describedBy={vehicleClass.requiresTransponder ? hintId : undefined}
      />
      {vehicleClass.requiresTransponder && (
        <p id={hintId} className="text-xs font-medium text-slate-700">
          407 ETR requires a valid heavy transponder for vehicles over 5,000 kg.
        </p>
      )}
    </div>
  );
}
