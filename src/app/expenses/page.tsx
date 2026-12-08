
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";

import AppShell from "@/components/layout/AppShell";

import {
  getExpenses,
  Expense,
} from "@/services/expenseService";

import {
  Search,
  RefreshCw,
  Download,
  X,
  Eye,
  Filter,
  FileSpreadsheet,
  CalendarDays,
  Plus,
  CheckCircle2,
  Clock3,
  XCircle,
  Wallet,
  ReceiptText,
} from "lucide-react";

export const dynamic = "force-dynamic";

// ============================================================
// HELPERS
// ============================================================

const currency = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatCurrency(value: number) {
  return currency.format(Number(value || 0));
}

function formatDate(value: string | null | undefined) {
  if (!value) return "—";

  // Avoid timezone shifts for date-only values.
  const parts = value.slice(0, 10).split("-");

  if (parts.length === 3) {
    const [year, month, day] = parts.map(Number);

    const date = new Date(year, month - 1, day);

    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    }
  }

  return value;
}

function formatPaymentMethod(value: string) {
  switch (value) {
    case "cash":
      return "Cash";
    case "bank":
      return "Bank";
    case "credit":
      return "Credit / Pay Later";
    default:
      return value || "—";
  }
}

function formatStatus(value: string) {
  switch (value) {
    case "posted":
      return "Posted";
    case "draft":
      return "Draft";
    case "cancelled":
      return "Cancelled";
    default:
      return value || "—";
  }
}

