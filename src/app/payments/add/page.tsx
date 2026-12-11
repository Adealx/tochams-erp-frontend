
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  AlertCircle,
  ArrowLeft,
  CreditCard,
  Landmark,
  ReceiptText,
  CalendarDays,
  Building2,
  Search,
  X,
} from "lucide-react";

import AppShell from "@/components/layout/AppShell";
import { getInvoices } from "@/services/invoiceService";
import { createPayment } from "@/services/paymentService";

interface Invoice {
  id: number;
  invoice_number: string;
  customer_name: string;
  amount: string;
  balance_due: string;
  total_paid: string;
  invoice_status: string;
  status: string;
}

// ============================================================
// NIGERIAN BANKS
// ============================================================

const NIGERIAN_BANKS = [
  "Access Bank",
  "Citibank Nigeria",
  "Ecobank Nigeria",
  "Fidelity Bank",
  "FirstBank",
  "FCMB",
  "Globus Bank",
  "GTBank",
  "Jaiz Bank",
  "Keystone Bank",
  "Lotus Bank",
  "Parallex Bank",
  "Polaris Bank",
  "PremiumTrust Bank",
  "Providus Bank",
  "Signature Bank",
  "Stanbic IBTC Bank",
  "Standard Chartered Bank",
  "Sterling Bank",
  "SunTrust Bank",
  "TajBank",
  "UBA",
  "Union Bank",
  "Unity Bank",
  "Wema Bank",
  "Zenith Bank",

  // Merchant banks
  "FSDH Merchant Bank",
  "Rand Merchant Bank",
  "Nova Merchant Bank",

  // Digital and microfinance banks
  "Carbon",
  "FairMoney",
  "Kuda Bank",
  "Moniepoint Microfinance Bank",
  "Opay",
  "PalmPay",
  "Sparkle",
  "VFD Microfinance Bank",
];

// ============================================================
// LOCAL DATE
// ============================================================

function getLocalDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// ============================================================
// MONEY FORMATTER
// ============================================================

