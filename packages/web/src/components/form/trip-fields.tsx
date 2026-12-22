import type { DayType, WeekdaySlot, WeekendSlot } from "@407-tolls/core";
import { StyledSelect, type StyledSelectOption } from "../ui/styled-select";

interface TripFieldsProps {
  dayType: DayType;
  weekdaySlot: WeekdaySlot | "";
  weekendSlot: WeekendSlot | "";
  weekdayOptions: StyledSelectOption[];
  weekendOptions: StyledSelectOption[];
  onDayTypeChange: (dayType: DayType) => void;
  onWeekdaySlotChange: (slot: WeekdaySlot) => void;
  onWeekendSlotChange: (slot: WeekendSlot) => void;
}

export function TripFields({
  dayType,
  weekdaySlot,
  weekendSlot,
  weekdayOptions,
  weekendOptions,
  onDayTypeChange,
  onWeekdaySlotChange,
  onWeekendSlotChange,
}: TripFieldsProps) {
  const isWeekday = dayType === "weekday";
  const time = isWeekday ? weekdaySlot : weekendSlot;

  return (
    <div className="grid grid-cols-2 gap-3">
      <StyledSelect
        label="Day"
        value={dayType}
        onChange={(value) => onDayTypeChange(value as DayType)}
        options={[
          { value: "weekday", label: "Weekday" },
          { value: "weekend_or_holiday", label: "Weekend / Holiday" },
        ]}
      />
      <StyledSelect
        label="Time"
        value={time}
        error={time === "" ? "The saved time is unavailable. Choose a new time." : undefined}
        onChange={(value) => {
          if (isWeekday) onWeekdaySlotChange(value as WeekdaySlot);
          else onWeekendSlotChange(value as WeekendSlot);
        }}
        options={isWeekday ? weekdayOptions : weekendOptions}
      />
    </div>
  );
}
