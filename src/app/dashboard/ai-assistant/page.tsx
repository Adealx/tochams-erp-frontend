
"use client";

import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  Bot,
  Boxes,
  CheckCircle2,
  Loader2,
  MessageCircle,
  Package,
  RefreshCw,
  Send,
  ShoppingCart,
  Sparkles,
  TrendingUp,
  Trash2,
} from "lucide-react";

import AppShell from "@/components/layout/AppShell";
import { useAuth } from "@/context/AuthContext";
import { hasPermission } from "@/lib/permissions";

import {
  askAIAssistant,
  queryAIAssistant,
  type AIQueryType,
  type AIQueryResponse,
  type DailySalesData,
  type InventoryData,
  type InventoryOverviewData,
  type PendingOrdersData,
} from "@/services/ai-assistant";

type AssistantData =
  | DailySalesData
  | InventoryData
  | InventoryOverviewData
  | PendingOrdersData;

type ChatMessage = {
  id: number;
  role: "user" | "assistant";
  content: string;
};

const queryOptions: {
  type: AIQueryType;
  title: string;
  description: string;
  icon: typeof Activity;
}[] = [
  {
    type: "daily_sales",
    title: "Daily Sales",
    description: "Review today's sales activity and order performance.",
    icon: TrendingUp,
  },
  {
    type: "inventory_overview",
    title: "Inventory Overview",
    description: "Review physical, reserved and available stock across products.",
    icon: Boxes,
  },
  {
    type: "low_stock",
    title: "Low Stock",
    description: "Find products that have reached their reorder level.",
    icon: AlertTriangle,
  },
  {
    type: "zero_stock",
    title: "Out of Stock",
    description: "Identify products with no physical stock.",
    icon: Package,
  },
  {
    type: "pending_orders",
    title: "Pending Orders",
    description: "Review orders that are awaiting completion.",
    icon: ShoppingCart,
  },
];