function escapeCsv(value: unknown) {
  const text = String(value ?? "");

  if (
    text.includes(",") ||
    text.includes('"') ||
    text.includes("\n")
  ) {
    return `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

// ============================================================
// PAGE
// ============================================================

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [paymentMethodFilter, setPaymentMethodFilter] =
    useState("All");
  const [supplierFilter, setSupplierFilter] = useState("All");
  const [accountFilter, setAccountFilter] = useState("All");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [showFilters, setShowFilters] = useState(true);

  // ==========================================================
  // LOAD EXPENSES
  // ==========================================================

  async function loadExpenses(showRefresh = false) {
    try {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const data = await getExpenses();

      setExpenses(data);
    } catch (error) {
      console.error("Failed to load expenses:", error);
      toast.error("Unable to load expenses.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadExpenses();
  }, []);

  // ==========================================================
  // FILTER OPTIONS
  // ==========================================================

  const supplierOptions = useMemo(() => {
    const suppliers = new Map<number, string>();

    expenses.forEach((expense) => {
      if (expense.supplier && expense.supplier_detail) {
        suppliers.set(
          expense.supplier,
          expense.supplier_detail.company_name
        );
      }
    });

    return Array.from(suppliers.entries()).sort((a, b) =>
      a[1].localeCompare(b[1])
    );
  }, [expenses]);

  const accountOptions = useMemo(() => {
    const accounts = new Map<number, string>();

    expenses.forEach((expense) => {
      if (expense.expense_account_detail) {
        accounts.set(
          expense.expense_account,
          `${expense.expense_account_detail.code} - ${expense.expense_account_detail.name}`
        );
      }
    });

    return Array.from(accounts.entries()).sort((a, b) =>
      a[1].localeCompare(b[1])
    );
  }, [expenses]);

  const statuses = useMemo(() => {
    const values = expenses
      .map((expense) => expense.status)
      .filter(Boolean);

    return [
      "All",
      ...Array.from(new Set(values)).sort(),
    ];
  }, [expenses]);

  const paymentMethods = useMemo(() => {
    const values = expenses
      .map((expense) => expense.payment_method)
      .filter(Boolean);

    return [
      "All",
      ...Array.from(new Set(values)).sort(),
    ];
  }, [expenses]);

  // ==========================================================
  // FILTER EXPENSES
  // ==========================================================

  const filteredExpenses = useMemo(() => {
    const query = search.trim().toLowerCase();

    return expenses.filter((expense) => {
      const matchesSearch =
        !query ||
        [
          expense.expense_number,
          expense.reference,
          expense.description,
          expense.supplier_detail?.company_name,
          expense.supplier_detail?.vendor_code,
          expense.expense_account_detail?.code,
          expense.expense_account_detail?.name,
          expense.payment_account_detail?.code,
          expense.payment_account_detail?.name,
          expense.payment_method,
          expense.status,
          expense.journal_reference,
          expense.created_by_name,
          expense.amount,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(query);

      const matchesStatus =
        statusFilter === "All" ||
        expense.status === statusFilter;

      const matchesPaymentMethod =
        paymentMethodFilter === "All" ||
        expense.payment_method === paymentMethodFilter;

      const matchesSupplier =
        supplierFilter === "All" ||
        expense.supplier === Number(supplierFilter);

      const matchesAccount =
        accountFilter === "All" ||
        expense.expense_account === Number(accountFilter);

      const expenseDate = expense.date?.slice(0, 10) || "";

      const matchesFrom =
        !fromDate || expenseDate >= fromDate;

      const matchesTo =
        !toDate || expenseDate <= toDate;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesPaymentMethod &&
        matchesSupplier &&
        matchesAccount &&
        matchesFrom &&
        matchesTo
      );
    });
  }, [
    expenses,
    search,
    statusFilter,
    paymentMethodFilter,
    supplierFilter,
    accountFilter,
    fromDate,
    toDate,
  ]);

  // ==========================================================
  // EXPENSE CALCULATIONS
  // All calculations use the currently filtered records.
  // ==========================================================

  const stats = useMemo(() => {
    const posted = filteredExpenses.filter(
      (expense) => expense.status === "posted"
    );

    const drafts = filteredExpenses.filter(
      (expense) => expense.status === "draft"
    );

    const cancelled = filteredExpenses.filter(
      (expense) => expense.status === "cancelled"
    );

    const sumAmount = (items: Expense[]) =>
      items.reduce(
        (total, expense) =>
          total + Number(expense.amount || 0),
        0
      );

    return {
      total: filteredExpenses.length,

      postedCount: posted.length,
      draftCount: drafts.length,
      cancelledCount: cancelled.length,

      postedAmount: sumAmount(posted),
      draftAmount: sumAmount(drafts),
      cancelledAmount: sumAmount(cancelled),

      // Includes all displayed records, including cancelled
      // records, for reconciliation with the visible register.
      registerTotal: sumAmount(filteredExpenses),
    };
  }, [filteredExpenses]);

  // ==========================================================
  // CLEAR FILTERS
  // ==========================================================

  function clearFilters() {
    setSearch("");
    setStatusFilter("All");
    setPaymentMethodFilter("All");
    setSupplierFilter("All");
    setAccountFilter("All");
    setFromDate("");
    setToDate("");
  }

  // ==========================================================
  // CSV EXPORT
  // ==========================================================

  function exportCsv() {
    if (filteredExpenses.length === 0) {
      toast.error("There are no expenses to export.");
      return;
    }

    const headers = [
      "No",
      "Date",
      "Expense Number",
      "Reference",
      "Description",
      "Supplier",
      "Expense Account Code",
      "Expense Account",
      "Payment Account",
      "Payment Method",
      "Amount",
      "Status",
      "Journal Reference",
      "Created By",
    ];

    const rows = filteredExpenses.map((expense, index) => [
      index + 1,
      formatDate(expense.date),
      expense.expense_number,
      expense.reference,
      expense.description,
      expense.supplier_detail?.company_name || "No supplier",
      expense.expense_account_detail?.code || "",
      expense.expense_account_detail?.name || "",
      expense.payment_account_detail?.name || "",
      formatPaymentMethod(expense.payment_method),
      expense.amount,
      formatStatus(expense.status),
      expense.journal_reference || "",
      expense.created_by_name || "",
    ]);

    const csv = [
      headers,
      ...rows,
      [],
      ["REGISTER TOTAL", "", "", "", "", "", "", "", "", "", stats.registerTotal],
      ["POSTED AMOUNT", "", "", "", "", "", "", "", "", "", stats.postedAmount],
      ["DRAFT AMOUNT", "", "", "", "", "", "", "", "", "", stats.draftAmount],
      ["CANCELLED AMOUNT", "", "", "", "", "", "", "", "", "", stats.cancelledAmount],
    ]
      .map((row) => row.map(escapeCsv).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `tochams_expense_register_${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);

    toast.success("Expense register exported successfully.");
  }

  // ==========================================================
  // LOADING
  // ==========================================================

  if (loading) {
    return (
      <AppShell
        title="Expenses"
        subtitle="Excel-style expense register and accounting control"
      >
        <div className="flex min-h-[520px] items-center justify-center rounded-xl border border-slate-200 bg-white">
          <div className="text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-emerald-600" />

            <p className="mt-4 text-sm font-semibold text-slate-700">
              Loading Expense Register
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Reading expense records from the ERP...
            </p>
          </div>
        </div>
      </AppShell>
    );
  }

  // ==========================================================
  // PAGE
  // ==========================================================

  return (
    <AppShell
      title="Expenses"
      subtitle="Excel-style expense register and accounting control"
      breadcrumbs={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Expenses" },
      ]}
      actions={[
        {
          label: "Record Expense",
          href: "/expenses/add",
        },
      ]}
    >
      <div className="min-w-0 space-y-4">

        {/* =====================================================
            SPREADSHEET TOOLBAR
        ====================================================== */}

        <div className="overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm">

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-300 bg-slate-100 px-3 py-2">

            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded bg-emerald-600 text-white">
                <FileSpreadsheet size={17} />
              </div>

              <div>
                <h1 className="text-sm font-bold text-slate-800">
                  Expense Register
                </h1>

                <p className="text-[10px] text-slate-500">
                  Tochams ERP expense worksheet
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1">

              <Link
                href="/expenses/add"
                className="inline-flex h-8 items-center gap-1 rounded border border-indigo-600 bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Plus size={13} />
                Record Expense
              </Link>

              <button
                type="button"
                onClick={() => loadExpenses(true)}
                disabled={refreshing}
                className="inline-flex h-8 items-center gap-1 rounded border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw
                  size={13}
                  className={refreshing ? "animate-spin" : ""}
                />
                Refresh
              </button>

              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex h-8 items-center gap-1 rounded border border-emerald-700 bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Download size={13} />
                Export CSV
              </button>

            </div>
          </div>

          {/* ===================================================
              SUMMARY FORMULAS
          ==================================================== */}

          <div className="grid grid-cols-2 border-b border-slate-300 sm:grid-cols-4">

            <FormulaCell
              label="TOTAL EXPENSE RECORDS"
              formula="=COUNTA(Expense Reference)"
              value={String(stats.total)}
            />

            <FormulaCell
              label="POSTED EXPENSES"
              formula="=SUM(Posted Amount)"
              value={formatCurrency(stats.postedAmount)}
              valueClass="text-emerald-700"
            />

            <FormulaCell
              label="DRAFT EXPENSES"
              formula="=SUM(Draft Amount)"
              value={formatCurrency(stats.draftAmount)}
              valueClass="text-amber-600"
            />

            <FormulaCell
              label="CANCELLED EXPENSES"
              formula="=SUM(Cancelled Amount)"
              value={formatCurrency(stats.cancelledAmount)}
              valueClass="text-red-600"
            />

          </div>

          {/* ===================================================
              FILTER BAR
          ==================================================== */}

          <div className="border-b border-slate-300 bg-slate-50">

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-3 py-2">

              <div className="flex items-center gap-2">
                <Filter size={14} className="text-slate-500" />

                <span className="text-xs font-bold text-slate-700">
                  Filters
                </span>

                <span className="text-[10px] text-slate-400">
                  {filteredExpenses.length} of {expenses.length} records
                </span>
              </div>

              <div className="flex items-center gap-1">

                <button
                  type="button"
                  onClick={() => setShowFilters(!showFilters)}
                  className="rounded border border-slate-300 bg-white px-2 py-1 text-[10px] font-semibold text-slate-600"
                >
                  {showFilters ? "Hide Filters" : "Show Filters"}
                </button>

                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-[10px] font-semibold text-slate-600 hover:bg-slate-100"
                >
                  <X size={11} />
                  Clear
                </button>

              </div>
            </div>

            {showFilters && (
              <div className="grid grid-cols-1 gap-px bg-slate-300 sm:grid-cols-2 lg:grid-cols-7">

                <FilterField label="SEARCH">
                  <div className="relative">
                    <Search
                      size={13}
                      className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search expenses..."
                      className="h-8 w-full border-0 bg-white pl-7 pr-2 text-xs outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </FilterField>

                <FilterField label="STATUS">
                  <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    className="h-8 w-full border-0 bg-white px-2 text-xs outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {status === "All"
                          ? "All Statuses"
                          : formatStatus(status)}
                      </option>
                    ))}
                  </select>
                </FilterField>

                <FilterField label="EXPENSE ACCOUNT">
                  <select
                    value={accountFilter}
                    onChange={(event) => setAccountFilter(event.target.value)}
                    className="h-8 w-full border-0 bg-white px-2 text-xs outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="All">All Accounts</option>

                    {accountOptions.map(([id, name]) => (
                      <option key={id} value={id}>
                        {name}
                      </option>
                    ))}
                  </select>
                </FilterField>

                <FilterField label="SUPPLIER">
                  <select
                    value={supplierFilter}
                    onChange={(event) => setSupplierFilter(event.target.value)}
                    className="h-8 w-full border-0 bg-white px-2 text-xs outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="All">All Suppliers</option>

                    {supplierOptions.map(([id, name]) => (
                      <option key={id} value={id}>
                        {name}
                      </option>
                    ))}
                  </select>
                </FilterField>

                <FilterField label="PAYMENT METHOD">
                  <select
                    value={paymentMethodFilter}
                    onChange={(event) =>
                      setPaymentMethodFilter(event.target.value)
                    }
                    className="h-8 w-full border-0 bg-white px-2 text-xs outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {paymentMethods.map((method) => (
                      <option key={method} value={method}>
                        {method === "All"
                          ? "All Methods"
                          : formatPaymentMethod(method)}
                      </option>
                    ))}
                  </select>
                </FilterField>

                <FilterField label="DATE FROM">
                  <div className="relative">
                    <CalendarDays
                      size={13}
                      className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      type="date"
                      value={fromDate}
                      onChange={(event) => setFromDate(event.target.value)}
                      className="h-8 w-full border-0 bg-white pl-7 pr-1 text-xs outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </FilterField>

                <FilterField label="DATE TO">
                  <div className="relative">
                    <CalendarDays
                      size={13}
                      className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      type="date"
                      value={toDate}
                      onChange={(event) => setToDate(event.target.value)}
                      className="h-8 w-full border-0 bg-white pl-7 pr-1 text-xs outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </FilterField>

              </div>
            )}
          </div>
        </div>

        {/* =====================================================
            REGISTER INFORMATION
        ====================================================== */}

        <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-300 bg-white px-3 py-2 text-[10px]">

          <div className="flex flex-wrap items-center gap-4">

            <span>
              <strong className="text-slate-700">
                POSTED:
              </strong>{" "}
              <span className="font-bold text-emerald-700">
                {stats.postedCount}
              </span>
            </span>

            <span>
              <strong className="text-slate-700">
                DRAFT:
              </strong>{" "}
              <span className="font-bold text-amber-600">
                {stats.draftCount}
              </span>
            </span>

            <span>
              <strong className="text-slate-700">
                CANCELLED:
              </strong>{" "}
              <span className="font-bold text-red-600">
                {stats.cancelledCount}
              </span>
            </span>

            <span>
              <strong className="text-slate-700">
                RECORDS:
              </strong>{" "}
              {filteredExpenses.length}
            </span>

          </div>

          <div>
            <strong className="text-slate-700">
              REGISTER TOTAL:
            </strong>{" "}
            <span className="font-bold text-blue-700">
              {formatCurrency(stats.registerTotal)}
            </span>
          </div>

        </div>

        {/* =====================================================
            EXCEL-STYLE EXPENSE TABLE
        ====================================================== */}

        <div className="overflow-hidden rounded-lg border border-slate-400 bg-white shadow-sm">

          <div className="overflow-x-auto">

            <table className="w-full min-w-[1550px] border-collapse text-[10px]">

              <thead className="sticky top-0 z-20">
                <tr className="bg-[#D9EAF7] text-slate-700">

                  <TableHead>#</TableHead>
                  <TableHead>DATE</TableHead>
                  <TableHead>EXPENSE REFERENCE</TableHead>
                  <TableHead>DESCRIPTION</TableHead>
                  <TableHead>SUPPLIER</TableHead>
                  <TableHead>EXPENSE ACCOUNT</TableHead>
                  <TableHead>PAYMENT ACCOUNT</TableHead>
                  <TableHead>PAYMENT METHOD</TableHead>
                  <TableHead align="right">AMOUNT</TableHead>
                  <TableHead>STATUS</TableHead>
                  <TableHead>JOURNAL</TableHead>
                  <TableHead>VIEW</TableHead>

                </tr>
              </thead>

              <tbody>

                {filteredExpenses.length === 0 ? (
                  <tr>
                    <td
                      colSpan={12}
                      className="border border-slate-300 px-4 py-16 text-center"
                    >
                      <div className="text-sm font-semibold text-slate-500">
                        No expenses found
                      </div>

                      <div className="mt-1 text-xs text-slate-400">
                        Try changing or clearing the filters.
                      </div>

                      <Link
                        href="/expenses/add"
                        className="mt-4 inline-flex items-center gap-1 rounded bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        <Plus size={13} />
                        Record Expense
                      </Link>
                    </td>
                  </tr>
                ) : (
                  filteredExpenses.map((expense, index) => {
                    const isPosted = expense.status === "posted";
                    const isDraft = expense.status === "draft";
                    const isCancelled = expense.status === "cancelled";

                    return (
                      <tr
                        key={expense.id}
                        className={
                          index % 2 === 0
                            ? "bg-white hover:bg-blue-50"
                            : "bg-slate-50 hover:bg-blue-50"
                        }
                      >

                        {/* ROW NUMBER */}
                        <td className="border border-slate-300 bg-slate-100 px-2 py-2 text-center font-semibold text-slate-500">
                          {index + 1}
                        </td>

                        {/* DATE */}
                        <td className="whitespace-nowrap border border-slate-300 px-2 py-2">
                          {formatDate(expense.date)}
                        </td>

                        {/* REFERENCE */}
                        <td className="border border-slate-300 px-2 py-2">
                          <Link
                            href={`/expenses/${expense.id}`}
                            className="font-bold text-blue-700 hover:underline"
                          >
                            {expense.expense_number}
                          </Link>

                          {expense.reference &&
                            expense.reference !== expense.expense_number && (
                              <div className="mt-0.5 text-[9px] text-slate-400">
                                Ref: {expense.reference}
                              </div>
                            )}

                          <div className="text-[9px] text-slate-400">
                            ID #{expense.id}
                          </div>
                        </td>

                        {/* DESCRIPTION */}
                        <td
                          className="max-w-[250px] truncate border border-slate-300 px-2 py-2"
                          title={expense.description}
                        >
                          {expense.description || "—"}
                        </td>

                        {/* SUPPLIER */}
                        <td className="border border-slate-300 px-2 py-2">
                          {expense.supplier_detail?.company_name || "No supplier"}
                        </td>

                        {/* EXPENSE ACCOUNT */}
                        <td className="border border-slate-300 px-2 py-2">
                          <div className="font-medium text-slate-700">
                            {expense.expense_account_detail?.name || "—"}
                          </div>

                          <div className="text-[9px] text-slate-400">
                            {expense.expense_account_detail?.code || ""}
                          </div>
                        </td>

                        {/* PAYMENT ACCOUNT */}
                        <td className="border border-slate-300 px-2 py-2">
                          <div className="font-medium text-slate-700">
                            {expense.payment_account_detail?.name || "—"}
                          </div>

                          <div className="text-[9px] text-slate-400">
                            {expense.payment_account_detail?.code || ""}
                          </div>
                        </td>

                        {/* PAYMENT METHOD */}
                        <td className="border border-slate-300 px-2 py-2">
                          {formatPaymentMethod(expense.payment_method)}
                        </td>

                        {/* AMOUNT */}
                        <td
                          className={`whitespace-nowrap border border-slate-300 px-2 py-2 text-right font-bold ${
                            isCancelled
                              ? "text-slate-400 line-through"
                              : "text-red-600"
                          }`}
                        >
                          {formatCurrency(Number(expense.amount))}
                        </td>

                        {/* STATUS */}
                        <td className="border border-slate-300 px-2 py-2">

                          <span
                            className={
                              isPosted
                                ? "font-bold text-emerald-700"
                                : isCancelled
                                  ? "font-bold text-red-600"
                                  : "font-semibold text-amber-600"
                            }
                          >
                            {formatStatus(expense.status)}
                          </span>

                        </td>

                        {/* JOURNAL */}
                        <td className="border border-slate-300 px-2 py-2">
                          {expense.journal_reference || (
                            <span className="text-slate-400">
                              {isDraft ? "Not posted" : "—"}
                            </span>
                          )}
                        </td>

                        {/* VIEW */}
                        <td className="border border-slate-300 px-2 py-2 text-center">
                          <Link
                            href={`/expenses/${expense.id}`}
                            className="inline-flex items-center gap-1 rounded border border-blue-300 bg-blue-50 px-2 py-1 text-[10px] font-bold text-blue-700 hover:bg-blue-100"
                          >
                            <Eye size={11} />
                            View
                          </Link>
                        </td>

                      </tr>
                    );
                  })
                )}

              </tbody>

              {/* =================================================
                  EXCEL TOTAL ROW
              ================================================== */}

              <tfoot>
                <tr className="bg-[#FFF2CC] font-bold">

                  <td
                    colSpan={8}
                    className="border border-slate-400 px-2 py-2 text-right"
                  >
                    REGISTER TOTAL
                  </td>

                  <td className="border border-slate-400 px-2 py-2 text-right text-blue-700">
                    {formatCurrency(stats.registerTotal)}
                  </td>

                  <td
                    colSpan={3}
                    className="border border-slate-400 px-2 py-2"
                  />

                </tr>
              </tfoot>

            </table>

          </div>
        </div>

        {/* =====================================================
            ACCOUNTING CONTROL
        ====================================================== */}

        <div className="overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm">

          <div className="border-b border-slate-300 bg-slate-100 px-3 py-2">
            <h2 className="text-xs font-bold text-slate-800">
              Expense Accounting Control
            </h2>

            <p className="text-[10px] text-slate-500">
              Calculations generated directly from the filtered expense records.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-px bg-slate-300 sm:grid-cols-2 lg:grid-cols-4">

            <FormulaBox
              title="REGISTER TOTAL"
              formula="SUM(All Displayed Expenses)"
              value={formatCurrency(stats.registerTotal)}
              valueClass="text-blue-700"
            />

            <FormulaBox
              title="POSTED EXPENSES"
              formula="SUM(Posted Amount)"
              value={formatCurrency(stats.postedAmount)}
              valueClass="text-emerald-700"
            />

            <FormulaBox
              title="DRAFT EXPENSES"
              formula="SUM(Draft Amount)"
              value={formatCurrency(stats.draftAmount)}
              valueClass="text-amber-600"
            />

            <FormulaBox
              title="CANCELLED EXPENSES"
              formula="SUM(Cancelled Amount)"
              value={formatCurrency(stats.cancelledAmount)}
              valueClass="text-red-600"
            />

          </div>
        </div>

        {/* =====================================================
            ACCOUNTING INFORMATION
        ====================================================== */}

        <div className="flex flex-wrap items-start justify-between gap-3 rounded border border-indigo-100 bg-indigo-50/60 p-4">

          <div className="flex gap-3">
            <ReceiptText
              size={18}
              className="mt-0.5 shrink-0 text-indigo-600"
            />

            <div>
              <p className="text-sm font-semibold text-indigo-950">
                Expense accounting control
              </p>

              <p className="mt-1 max-w-3xl text-xs leading-5 text-indigo-900/70">
                Draft expenses do not affect the accounting ledger.
                Once posted, the system records a double-entry journal
                that debits the selected expense account and credits
                the cash, bank or supplier payable account.
                Cancelled expenses remain visible for audit purposes.
              </p>
            </div>
          </div>

          <Link
            href="/expenses/add"
            className="inline-flex shrink-0 items-center gap-1 rounded bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus size={13} />
            Record Expense
          </Link>

        </div>

        {/* =====================================================
            FOOTER
        ====================================================== */}

        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[10px] text-slate-400">

          <span>
            Showing {filteredExpenses.length} of {expenses.length} expense records
          </span>

          <span>
            Expense calculations are generated from ERP expense records.
          </span>

        </div>

      </div>
    </AppShell>
  );
}

