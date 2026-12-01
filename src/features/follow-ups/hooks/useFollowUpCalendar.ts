"use client";

import { useCallback, useMemo, useState } from "react";
import { addMonths, format, subMonths } from "date-fns";
import type { FollowUpEnrichedRow } from "../types/follow-up.types";
import {
  buildCalendarMonthGrid,
  parseMonthAnchor,
} from "../utils/follow-up.utils";

export function useFollowUpCalendar(
  rows: readonly FollowUpEnrichedRow[],
  todayDateStr: string,
) {
  const [monthCursor, setMonthCursor] = useState<Date>(() =>
    parseMonthAnchor(todayDateStr),
  );
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayDateStr);

  const prevMonth = useCallback(() => {
    setMonthCursor((prev) => subMonths(prev, 1));
  }, []);

  const nextMonth = useCallback(() => {
    setMonthCursor((prev) => addMonths(prev, 1));
  }, []);

  const goToToday = useCallback(() => {
    setMonthCursor(parseMonthAnchor(todayDateStr));
    setSelectedDateKey(todayDateStr);
  }, [todayDateStr]);

  const calendarCells = useMemo(
    () => buildCalendarMonthGrid(monthCursor, rows, todayDateStr),
    [monthCursor, rows, todayDateStr],
  );

  const selectedDateRows = useMemo(
    () => rows.filter((row) => row.followUp.followUpDate === selectedDateKey),
    [rows, selectedDateKey],
  );

  const monthLabel = format(monthCursor, "MMMM yyyy");

  return {
    monthCursor,
    monthLabel,
    selectedDateKey,
    setSelectedDateKey,
    calendarCells,
    selectedDateRows,
    prevMonth,
    nextMonth,
    goToToday,
  };
}

