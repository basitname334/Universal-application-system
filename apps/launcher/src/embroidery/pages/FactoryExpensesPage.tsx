import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  createFactoryCashMovement,
  createFactoryExtra,
  fetchFactoryCashSession,
  fetchFactoryExtra,
} from "../api/factory";
import { useEmbroideryAccess, useInvalidateEmbroidery } from "../hooks/useEmbroidery";
import { EmbButton, EmbDataTable, EmbField, EmbInput, EmbPageShell, EmbPanel, EmbSelect } from "../ui/EmbUi";

function todayKey(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

const CATEGORIES = ["bijli", "petrol", "chai", "maintenance", "transport", "kharcha"];

export function FactoryExpensesPage(): JSX.Element {
  const { branchId } = useEmbroideryAccess();
  const invalidate = useInvalidateEmbroidery();
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("kharcha");
  const [payMode, setPayMode] = useState("cash");
  const [reason, setReason] = useState("");
  const [date, setDate] = useState(todayKey());

  const listQuery = useQuery({
    queryKey: ["embroidery", "factory", "extra", "expenses", branchId],
    enabled: Boolean(branchId),
    queryFn: () => fetchFactoryExtra("expenses", branchId),
  });
  const sessionQuery = useQuery({
    queryKey: ["embroidery", "factory", "cash-session", branchId],
    enabled: Boolean(branchId),
    queryFn: () => fetchFactoryCashSession(branchId),
  });

  const session = sessionQuery.data as { status?: string } | null | undefined;
  const shiftOpen = session?.status === "open";

  const saveMut = useMutation({
    mutationFn: async () => {
      const amountPkr = Math.max(1, Math.round(Number(amount) || 0));
      const narration = reason.trim() || category;
      if (payMode === "cash" && shiftOpen) {
        await createFactoryCashMovement({
          branchId,
          type: "cash_out",
          amountPkr,
          reason: narration,
          movementDate: date,
          recordExpense: true,
          expenseCategory: category,
        });
        return;
      }
      await createFactoryExtra("expenses", {
        branchId,
        payload: {
          expenseDate: date,
          category,
          amountPkr,
          payMode,
          narration,
          status: "posted",
        },
      });
    },
    onSuccess: () => {
      setAmount("");
      setReason("");
      invalidate(["factory"]);
      void listQuery.refetch();
    },
  });

  const rows = (listQuery.data ?? []) as Array<{
    id: string;
    expenseDate: string;
    category: string;
    amountPkr: number;
    payMode: string;
    narration?: string | null;
  }>;

  return (
    <EmbPageShell
      title="Kharcha"
      subtitle="Factory ka kharcha yahan asani se likho. Cash kharcha ke liye pehle shift start karo."
      error={
        (listQuery.error instanceof Error ? listQuery.error.message : null) ??
        (saveMut.error instanceof Error ? saveMut.error.message : null)
      }
    >
      <EmbPanel title="Naya kharcha">
        <div className="mb-3 flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`rounded-full border px-3 py-1 text-sm ${
                category === c ? "border-teal-600 bg-teal-50 dark:bg-teal-950/40" : "border-[color:var(--line)]"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <EmbField label="Date">
            <EmbInput type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </EmbField>
          <EmbField label="Kitna kharcha (PKR)">
            <EmbInput type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </EmbField>
          <EmbField label="Category">
            <EmbInput value={category} onChange={(e) => setCategory(e.target.value)} />
          </EmbField>
          <EmbField label="Kaise diya">
            <EmbSelect value={payMode} onChange={(e) => setPayMode(e.target.value)}>
              <option value="cash">Cash</option>
              <option value="bank">Bank</option>
              <option value="jazzcash">JazzCash</option>
            </EmbSelect>
          </EmbField>
          <EmbField label="Wajah">
            <EmbInput value={reason} onChange={(e) => setReason(e.target.value)} placeholder="kya kharida / kis liye" />
          </EmbField>
          <div className="flex items-end">
            <EmbButton disabled={!amount || saveMut.isPending} onClick={() => saveMut.mutate()}>
              Kharcha save
            </EmbButton>
          </div>
        </div>
        {payMode === "cash" && !shiftOpen ? (
          <p className="mt-3 text-sm text-[color:var(--muted)]">
            Shift band hai — cash kharcha register mein save hoga. Drawer update ke liye pehle shift start karo.
          </p>
        ) : null}
      </EmbPanel>

      <EmbPanel title="Kharcha list">
        <EmbDataTable
          loading={listQuery.isLoading}
          empty="Abhi koi kharcha nahi"
          rowKey={(r) => r.id}
          rows={rows}
          columns={[
            { key: "expenseDate", header: "Date" },
            { key: "category", header: "Category" },
            { key: "amountPkr", header: "Amount", render: (r) => Number(r.amountPkr).toLocaleString() },
            { key: "payMode", header: "Mode" },
            { key: "narration", header: "Wajah", render: (r) => r.narration || "—" },
          ]}
        />
      </EmbPanel>
    </EmbPageShell>
  );
}