// ============================================================
// FORMULA CELL
// ============================================================

function FormulaCell({
  label,
  formula,
  value,
  valueClass = "text-slate-800",
}: {
  label: string;
  formula: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="border-r border-slate-300 px-3 py-2 last:border-r-0">
      <div className="text-[9px] font-bold text-slate-500">
        {label}
      </div>

      <div className="mt-0.5 text-[9px] text-slate-400">
        {formula}
      </div>

      <div className={`mt-1 text-sm font-black ${valueClass}`}>
        {value}
      </div>
    </div>
  );
}

// ============================================================
// FILTER FIELD
// ============================================================

function FilterField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-slate-100 p-1">
      <label className="mb-1 block px-1 text-[9px] font-bold text-slate-500">
        {label}
      </label>

      {children}
    </div>
  );
}

// ============================================================
// TABLE HEAD
// ============================================================

function TableHead({
  children,
  align = "left",
}: {
  children: React.ReactNode;
  align?: "left" | "right";
}) {
  return (
    <th
      className={`border border-slate-400 px-2 py-2 font-bold ${
        align === "right" ? "text-right" : "text-left"
      }`}
    >
      {children}
    </th>
  );
}

// ============================================================
// FORMULA BOX
// ============================================================

function FormulaBox({
  title,
  formula,
  value,
  valueClass = "text-emerald-700",
}: {
  title: string;
  formula: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="bg-slate-50 px-4 py-3">
      <div className="text-[9px] font-bold text-slate-500">
        {title}
      </div>

      <div className="mt-1 font-mono text-[10px] text-slate-400">
        {formula}
      </div>

      <div className={`mt-1 text-sm font-black ${valueClass}`}>
        {value}
      </div>
    </div>
  );
}