const currency = (value: string | number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const numberFormat = (value: number) =>
  new Intl.NumberFormat("en-NG").format(value);

const dateTime = (value: string) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value || "—";
  }

  return date.toLocaleString("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

function getAssistantResponse(queryType: AIQueryType): string {
  switch (queryType) {
    case "daily_sales":
      return "I've retrieved today's sales report from Tochams ERP. You can review the sales figures and order breakdown below.";

    case "inventory_overview":
      return "I've retrieved the inventory overview from Tochams ERP. You can now review total products, physical stock, reserved stock, available stock and stock alerts below.";

    case "low_stock":
      return "I've checked the inventory and retrieved products that need attention. Review the stock levels below.";

    case "zero_stock":
      return "I've retrieved products currently showing zero stock. Review the inventory report below.";

    case "pending_orders":
      return "I've retrieved the pending orders from Tochams ERP. You can review the order details below.";

    default:
      return "Your ERP information has been retrieved successfully.";
  }
}

function getErrorMessage(err: unknown) {
  const apiError = err as {
    response?: {
      data?: {
        detail?: string;
        error?: string;
      };
    };
    message?: string;
  };

  return (
    apiError.response?.data?.detail ||
    apiError.response?.data?.error ||
    apiError.message ||
    "Unable to retrieve ERP information. Please try again."
  );
}

export default function AIAssistantPage() {
  const { user, loading: authLoading } = useAuth();

  const [activeQuery, setActiveQuery] =
    useState<AIQueryType | null>(null);

  const [result, setResult] =
    useState<AIQueryResponse<AssistantData> | null>(null);

  const [error, setError] = useState("");

  const [message, setMessage] = useState("");

  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);

  const [chatLoading, setChatLoading] = useState(false);

  const canAccess = hasPermission(
    user?.role,
    "ai-assistant"
  );

  const allowedQueries: AIQueryType[] = (() => {
    switch (user?.role) {
      case "admin":
      case "manager":
      case "sales_head":
        return [
          "daily_sales",
          "inventory_overview",
          "low_stock",
          "zero_stock",
          "pending_orders",
        ];

      case "sales":
        return ["daily_sales", "pending_orders"];

      case "inventory":
        return [
          "inventory_overview",
          "low_stock",
          "zero_stock",
        ];

      default:
        return [];
    }
  })();

  const availableOptions = queryOptions.filter((option) =>
    allowedQueries.includes(option.type)
  );

  const isBusy = activeQuery !== null || chatLoading;

  async function runQuery(queryType: AIQueryType) {
    if (!allowedQueries.includes(queryType) || isBusy) {
      return;
    }

    setActiveQuery(queryType);
    setError("");
    setResult(null);

    try {
      const response =
        await queryAIAssistant<AssistantData>({
          query_type: queryType,
          limit: 20,
        });

      if (!allowedQueries.includes(response.query_type)) {
        throw new Error(
          "Your account is not permitted to access this report."
        );
      }

      setResult(response);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setActiveQuery(null);
    }
  }

  async function askQuestion(question?: string) {
    const submittedMessage = (question ?? message).trim();

    if (!submittedMessage || isBusy) {
      return;
    }

    setError("");
    setMessage("");
    setChatLoading(true);

    const userMessage: ChatMessage = {
      id: Date.now(),
      role: "user",
      content: submittedMessage,
    };

    setChatHistory((previous) => [
      ...previous,
      userMessage,
    ]);

    try {
      const response =
        await askAIAssistant<AssistantData>(
          submittedMessage,
          20
        );

      if (!allowedQueries.includes(response.query_type)) {
        throw new Error(
          "Your account is not permitted to access this information."
        );
      }

      setResult(response);

      setChatHistory((previous) => [
        ...previous,
        {
          id: Date.now() + 1,
          role: "assistant",
          content: getAssistantResponse(response.query_type),
        },
      ]);
    } catch (err: unknown) {
      const errorMessage = getErrorMessage(err);

      setError(errorMessage);

      setChatHistory((previous) => [
        ...previous,
        {
          id: Date.now() + 1,
          role: "assistant",
          content: `I couldn't complete that request: ${errorMessage}`,
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  }

  function clearConversation() {
    if (isBusy) return;

    setChatHistory([]);
    setResult(null);
    setError("");
    setMessage("");
  }

  const dailyData =
    result?.query_type === "daily_sales"
      ? result.data as DailySalesData
      : null;

  const inventoryOverviewData =
    result?.query_type === "inventory_overview"
      ? result.data as InventoryOverviewData
      : null;

  const inventoryData =
    result?.query_type === "low_stock" ||
    result?.query_type === "zero_stock"
      ? result.data as InventoryData
      : null;

  const pendingData =
    result?.query_type === "pending_orders"
      ? result.data as PendingOrdersData
      : null;

  const suggestions = [
    {
      label: "How much did we sell today?",
      query: "How much did we sell today?",
      type: "daily_sales" as AIQueryType,
    },
    {
      label: "Give me an inventory overview",
      query: "Give me an inventory overview",
      type: "inventory_overview" as AIQueryType,
    },
    {
      label: "How much stock is available?",
      query: "How much stock is available?",
      type: "inventory_overview" as AIQueryType,
    },
    {
      label: "Which products are running low?",
      query: "Which products are running low?",
      type: "low_stock" as AIQueryType,
    },
    {
      label: "Show out of stock products",
      query: "Show me products that are out of stock",
      type: "zero_stock" as AIQueryType,
    },
    {
      label: "Show pending orders",
      query: "Show me pending orders",
      type: "pending_orders" as AIQueryType,
    },
  ].filter((item) => allowedQueries.includes(item.type));

  if (authLoading) {
    return (
      <AppShell
        title="AI Operations Assistant"
        subtitle="Your intelligent operational workspace"
      >
        <div className="flex min-h-[300px] items-center justify-center">
          <Loader2
            className="animate-spin text-blue-600"
            size={30}
          />
        </div>
      </AppShell>
    );
  }

  if (!user || !canAccess || availableOptions.length === 0) {
    return (
      <AppShell
        title="AI Operations Assistant"
        subtitle="Your intelligent operational workspace"
      >
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
          <div className="flex items-center gap-3">
            <AlertTriangle className="text-amber-600" />

            <div>
              <h2 className="font-semibold text-slate-900">
                Access restricted
              </h2>

              <p className="mt-1 text-sm text-slate-600">
                Your account does not currently have permission
                to use the AI Assistant.
              </p>
            </div>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="AI Operations Assistant"
      subtitle="Get operational insights from your Tochams ERP data."
      breadcrumbs={[
        { label: "AI & Intelligence" },
        { label: "AI Assistant" },
      ]}
    >
      <div className="space-y-6">

        {/* HERO */}
        <section className="overflow-hidden rounded-2xl bg-gradient-to-r from-slate-950 via-blue-950 to-indigo-950 p-6 text-white shadow-sm sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-blue-100">
                <Sparkles size={14} />
                TOCHAMS INTELLIGENCE
              </div>

              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Your operations, understood.
              </h2>

              <p className="mt-3 text-sm leading-6 text-blue-100/80">
                Ask questions about sales, inventory and orders.
                Get operational information directly from your ERP.
              </p>
            </div>

            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10">
              <Bot size={34} />
            </div>
          </div>
        </section>

        {/* CHAT ASSISTANT */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50 px-5 py-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
              <Bot size={23} />
            </div>

            <div>
              <h2 className="font-bold text-slate-900">
                Chat with Tochams AI
              </h2>

              <p className="text-xs text-slate-500">
                Your ERP operations assistant
              </p>
            </div>

            <div className="ml-auto flex items-center gap-2">
              <span className="hidden items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 sm:inline-flex">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Connected
              </span>

              {chatHistory.length > 0 && (
                <button
                  type="button"
                  onClick={clearConversation}
                  disabled={isBusy}
                  title="Clear conversation"
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-200 hover:text-slate-700 disabled:opacity-40"
                >
                  <Trash2 size={17} />
                </button>
              )}
            </div>
          </div>

          <div className="space-y-5 p-5">

            {/* CONVERSATION */}
            {chatHistory.length === 0 ? (
              <div className="py-7 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                  <MessageCircle size={28} />
                </div>

                <h3 className="mt-4 font-semibold text-slate-900">
                  What would you like to know?
                </h3>

                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                  Ask about your business operations using
                  everyday language. I'll retrieve the relevant
                  information from your ERP.
                </p>
              </div>
            ) : (
              <div className="max-h-[400px] space-y-4 overflow-y-auto pr-1">
                {chatHistory.map((chat) => (
                  <div
                    key={chat.id}
                    className={`flex ${
                      chat.role === "user"
                        ? "justify-end"
                        : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-6 sm:max-w-[80%] ${
                        chat.role === "user"
                          ? "rounded-br-sm bg-blue-600 text-white"
                          : "rounded-bl-sm bg-slate-100 text-slate-700"
                      }`}
                    >
                      {chat.role === "assistant" && (
                        <div className="mb-1 flex items-center gap-2 text-xs font-bold text-blue-700">
                          <Bot size={14} />
                          Tochams AI
                        </div>
                      )}

                      {chat.content}
                    </div>
                  </div>
                ))}

                {chatLoading && (
                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    <Loader2
                      size={17}
                      className="animate-spin text-blue-600"
                    />
                    Checking your ERP information...
                  </div>
                )}
              </div>
            )}

            {/* SUGGESTED QUESTIONS */}
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
                Suggested questions
              </p>

              <div className="flex flex-wrap gap-2">
                {suggestions.map((item, index) => (
                  <button
                    key={`${item.type}-${index}`}
                    type="button"
                    onClick={() => askQuestion(item.query)}
                    disabled={isBusy}
                    className="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* MESSAGE INPUT */}
            <form
              onSubmit={(event) => {
                event.preventDefault();
                askQuestion();
              }}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-2 transition focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100"
            >
              <input
                type="text"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Ask about sales, stock or pending orders..."
                disabled={isBusy}
                className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-slate-800 outline-none placeholder:text-slate-400 disabled:opacity-50"
              />

              <button
                type="submit"
                disabled={!message.trim() || isBusy}
                aria-label="Send message"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {chatLoading ? (
                  <Loader2
                    size={18}
                    className="animate-spin"
                  />
                ) : (
                  <Send size={17} />
                )}
              </button>
            </form>

            <p className="text-center text-xs text-slate-400">
              Answers are based on available ERP reports and
              your account permissions.
            </p>
          </div>
        </section>

        {/* OPERATIONAL REPORT CARDS */}
        <section>
          <div className="mb-4">
            <h2 className="text-lg font-bold text-slate-900">
              Operational intelligence
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Run a report directly without using the chat.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {availableOptions.map((option) => {
              const Icon = option.icon;
              const isLoading = activeQuery === option.type;

              return (
                <button
                  key={option.type}
                  type="button"
                  onClick={() => runQuery(option.type)}
                  disabled={isBusy}
                  className="group rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white">
                      <Icon size={21} />
                    </div>

                    {isLoading ? (
                      <Loader2
                        size={18}
                        className="animate-spin text-blue-600"
                      />
                    ) : (
                      <Activity
                        size={17}
                        className="text-slate-300"
                      />
                    )}
                  </div>

                  <h3 className="font-semibold text-slate-900">
                    {option.title}
                  </h3>

                  <p className="mt-2 text-xs leading-5 text-slate-500">
                    {option.description}
                  </p>

                  <div className="mt-4 text-xs font-semibold text-blue-600">
                    {isLoading ? "Analysing..." : "Run analysis →"}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* ERROR MESSAGE */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertTriangle
              size={19}
              className="mt-0.5 shrink-0"
            />

            <div className="min-w-0 flex-1">
              <p className="font-semibold">Request failed</p>
              <p className="mt-1">{error}</p>

              <button
                type="button"
                onClick={() => setError("")}
                className="mt-2 font-semibold underline"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* DIRECT REPORT LOADING */}
        {activeQuery && (
          <div className="flex items-center gap-3 rounded-xl border border-blue-100 bg-blue-50 p-5 text-sm text-blue-800">
            <Loader2
              size={20}
              className="animate-spin"
            />
            Retrieving information from Tochams ERP...
          </div>
        )}

        {/* RESULTS */}
        {result && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <CheckCircle2
                    size={19}
                    className="text-emerald-600"
                  />

                  <h2 className="text-lg font-bold text-slate-900">
                    Analysis results
                  </h2>
                </div>

                <p className="mt-1 text-xs text-slate-500">
                  Retrieved from your ERP system.
                </p>
              </div>

              <button
                type="button"
                onClick={() => runQuery(result.query_type)}
                disabled={isBusy}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw size={14} />
                Refresh
              </button>
            </div>

            {/* INVENTORY OVERVIEW */}
            {inventoryOverviewData && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-slate-900">
                    Inventory overview
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    Current stock position across active products.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  <MetricCard
                    label="Active Products"
                    value={numberFormat(inventoryOverviewData.total_products)}
                    icon={Package}
                  />

                  <MetricCard
                    label="Physical Stock"
                    value={numberFormat(inventoryOverviewData.total_physical_stock)}
                    icon={Boxes}
                  />

                  <MetricCard
                    label="Reserved Stock"
                    value={numberFormat(inventoryOverviewData.total_reserved_stock)}
                    icon={ShoppingCart}
                  />

                  <MetricCard
                    label="Available Stock"
                    value={numberFormat(inventoryOverviewData.total_available_stock)}
                    icon={CheckCircle2}
                  />

                  <MetricCard
                    label="Low Stock Products"
                    value={numberFormat(inventoryOverviewData.low_stock_count)}
                    icon={AlertTriangle}
                  />

                  <MetricCard
                    label="Zero Stock Products"
                    value={numberFormat(inventoryOverviewData.zero_stock_count)}
                    icon={Activity}
                  />
                </div>

                <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                  <p className="text-sm font-semibold text-blue-900">
                    Understanding your stock position
                  </p>

                  <p className="mt-1 text-sm leading-6 text-blue-800">
                    Physical stock represents the stock currently recorded
                    against products. Reserved stock represents quantities
                    allocated to active reservations. Available stock is the
                    physical stock remaining after active reservations.
                  </p>
                </div>
              </div>
            )}

            {/* DAILY SALES */}
            {dailyData && (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-3">
                  <MetricCard
                    label="Total Orders Today"
                    value={dailyData.total_orders}
                    icon={ShoppingCart}
                  />

                  <MetricCard
                    label="Delivered Orders"
                    value={dailyData.completed_delivered_orders}
                    icon={CheckCircle2}
                  />

                  <MetricCard
                    label="Delivered Order Value"
                    value={currency(
                      dailyData.completed_delivered_value
                    )}
                    icon={TrendingUp}
                  />
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  <div className="border-b border-slate-100 px-5 py-4">
                    <h3 className="font-semibold text-slate-900">
                      Orders by status
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      Business date: {dailyData.date}
                    </p>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 text-left text-xs text-slate-500">
                        <tr>
                          <th className="px-5 py-3">Status</th>
                          <th className="px-5 py-3">Orders</th>
                          <th className="px-5 py-3">Order value</th>
                        </tr>
                      </thead>

                      <tbody>
                        {dailyData.orders_by_status.map((item) => (
                          <tr
                            key={item.status}
                            className="border-t border-slate-100"
                          >
                            <td className="px-5 py-3 font-medium text-slate-800">
                              {item.status}
                            </td>

                            <td className="px-5 py-3 text-slate-600">
                              {item.count}
                            </td>

                            <td className="px-5 py-3 text-slate-600">
                              {currency(item.value)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <p className="border-t border-slate-100 px-5 py-3 text-xs leading-5 text-slate-500">
                    {dailyData.note}
                  </p>
                </div>
              </div>
            )}

            {/* LOW STOCK AND ZERO STOCK */}
            {inventoryData && (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <MetricCard
                    label="Products returned"
                    value={inventoryData.count}
                    icon={Boxes}
                  />

                  <MetricCard
                    label="Total matching products"
                    value={inventoryData.total_matching}
                    icon={Package}
                  />
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  <div className="border-b border-slate-100 px-5 py-4">
                    <h3 className="font-semibold text-slate-900">
                      {result.query_type === "low_stock"
                        ? "Low stock report"
                        : "Out of stock report"}
                    </h3>
                  </div>

                  {inventoryData.products.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-500">
                      No matching products found.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-slate-50 text-left text-xs text-slate-500">
                          <tr>
                            <th className="px-4 py-3">Product</th>
                            <th className="px-4 py-3">SKU</th>
                            <th className="px-4 py-3">Current stock</th>
                            <th className="px-4 py-3">Reorder level</th>
                            <th className="px-4 py-3">Shortfall</th>
                          </tr>
                        </thead>

                        <tbody>
                          {inventoryData.products.map((product) => (
                            <tr
                              key={product.sku}
                              className="border-t border-slate-100"
                            >
                              <td className="px-4 py-3 font-medium text-slate-800">
                                {product.name}
                              </td>

                              <td className="px-4 py-3 text-slate-500">
                                {product.sku}
                              </td>

                              <td className="px-4 py-3 text-slate-700">
                                {product.stock_quantity} {product.unit || ""}
                              </td>

                              <td className="px-4 py-3 text-slate-700">
                                {product.reorder_level}
                              </td>

                              <td className="px-4 py-3 font-semibold text-red-600">
                                {product.shortfall}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* PENDING ORDERS */}
            {pendingData && (
              <div className="space-y-4">
                <MetricCard
                  label="Pending orders returned"
                  value={pendingData.count}
                  icon={ShoppingCart}
                />

                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  <div className="border-b border-slate-100 px-5 py-4">
                    <h3 className="font-semibold text-slate-900">
                      Pending order report
                    </h3>
                  </div>

                  {pendingData.orders.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-500">
                      No pending orders found.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-slate-50 text-left text-xs text-slate-500">
                          <tr>
                            <th className="px-4 py-3">Order number</th>
                            <th className="px-4 py-3">Customer</th>
                            <th className="px-4 py-3">Sales rep</th>
                            <th className="px-4 py-3">Amount</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3">Created</th>
                          </tr>
                        </thead>

                        <tbody>
                          {pendingData.orders.map((order) => (
                            <tr
                              key={order.order_number}
                              className="border-t border-slate-100"
                            >
                              <td className="px-4 py-3 font-semibold text-blue-700">
                                {order.order_number}
                              </td>

                              <td className="px-4 py-3 text-slate-700">
                                {order.customer || "—"}
                              </td>

                              <td className="px-4 py-3 text-slate-700">
                                {order.sales_rep || "—"}
                              </td>

                              <td className="px-4 py-3 text-slate-700">
                                {currency(order.total_amount)}
                              </td>

                              <td className="px-4 py-3">
                                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                                  {order.status}
                                </span>
                              </td>

                              <td className="px-4 py-3 text-xs text-slate-500">
                                {dateTime(order.created_at)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        )}

        {/* EMPTY STATE */}
        {!result && !error && !activeQuery && chatHistory.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <Bot size={25} />
            </div>

            <h3 className="mt-4 font-semibold text-slate-900">
              Ready to analyse your operations
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              Start a conversation or select an intelligence tool
              above to retrieve information from your ERP.
            </p>
          </div>
        )}

      </div>
    </AppShell>
  );
}

function MetricCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  icon: typeof Activity;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-slate-500">
          {label}
        </p>

        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <Icon size={18} />
        </div>
      </div>

      <p className="mt-4 text-2xl font-bold tracking-tight text-slate-950">
        {value}
      </p>
    </div>
  );
}
