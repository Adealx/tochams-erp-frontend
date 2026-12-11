
import api from "@/services/api";

export type AIQueryType =
  | "daily_sales"
  | "low_stock"
  | "zero_stock"
  | "pending_orders"
  | "inventory_overview";

export interface AIQueryRequest {
  query_type: AIQueryType;
  message?: string;
  limit?: number;
}

export interface DailySalesData {
  date: string;
  total_orders: number;
  completed_delivered_orders: number;
  completed_delivered_value: string;
  orders_by_status: {
    status: string;
    count: number;
    value: string;
  }[];
  note: string;
}

export interface InventoryProduct {
  sku: string;
  name: string;
  category: string | null;
  brand: string | null;
  stock_quantity: number;
  reorder_level: number;
  unit: string | null;
  shortfall: number;
  stock_condition: string;
}

export interface InventoryData {
  count: number;
  total_matching: number;
  products: InventoryProduct[];
}

export interface InventoryOverviewData {
  total_products: number;
  total_physical_stock: number;
  total_reserved_stock: number;
  total_available_stock: number;
  low_stock_count: number;
  zero_stock_count: number;
}

export interface PendingOrder {
  order_number: string;
  customer: string | null;
  sales_rep: string | null;
  total_amount: string;
  status: string;
  warehouse_status: string | null;
  created_at: string;
}

export interface PendingOrdersData {
  count: number;
  total_matching: number;
  orders: PendingOrder[];
}

export interface AIQueryResponse<T> {
  success: boolean;
  query_type: AIQueryType;
  data: T;
}

export async function queryAIAssistant<T>(
  payload: AIQueryRequest
): Promise<AIQueryResponse<T>> {
  const response = await api.post<AIQueryResponse<T>>(
    "/ai-assistant/query/",
    payload
  );

  return response.data;
}

export async function askAIAssistant<T>(
  message: string,
  limit = 20
): Promise<AIQueryResponse<T>> {
  const response = await api.post<AIQueryResponse<T>>(
    "/ai-assistant/query/",
    {
      message: message.trim(),
      limit,
    }
  );

  return response.data;
}
