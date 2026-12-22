import type { DayOfWeek, WeekdaySlot, WeekendSlot } from "@407-tolls/core";
import { StyledSelect, type StyledSelectOption } from "../ui/styled-select";

const ALL_DAYS: { value: DayOfWeek; label: string }[] = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
  { value: 0, label: "Sun" },
];

interface CommuteFieldsProps {
  commuteDays: DayOfWeek[];
  isRoundTrip: boolean;
  goWeekdaySlot: WeekdaySlot | "";
  returnWeekdaySlot: WeekdaySlot | "";
  goWeekendSlot: WeekendSlot | "";
  returnWeekendSlot: WeekendSlot | "";
  weekdayOptions: StyledSelectOption[];
  weekendOptions: StyledSelectOption[];
  onCommuteDaysChange: (days: DayOfWeek[]) => void;
  onGoWeekdaySlotChange: (slot: WeekdaySlot) => void;
  onReturnWeekdaySlotChange: (slot: WeekdaySlot) => void;
  onGoWeekendSlotChange: (slot: WeekendSlot) => void;
  onReturnWeekendSlotChange: (slot: WeekendSlot) => void;
}

export function CommuteFields({
  commuteDays,
  isRoundTrip,
  goWeekdaySlot,
  returnWeekdaySlot,
  goWeekendSlot,
  returnWeekendSlot,
  weekdayOptions,
  weekendOptions,
  onCommuteDaysChange,
  onGoWeekdaySlotChange,
  onReturnWeekdaySlotChange,
  onGoWeekendSlotChange,
  onReturnWeekendSlotChange,
}: CommuteFieldsProps) {
  const showWeekdayFields = commuteDays.some((day) => day >= 1 && day <= 5) ||
    goWeekdaySlot === "" || (isRoundTrip && returnWeekdaySlot === "");
  const showWeekendFields = commuteDays.includes(0) || commuteDays.includes(6) ||
    goWeekendSlot === "" || (isRoundTrip && returnWeekendSlot === "");
  const scheduleColumns = isRoundTrip ? "grid-cols-2" : "grid-cols-1";
  const timeError = "The saved time is unavailable. Choose a new time.";

  function toggleDay(day: DayOfWeek) {
    if (commuteDays.includes(day)) {
      if (commuteDays.length === 1) return;
      onCommuteDaysChange(commuteDays.filter((selectedDay) => selectedDay !== day));
    } else {
      onCommuteDaysChange([...commuteDays, day]);
    }
  }

  return (
    <>
      <div className="space-y-3">
        <span className="block text-sm font-medium text-slate-700">Days</span>
        <div className="grid grid-cols-7 gap-1.5">
          {ALL_DAYS.map(({ value, label }) => {
            const active = commuteDays.includes(value);
            return (
              <button
                key={value}
                type="button"
                aria-pressed={active}
                onClick={() => toggleDay(value)}
                className={`
                  flex h-9 items-center justify-center rounded-lg text-xs font-medium
                  transition-colors duration-150
                  ${
                    active
                      ? "bg-blue-600 text-white shadow-sm"
                      : "border border-slate-200 text-slate-500 hover:border-slate-300 hover:bg-slate-50"
                  }
                `}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {showWeekdayFields && (
        <div className="space-y-3">
          <span className="block text-sm font-medium text-slate-700">Weekday schedule</span>
          <div className={`grid gap-3 ${scheduleColumns}`}>
            <StyledSelect
              label="Departure"
              value={goWeekdaySlot}
              error={goWeekdaySlot === "" ? timeError : undefined}
              onChange={(value) => onGoWeekdaySlotChange(value as WeekdaySlot)}
              options={weekdayOptions}
            />
            {isRoundTrip && (
              <StyledSelect
                label="Return"
                value={returnWeekdaySlot}
                error={returnWeekdaySlot === "" ? timeError : undefined}
                onChange={(value) => onReturnWeekdaySlotChange(value as WeekdaySlot)}
                options={weekdayOptions}
              />
            )}
          </div>
        </div>
      )}

      {showWeekendFields && (
        <div className="space-y-3">
          <span className="block text-sm font-medium text-slate-700">Weekend schedule</span>
          <div className={`grid gap-3 ${scheduleColumns}`}>
            <StyledSelect
              label="Departure"
              value={goWeekendSlot}
              error={goWeekendSlot === "" ? timeError : undefined}
              onChange={(value) => onGoWeekendSlotChange(value as WeekendSlot)}
              options={weekendOptions}
            />
            {isRoundTrip && (
              <StyledSelect
                label="Return"
                value={returnWeekendSlot}
                error={returnWeekendSlot === "" ? timeError : undefined}
                onChange={(value) => onReturnWeekendSlotChange(value as WeekendSlot)}
                options={weekendOptions}
              />
            )}
          </div>
        </div>
      )}
    </>
  );
}
