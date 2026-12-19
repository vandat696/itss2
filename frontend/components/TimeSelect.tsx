"use client";

import { useMemo } from "react";

const QUARTER_HOUR_TIMES: readonly string[] = Array.from({ length: 24 * 4 }, (_, index) => {
  const hour = String(Math.floor(index / 4)).padStart(2, "0");
  const minute = String((index % 4) * 15).padStart(2, "0");
  return `${hour}:${minute}`;
});

type Props = {
  id?: string;
  "aria-describedby"?: string;
  name: string;
  defaultValue: string;
  required?: boolean;
};

export function TimeSelect({ id, "aria-describedby": ariaDescribedBy, name, defaultValue, required }: Props) {
  const options = useMemo(() => {
    if (!defaultValue || QUARTER_HOUR_TIMES.includes(defaultValue)) return QUARTER_HOUR_TIMES;
    return [...QUARTER_HOUR_TIMES, defaultValue].sort();
  }, [defaultValue]);

  return (
    <select
      id={id}
      aria-describedby={ariaDescribedBy}
      className="time-select"
      name={name}
      defaultValue={defaultValue}
      required={required}
    >
      {options.map((value) => (
        <option key={value} value={value}>
          {value}
        </option>
      ))}
    </select>
  );
}
