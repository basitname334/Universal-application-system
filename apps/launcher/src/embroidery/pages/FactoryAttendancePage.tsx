import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import {
  clockFactoryAttendance,
  fetchFactoryAttendanceBoard,
  fetchFactoryAttendanceHistory,
  fetchFactoryShiftSettings,
  saveFactoryShiftSettings,
} from "../api/factory";
import { useEmbroideryAccess, useInvalidateEmbroidery } from "../hooks/useEmbroidery";
import { shiftLabel, type FactoryWorkShift } from "../lib/shifts";
import {
  EmbButton,
  EmbDataTable,
  EmbField,
  EmbInput,
  EmbKpiCard,
  EmbPageShell,
  EmbPanel,
  EmbSelect,
} from "../ui/EmbUi";

function todayKey(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function shiftDate(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00+05:00`);
  d.setDate(d.getDate() + days);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

function clockLabel(iso?: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleTimeString("en-PK", {
    timeZone: "Asia/Karachi",
    hour: "2-digit",
    minute: "2-digit",
  });
}

type BoardRow = {
  operatorId: string;
  code: string;
  name: string;
  status: string;
  hours: number;
  overtimeHours: number;
  checkInAt?: string | null;
  checkOutAt?: string | null;
};

export function FactoryAttendancePage(): JSX.Element {
  const { branchId, canManage } = useEmbroideryAccess();
  const invalidate = useInvalidateEmbroidery();
  const [date, setDate] = useState(todayKey());
  const [shift, setShift] = useState<FactoryWorkShift>("day");
  const [historyFrom, setHistoryFrom] = useState(shiftDate(todayKey(), -6));
  const [times, setTimes] = useState<Record<string, { inTime: string; outTime: string; ot: string }>>({});

  const settingsQuery = useQuery({
    queryKey: ["embroidery", "factory", "shift-settings", branchId],
    enabled: Boolean(branchId),
    queryFn: () => fetchFactoryShiftSettings(branchId),
  });
  const shiftsPerDay = settingsQuery.data?.shiftsPerDay === 2 ? 2 : 1;

  useEffect(() => {
    if (shiftsPerDay === 1 && shift !== "day") setShift("day");
  }, [shiftsPerDay, shift]);

  const boardQuery = useQuery({
    queryKey: ["embroidery", "factory", "attendance-board", branchId, date, shift],
    enabled: Boolean(branchId),
    queryFn: () => fetchFactoryAttendanceBoard(branchId, date, shift),
  });
  const historyQuery = useQuery({
    queryKey: ["embroidery", "factory", "attendance-history", branchId, historyFrom, date],
    enabled: Boolean(branchId),
    queryFn: () => fetchFactoryAttendanceHistory(branchId, historyFrom, date),
  });

  const clockMut = useMutation({
    mutationFn: (body: Record<string, unknown>) => clockFactoryAttendance(body),
    onSuccess: () => {
      invalidate(["factory"]);
      void boardQuery.refetch();
      void historyQuery.refetch();
    },
  });
  const saveSettingsMut = useMutation({
    mutationFn: (next: 1 | 2) => saveFactoryShiftSettings({ branchId: branchId!, shiftsPerDay: next }),
    onSuccess: () => {
      invalidate(["factory"]);
      void settingsQuery.refetch();
      void boardQuery.refetch();
    },
  });

  const board = (boardQuery.data ?? {}) as {
    present?: number;
    absent?: number;
    overtimeHours?: number;
    rows?: BoardRow[];
  };
  const rows = board.rows ?? [];
  const history = (historyQuery.data ?? []) as Array<{
    id: string;
    attendDate: string;
    operatorName: string;
    shift: string;
    status: string;
    hours: number;
    overtimeHours: number;
    checkInAt?: string | null;
    checkOutAt?: string | null;
  }>;

  const otTotal = useMemo(() => Number(board.overtimeHours ?? 0), [board.overtimeHours]);

  function timesFor(id: string) {
    return times[id] ?? { inTime: "", outTime: "", ot: "" };
  }

  function clock(row: BoardRow, action: string) {
    const t = timesFor(row.operatorId);
    clockMut.mutate({
      branchId,
      operatorId: row.operatorId,
      attendDate: date,
      shift,
      action,
      checkInAt: t.inTime || null,
      checkOutAt: t.outTime || null,
      overtimeHours: t.ot ? Number(t.ot) : undefined,
    });
  }

  return (
    <EmbPageShell
      title="Attendance — kab aaye, kab gaye"
      subtitle="Har din operator ka aaya / gaya time, overtime, aur hazri."
      error={
        (boardQuery.error instanceof Error ? boardQuery.error.message : null) ??
        (settingsQuery.error instanceof Error ? settingsQuery.error.message : null) ??
        (saveSettingsMut.error instanceof Error ? saveSettingsMut.error.message : null) ??
        (clockMut.error instanceof Error ? clockMut.error.message : null)
      }
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <EmbKpiCard label="Hazir" value={String(board.present ?? 0)} />
        <EmbKpiCard label="Ghair hazir" value={String(board.absent ?? 0)} />
        <EmbKpiCard label="Overtime hours" value={String(otTotal)} />
      </div>

      <EmbPanel title="Din aur shift">
        <div className="grid gap-3 sm:grid-cols-4">
          <EmbField label="Date">
            <EmbInput type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </EmbField>
          <EmbField label="1 din mein shift">
            <EmbSelect
              value={String(shiftsPerDay)}
              disabled={!canManage || saveSettingsMut.isPending || settingsQuery.isLoading}
              onChange={(e) => saveSettingsMut.mutate(e.target.value === "2" ? 2 : 1)}
            >
              <option value="1">1 shift</option>
              <option value="2">2 shifts (Day aur Night)</option>
            </EmbSelect>
          </EmbField>
          <EmbField label="Shift">
            {shiftsPerDay === 2 ? (
              <EmbSelect value={shift} onChange={(e) => setShift(e.target.value as FactoryWorkShift)}>
                <option value="day">Day</option>
                <option value="night">Night</option>
              </EmbSelect>
            ) : (
              <EmbInput value="Day" readOnly />
            )}
          </EmbField>
          <div className="flex items-end gap-2">
            <EmbButton variant="secondary" onClick={() => setDate((d) => shiftDate(d, -1))}>
              Pichla din
            </EmbButton>
            <EmbButton variant="secondary" onClick={() => setDate((d) => shiftDate(d, 1))}>
              Agla din
            </EmbButton>
          </div>
        </div>
      </EmbPanel>

      <EmbPanel title="Aaj ki hazri">
        {boardQuery.isLoading ? (
          <p className="text-sm text-[color:var(--muted)]">Hazri load ho rahi hai…</p>
        ) : rows.length === 0 ? (
          <p className="text-sm text-[color:var(--muted)]">Is branch par koi operator nahi.</p>
        ) : (
          <div className="space-y-3">
            {rows.map((row) => {
              const t = timesFor(row.operatorId);
              return (
                <div key={row.operatorId} className="rounded-lg border border-[color:var(--line)] p-3">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold">
                        {row.code} · {row.name}
                      </div>
                      <div className="text-xs text-[color:var(--muted)]">
                        Status: {row.status} · Aaya {clockLabel(row.checkInAt)} · Gaya {clockLabel(row.checkOutAt)} ·
                        Hours {row.hours} · OT {row.overtimeHours}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <EmbButton disabled={clockMut.isPending} onClick={() => clock(row, "in")}>
                        Aaya
                      </EmbButton>
                      <EmbButton disabled={clockMut.isPending} onClick={() => clock(row, "out")}>
                        Gaya
                      </EmbButton>
                      <EmbButton variant="secondary" disabled={clockMut.isPending} onClick={() => clock(row, "absent")}>
                        Absent
                      </EmbButton>
                      <EmbButton variant="secondary" disabled={clockMut.isPending} onClick={() => clock(row, "half")}>
                        Half
                      </EmbButton>
                    </div>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-4">
                    <EmbField label="Aaya time">
                      <EmbInput
                        type="time"
                        value={t.inTime}
                        onChange={(e) =>
                          setTimes((prev) => ({ ...prev, [row.operatorId]: { ...t, inTime: e.target.value } }))
                        }
                      />
                    </EmbField>
                    <EmbField label="Gaya time">
                      <EmbInput
                        type="time"
                        value={t.outTime}
                        onChange={(e) =>
                          setTimes((prev) => ({ ...prev, [row.operatorId]: { ...t, outTime: e.target.value } }))
                        }
                      />
                    </EmbField>
                    <EmbField label="Overtime hours">
                      <EmbInput
                        type="number"
                        value={t.ot}
                        onChange={(e) =>
                          setTimes((prev) => ({ ...prev, [row.operatorId]: { ...t, ot: e.target.value } }))
                        }
                      />
                    </EmbField>
                    <div className="flex items-end">
                      <EmbButton variant="secondary" disabled={clockMut.isPending} onClick={() => clock(row, "save")}>
                        Time save
                      </EmbButton>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </EmbPanel>

      <EmbPanel title="Day by day history">
        <div className="mb-3 max-w-xs">
          <EmbField label="History from">
            <EmbInput type="date" value={historyFrom} onChange={(e) => setHistoryFrom(e.target.value)} />
          </EmbField>
        </div>
        <EmbDataTable
          loading={historyQuery.isLoading}
          empty="Is range mein attendance nahi"
          rowKey={(r) => r.id}
          rows={history}
          columns={[
            { key: "attendDate", header: "Date" },
            { key: "operatorName", header: "Operator" },
            { key: "shift", header: "Shift", render: (r) => shiftLabel(r.shift) },
            { key: "checkInAt", header: "Aaya", render: (r) => clockLabel(r.checkInAt) },
            { key: "checkOutAt", header: "Gaya", render: (r) => clockLabel(r.checkOutAt) },
            { key: "hours", header: "Hours" },
            { key: "overtimeHours", header: "OT" },
            { key: "status", header: "Status" },
          ]}
        />
      </EmbPanel>
    </EmbPageShell>
  );
}
