
"use client";

import DataTable, {
  Column,
} from "@/components/table/DataTable";

import { useAuth } from "@/context/AuthContext";
import { Product } from "@/types/product";

interface ProductTableProps {
  products: Product[];
  onEdit: (product: Product) => void;
  onDelete: (id: number) => void;
  onRestock: (product: Product) => void | Promise<void>;
}

const formatNaira = (value: number | null | undefined) =>
  `₦${Number(value ?? 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function ProductTable({
  products,
  onEdit,
  onDelete,
  onRestock,
}: ProductTableProps) {
  const { user } = useAuth();

  const canManageProducts = [
    "admin",
    "manager",
    "warehouse",
  ].includes(user?.role || "");

  const columns: Column<Product>[] = [
    {
      key: "sku",
      title: "SKU",
      sortable: true,
    },
    {
      key: "name",
      title: "Product",
      sortable: true,
    },
    {
      key: "category_name",
      title: "Category",
      sortable: true,
      render: (product) => product.category_name || "-",
    },
    {
      key: "brand_name",
      title: "Brand",
      sortable: true,
      render: (product) => product.brand_name || "-",
    },
    {
      key: "unit_name",
      title: "Unit",
      sortable: true,
      render: (product) => product.unit_name || "-",
    },
    {
      key: "supplier",
      title: "Supplier",
      sortable: true,
    },
    {
      key: "cost_price",
      title: "Cost Price",
      sortable: true,
      render: (product) => formatNaira(product.cost_price),
    },
    {
      key: "wholesale_price",
      title: "Wholesale",
      sortable: true,
      render: (product) => formatNaira(product.wholesale_price),
    },
    {
      key: "retail_price",
      title: "Retail",
      sortable: true,
      render: (product) => formatNaira(product.retail_price),
    },
    {
      key: "colgate_staff_price",
      title: "Colgate Staff",
      sortable: true,
      render: (product) =>
        product.colgate_staff_price == null
          ? <span className="text-slate-400">Not set</span>
          : formatNaira(product.colgate_staff_price),
    },
    {
      key: "stock_quantity",
      title: "Stock",
      sortable: true,
      render: (product) => (
        <span
          className={`font-semibold ${
            product.stock_quantity <= product.reorder_level
              ? "text-red-600"
              : "text-green-600"
          }`}
        >
          {product.stock_quantity}
        </span>
      ),
    },
    {
      key: "status",
      title: "Status",
      sortable: true,
      render: (product) => (
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold text-white ${
            product.status === "ACTIVE"
              ? "bg-green-600"
              : "bg-gray-500"
          }`}
        >
          {product.status}
        </span>
      ),
    },
    {
      key: "stock_value",
      title: "Stock Value",
      sortable: true,
      render: (product) => formatNaira(product.stock_value),
    },
    {
      key: "potential_profit",
      title: "Potential Profit",
      sortable: true,
      render: (product) => formatNaira(product.potential_profit),
    },
  ];

  if (canManageProducts) {
    columns.push({
      key: "id",
      title: "Actions",
      render: (product) => (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onEdit(product)}
            className="rounded bg-blue-600 px-3 py-1 text-sm text-white hover:bg-blue-700"
          >
            Edit
          </button>

          <button
            type="button"
            onClick={() => onRestock(product)}
            className="rounded bg-green-600 px-3 py-1 text-sm text-white hover:bg-green-700"
          >
            Restock
          </button>

          <button
            type="button"
            onClick={() => onDelete(product.id)}
            className="rounded bg-red-600 px-3 py-1 text-sm text-white hover:bg-red-700"
          >
            Delete
          </button>
        </div>
      ),
    });
  }

  return <DataTable<Product> columns={columns} data={products} />;
}