function formatMoney(value: string | number) {
  return Number(value || 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// ============================================================
// NORMALIZE SEARCH TEXT
// ============================================================

function normalizeSearch(value: string) {
  return value.toLowerCase().trim();
}

function normalizeAmount(value: string) {
  return value.replace(/[^0-9]/g, "");
}

// ============================================================
// ADD PAYMENT PAGE
// ============================================================

export default function AddPaymentPage() {
  const router = useRouter();

  // ============================================================
  // STATES
  // ============================================================

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingInvoices, setLoadingInvoices] = useState(true);

  const [invoiceSearch, setInvoiceSearch] = useState("");
  const [invoiceDropdownOpen, setInvoiceDropdownOpen] = useState(false);

  const [formData, setFormData] = useState({
    invoice: "",
    amount_paid: "",
    payment_method: "Bank Transfer",
    payment_date: getLocalDate(),
    receiving_bank: "",
  });

  // ============================================================
  // LOAD OUTSTANDING INVOICES
  // ============================================================

  useEffect(() => {
    loadInvoices();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadInvoices = async () => {
    try {
      setLoadingInvoices(true);

      const data = await getInvoices();

      const unpaidInvoices = data.filter(
        (invoice: Invoice) => Number(invoice.balance_due) > 0
      );

      setInvoices(unpaidInvoices);
    } catch (error) {
      console.error("Failed to load invoices:", error);
      toast.error("Unable to load outstanding invoices.");
    } finally {
      setLoadingInvoices(false);
    }
  };

  // ============================================================
  // SELECTED INVOICE
  // ============================================================

  const selectedInvoice = useMemo(
    () =>
      invoices.find(
        (invoice) => invoice.id === Number(formData.invoice)
      ),
    [invoices, formData.invoice]
  );

  // ============================================================
  // INTELLIGENT INVOICE SEARCH
  // ============================================================

  const filteredInvoices = useMemo(() => {
    const query = normalizeSearch(invoiceSearch);

    if (!query) {
      return invoices;
    }

    const normalizedQuery = normalizeAmount(query);

    return invoices.filter((invoice) => {
      const searchableText = [
        invoice.invoice_number,
        invoice.customer_name,
        invoice.amount,
        invoice.balance_due,
        invoice.total_paid,
        invoice.invoice_status,
        invoice.status,
      ]
        .join(" ")
        .toLowerCase();

      const textMatch = searchableText.includes(query);

      const numericValues = [
        invoice.amount,
        invoice.balance_due,
        invoice.total_paid,
      ].map((value) => normalizeAmount(String(value ?? "")));

      const amountMatch =
        normalizedQuery.length > 0 &&
        numericValues.some((value) =>
          value.includes(normalizedQuery)
        );

      return textMatch || amountMatch;
    });
  }, [invoices, invoiceSearch]);

  // ============================================================
  // SELECT INVOICE FROM SEARCH RESULTS
  // ============================================================

  const handleInvoiceSelect = (invoice: Invoice) => {
    setFormData((previous) => ({
      ...previous,
      invoice: String(invoice.id),
      amount_paid: "",
    }));

    setInvoiceSearch(
      `${invoice.invoice_number} — ${invoice.customer_name} — ₦${Number(
        invoice.balance_due
      ).toLocaleString("en-NG")} due`
    );

    setInvoiceDropdownOpen(false);
  };

  // ============================================================
  // CLEAR SELECTED INVOICE
  // ============================================================

  const clearInvoiceSelection = () => {
    setFormData((previous) => ({
      ...previous,
      invoice: "",
      amount_paid: "",
    }));

    setInvoiceSearch("");
    setInvoiceDropdownOpen(true);
  };

  // ============================================================
  // PAYMENT CALCULATIONS
  // ============================================================

  const enteredAmount = Number(formData.amount_paid || 0);

  const outstandingBalance = selectedInvoice
    ? Number(selectedInvoice.balance_due)
    : 0;

  const exceedsBalance =
    selectedInvoice !== undefined &&
    enteredAmount > outstandingBalance;

  const remainingBalance = selectedInvoice
    ? Math.max(outstandingBalance - enteredAmount, 0)
    : 0;

  // ============================================================
  // FORM CHANGE
  // ============================================================

  const handleChange = (
    event: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
      ...(name === "payment_method" && value !== "Bank Transfer"
        ? { receiving_bank: "" }
        : {}),
    }));
  };

  // ============================================================
  // SUBMIT PAYMENT
  // ============================================================

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!selectedInvoice) {
      toast.error("Please select an invoice.");
      return;
    }

    if (enteredAmount <= 0) {
      toast.error("Payment amount must be greater than zero.");
      return;
    }

    if (exceedsBalance) {
      toast.error(
        "Payment cannot exceed the outstanding invoice balance."
      );
      return;
    }

    if (!formData.payment_date) {
      toast.error("Please select the payment date.");
      return;
    }

    if (
      formData.payment_method === "Bank Transfer" &&
      !formData.receiving_bank.trim()
    ) {
      toast.error("Please select or enter the receiving bank.");
      return;
    }

    try {
      setLoading(true);

      const response = await createPayment({
        invoice: selectedInvoice.id,
        amount_paid: enteredAmount,
        payment_method: formData.payment_method,
        payment_date: formData.payment_date,
        receiving_bank:
          formData.payment_method === "Bank Transfer"
            ? formData.receiving_bank.trim()
            : "",
      });

      toast.success(
        `Payment ${
          response?.payment?.payment_number || ""
        } recorded successfully.`
      );

      router.push("/payments");
    } catch (error: any) {
      console.error("Failed to record payment:", error);

      const message =
        error.response?.data?.detail ||
        error.response?.data?.message ||
        error.response?.data?.receiving_bank?.[0] ||
        error.response?.data?.payment_date?.[0] ||
        error.response?.data?.amount_paid?.[0] ||
        "Unable to record payment.";

      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  // ============================================================
  // PAGE
  // ============================================================

  return (
    <AppShell
      title="Record Payment"
      subtitle="Record a customer payment against an outstanding invoice."
      breadcrumbs={[
        {
          label: "Dashboard",
          href: "/dashboard",
        },
        {
          label: "Payments",
          href: "/payments",
        },
        {
          label: "Record Payment",
        },
      ]}
      actions={[
        {
          label: "Back to Payments",
          href: "/payments",
        },
      ]}
    >
      <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1.5fr_.85fr]">

        {/* =====================================================
            PAYMENT FORM
        ====================================================== */}

        <div className="rounded-[20px] border border-slate-200/90 bg-white p-5 shadow-[0_6px_20px_rgba(15,23,42,.035)] sm:p-7">

          <div className="mb-7 flex items-center gap-3 border-b border-slate-100 pb-5">

            <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
              <CreditCard size={19} />
            </span>

            <div>
              <h2 className="font-semibold text-slate-900">
                Payment details
              </h2>

              <p className="mt-0.5 text-sm text-slate-500">
                Select an invoice and record the amount received.
              </p>
            </div>

          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-6"
          >

            {/* =================================================
                INTELLIGENT INVOICE SEARCH
            ================================================== */}

            <div className="relative">

              <label
                htmlFor="invoice-search"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Select Invoice
              </label>

              <div className="relative">

                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="invoice-search"
                  type="text"
                  value={invoiceSearch}
                  onChange={(event) => {
                    setInvoiceSearch(event.target.value);

                    setFormData((previous) => ({
                      ...previous,
                      invoice: "",
                      amount_paid: "",
                    }));

                    setInvoiceDropdownOpen(true);
                  }}
                  onFocus={() => setInvoiceDropdownOpen(true)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      setInvoiceDropdownOpen(false);
                    }
                  }}
                  placeholder={
                    loadingInvoices
                      ? "Loading invoices..."
                      : "Search by invoice number, customer or amount..."
                  }
                  autoComplete="off"
                  disabled={loadingInvoices || loading}
                  role="combobox"
                  aria-expanded={invoiceDropdownOpen}
                  aria-controls="invoice-search-results"
                  aria-autocomplete="list"
                  className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-11 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 disabled:bg-slate-50"
                />

                {invoiceSearch && (
                  <button
                    type="button"
                    onClick={clearInvoiceSelection}
                    disabled={loading}
                    aria-label="Clear invoice search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X size={17} />
                  </button>
                )}

              </div>

              <p className="mt-2 text-xs text-slate-500">
                Search using an invoice number, customer name,
                invoice amount or outstanding balance.
              </p>

              {/* SEARCH RESULTS */}

              {invoiceDropdownOpen && !loadingInvoices && (
                <div
                  id="invoice-search-results"
                  role="listbox"
                  className="absolute z-50 mt-2 max-h-80 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl"
                >

                  <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">

                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Matching invoices
                    </span>

                    <span className="rounded-full bg-indigo-100 px-2 py-1 text-xs font-semibold text-indigo-700">
                      {filteredInvoices.length} found
                    </span>

                  </div>

                  {filteredInvoices.length > 0 ? (

                    filteredInvoices.map((invoice) => (
                      <button
                        key={invoice.id}
                        type="button"
                        role="option"
                        aria-selected={
                          selectedInvoice?.id === invoice.id
                        }
                        onMouseDown={(event) =>
                          event.preventDefault()
                        }
                        onClick={() =>
                          handleInvoiceSelect(invoice)
                        }
                        className={`w-full border-b border-slate-100 px-4 py-3 text-left transition last:border-b-0 hover:bg-indigo-50 ${
                          selectedInvoice?.id === invoice.id
                            ? "bg-indigo-50"
                            : "bg-white"
                        }`}
                      >

                        <div className="flex items-start justify-between gap-3">

                          <div className="min-w-0">

                            <p className="truncate text-sm font-semibold text-slate-800">
                              {invoice.invoice_number}
                            </p>

                            <p className="mt-1 truncate text-xs text-slate-500">
                              {invoice.customer_name}
                            </p>

                            <p className="mt-2 text-xs text-slate-400">
                              Invoice amount: ₦
                              {formatMoney(invoice.amount)}
                            </p>

                          </div>

                          <div className="shrink-0 text-right">

                            <p className="text-sm font-bold text-emerald-700">
                              ₦
                              {formatMoney(invoice.balance_due)}
                            </p>

                            <p className="mt-1 text-[11px] font-medium text-slate-400">
                              Outstanding
                            </p>

                          </div>

                        </div>

                      </button>
                    ))

                  ) : (

                    <div className="px-4 py-8 text-center">

                      <Search
                        size={25}
                        className="mx-auto mb-2 text-slate-300"
                      />

                      <p className="text-sm font-semibold text-slate-700">
                        No matching invoices
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        Try another customer name, invoice number or amount.
                      </p>

                    </div>

                  )}

                </div>
              )}

              {/* NO OUTSTANDING INVOICES */}

              {!loadingInvoices && invoices.length === 0 && (
                <p className="mt-3 flex items-center gap-2 text-xs text-amber-600">
                  <AlertCircle size={14} />
                  There are no invoices with outstanding balances.
                </p>
              )}

              {/* SELECTED INVOICE STATUS */}

              {selectedInvoice && (
                <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2">

                  <span className="h-2 w-2 rounded-full bg-emerald-500" />

                  <span className="text-xs font-semibold text-emerald-800">
                    Invoice selected successfully
                  </span>

                </div>
              )}

            </div>

            {/* =================================================
                INVOICE DETAILS
            ================================================== */}

            {selectedInvoice && (
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-5">

                <h3 className="mb-4 text-sm font-bold text-indigo-950">
                  Invoice Details
                </h3>

                <div className="grid gap-4 text-sm md:grid-cols-2">

                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                      Invoice
                    </p>

                    <p className="mt-1 font-semibold text-slate-800">
                      {selectedInvoice.invoice_number}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                      Customer
                    </p>

                    <p className="mt-1 font-semibold text-slate-800">
                      {selectedInvoice.customer_name}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                      Invoice Amount
                    </p>

                    <p className="mt-1 font-semibold text-slate-800">
                      ₦{formatMoney(selectedInvoice.amount)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                      Outstanding
                    </p>

                    <p className="mt-1 font-bold text-indigo-700">
                      ₦{formatMoney(selectedInvoice.balance_due)}
                    </p>
                  </div>

                </div>
              </div>
            )}

            {/* =================================================
                PAYMENT DATE
            ================================================== */}

            <div>

              <label
                htmlFor="payment_date"
                className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700"
              >
                <CalendarDays
                  size={16}
                  className="text-indigo-500"
                />
                Payment Date
              </label>

              <input
                id="payment_date"
                type="date"
                name="payment_date"
                value={formData.payment_date}
                onChange={handleChange}
                disabled={loading}
                required
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 transition focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100 disabled:bg-slate-50"
              />

              <p className="mt-1.5 text-xs text-slate-500">
                Select the actual date the customer made the payment.
              </p>

            </div>

            {/* =================================================
                AMOUNT PAID
            ================================================== */}

            <div>

              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Amount Paid
              </label>

              <div className="relative">

                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                  ₦
                </span>

                <input
                  type="number"
                  name="amount_paid"
                  min="0.01"
                  step="0.01"
                  value={formData.amount_paid}
                  onChange={handleChange}
                  placeholder="Enter amount paid"
                  disabled={!selectedInvoice || loading}
                  required
                  className={`h-11 w-full rounded-xl border bg-white pl-8 pr-3 text-sm text-slate-700 outline-none transition focus:ring-4 ${
                    exceedsBalance
                      ? "border-red-300 focus:border-red-300 focus:ring-red-100"
                      : "border-slate-200 focus:border-indigo-300 focus:ring-indigo-100"
                  } disabled:bg-slate-50`}
                />

              </div>

              {selectedInvoice && (
                <div className="mt-2 flex justify-between text-xs">

                  <span className="text-slate-500">
                    Maximum payment:
                  </span>

                  <span className="font-semibold text-slate-700">
                    ₦
                    {outstandingBalance.toLocaleString("en-NG", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>

                </div>
              )}

              {exceedsBalance && (
                <p className="mt-2 text-xs font-medium text-red-600">
                  Amount exceeds the outstanding invoice balance.
                </p>
              )}

            </div>

            {/* =================================================
                PAYMENT METHOD
            ================================================== */}

            <div>

              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Payment Method
              </label>

              <select
                name="payment_method"
                value={formData.payment_method}
                onChange={handleChange}
                disabled={loading}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 transition focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100 disabled:bg-slate-50"
              >
                <option value="Cash">Cash</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="POS">POS</option>
                <option value="Cheque">Cheque</option>
              </select>

            </div>

            {/* =================================================
                RECEIVING BANK
            ================================================== */}

            {formData.payment_method === "Bank Transfer" && (
              <div>

                <label
                  htmlFor="receiving_bank"
                  className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700"
                >
                  <Building2
                    size={16}
                    className="text-indigo-500"
                  />
                  Receiving Bank
                </label>

                <input
                  id="receiving_bank"
                  type="text"
                  name="receiving_bank"
                  list="nigerian-banks"
                  value={formData.receiving_bank}
                  onChange={handleChange}
                  placeholder="Search or enter receiving bank..."
                  autoComplete="off"
                  disabled={loading}
                  required
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 transition placeholder:text-slate-400 focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100 disabled:bg-slate-50"
                />

                <datalist id="nigerian-banks">
                  {NIGERIAN_BANKS.map((bank) => (
                    <option key={bank} value={bank} />
                  ))}
                </datalist>

                <p className="mt-1.5 text-xs text-slate-500">
                  Start typing the bank name to see suggestions.
                  You can also enter another bank manually.
                </p>

              </div>
            )}

            {/* =================================================
                REMAINING BALANCE PREVIEW
            ================================================== */}

            {selectedInvoice &&
              enteredAmount > 0 &&
              !exceedsBalance && (
                <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">

                  <div className="flex justify-between text-sm">

                    <span className="text-emerald-800">
                      Remaining invoice balance
                    </span>

                    <strong className="text-emerald-900">
                      ₦
                      {remainingBalance.toLocaleString("en-NG", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </strong>

                  </div>

                </div>
              )}

            {/* =================================================
                SUBMIT
            ================================================== */}

            <button
              type="submit"
              disabled={
                loading ||
                loadingInvoices ||
                !selectedInvoice ||
                exceedsBalance ||
                (formData.payment_method === "Bank Transfer" &&
                  !formData.receiving_bank.trim())
              }
              className="w-full rounded-xl bg-emerald-600 px-6 py-3 font-semibold text-white transition hover:-translate-y-px hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-300"
            >
              {loading
                ? "Recording Payment..."
                : "Record Payment"}
            </button>

          </form>

        </div>

        {/* =====================================================
            INFORMATION PANEL
        ====================================================== */}

        <aside className="h-fit rounded-[20px] border border-slate-200/90 bg-white p-6 shadow-[0_6px_20px_rgba(15,23,42,.035)]">

          <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-600">
            <Landmark size={19} />
          </span>

          <h2 className="mt-5 font-semibold text-slate-900">
            Payment & Accounting
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Payments are posted against the selected invoice and
            automatically update its Accounts Receivable balance.
          </p>

          <div className="mt-5 border-t border-slate-100 pt-4">

            <div className="flex items-center gap-2 font-medium text-slate-700">
              <ReceiptText
                size={16}
                className="text-indigo-500"
              />
              Accounting entry
            </div>

            <p className="mt-2 text-sm leading-5 text-slate-500">
              A posted customer payment creates a Bank debit and
              Accounts Receivable credit.
            </p>

          </div>

          <div className="mt-5 border-t border-slate-100 pt-4">

            <div className="flex items-center gap-2 font-medium text-slate-700">
              <AlertCircle
                size={16}
                className="text-amber-500"
              />
              Important
            </div>

            <p className="mt-2 text-sm leading-5 text-slate-500">
              Cancelled payments are reversed through accounting
              and cannot be reposted.
            </p>

          </div>

          <button
            type="button"
            onClick={() => router.push("/payments")}
            className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            <ArrowLeft size={15} />
            Back to Payments
          </button>

        </aside>

      </div>
    </AppShell>
  );
}
