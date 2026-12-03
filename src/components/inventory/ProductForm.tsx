
"use client";

import { useEffect, useState } from "react";
import {
  Product,
  Category,
  Brand,
  Unit,
} from "@/types/product";

import {
  getCategories,
  getBrands,
  getUnits,
} from "@/services/productService";

interface ProductFormProps {
  initialData?: Partial<Product>;
  onSubmit: (data: Partial<Product>) => void | Promise<void>;
  loading?: boolean;
  submitText?: string;
}

export default function ProductForm({
  initialData = {},
  onSubmit,
  loading = false,
  submitText = "Save Product",
}: ProductFormProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);

  const [formData, setFormData] = useState<Partial<Product>>({
    sku: "",
    name: "",
    category: 0,
    brand: 0,
    unit: 0,
    supplier: "",
    barcode: "",
    description: "",
    cost_price: 0,
    wholesale_price: 0,
    retail_price: 0,
    colgate_staff_price: null,
    stock_quantity: 0,
    reorder_level: 0,
    status: "ACTIVE",
  });

  useEffect(() => {
    loadLookups();
  }, []);

  useEffect(() => {
    setFormData({
      sku: initialData.sku ?? "",
      name: initialData.name ?? "",
      category: Number(initialData.category ?? 0),
      brand: Number(initialData.brand ?? 0),
      unit: Number(initialData.unit ?? 0),
      supplier: initialData.supplier ?? "",
      barcode: initialData.barcode ?? "",
      description: initialData.description ?? "",
      cost_price: Number(initialData.cost_price ?? 0),
      wholesale_price: Number(initialData.wholesale_price ?? 0),
      retail_price: Number(initialData.retail_price ?? 0),
      colgate_staff_price:
        initialData.colgate_staff_price == null
          ? null
          : Number(initialData.colgate_staff_price),
      stock_quantity: Number(initialData.stock_quantity ?? 0),
      reorder_level: Number(initialData.reorder_level ?? 0),
      status:
        initialData.status === "INACTIVE"
          ? "INACTIVE"
          : "ACTIVE",
    });
  }, [initialData]);

  const loadLookups = async () => {
    try {
      const [categoriesData, brandsData, unitsData] =
        await Promise.all([
          getCategories(),
          getBrands(),
          getUnits(),
        ]);

      setCategories(categoriesData);
      setBrands(brandsData);
      setUnits(unitsData);
    } catch (error) {
      console.error("Lookup Error:", error);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const { name, value } = e.target;

    const numericFields = [
      "category",
      "brand",
      "unit",
      "cost_price",
      "wholesale_price",
      "retail_price",
      "colgate_staff_price",
      "stock_quantity",
      "reorder_level",
    ];

    setFormData((prev) => ({
      ...prev,
      [name]: numericFields.includes(name)
        ? value === ""
          ? name === "colgate_staff_price" ? null : ""
          : Number(value)
        : value,
    }));
  };

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    onSubmit({
      ...formData,
      colgate_staff_price:
        formData.colgate_staff_price == null
          ? null
          : Number(formData.colgate_staff_price),
    });
  };

  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white p-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

  return (
    <form onSubmit={submit} className="erp-form space-y-6">
      {/* PRODUCT INFORMATION */}
      <div className="erp-form-section">
        <h2 className="mb-6 border-b pb-3 text-xl font-semibold">
          📦 Product Information
        </h2>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium">SKU</label>
            <input
              type="text"
              name="sku"
              value={formData.sku ?? ""}
              onChange={handleChange}
              className={inputClass}
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">Product Name</label>
            <input
              type="text"
              name="name"
              value={formData.name ?? ""}
              onChange={handleChange}
              className={inputClass}
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">Barcode</label>
            <input
              type="text"
              name="barcode"
              value={formData.barcode ?? ""}
              onChange={handleChange}
              className={inputClass}
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-2 block text-sm font-medium">Description</label>
            <textarea
              rows={4}
              name="description"
              value={formData.description ?? ""}
              onChange={handleChange}
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* CLASSIFICATION */}
      <div className="erp-form-section">
        <h2 className="mb-6 border-b pb-3 text-xl font-semibold">
          🏷 Classification
        </h2>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium">Category</label>
            <select
              name="category"
              value={formData.category ?? 0}
              onChange={handleChange}
              className={inputClass}
              required
            >
              <option value={0}>Select Category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">Brand</label>
            <select
              name="brand"
              value={formData.brand ?? 0}
              onChange={handleChange}
              className={inputClass}
              required
            >
              <option value={0}>Select Brand</option>
              {brands.map((brand) => (
                <option key={brand.id} value={brand.id}>
                  {brand.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">Unit</label>
            <select
              name="unit"
              value={formData.unit ?? 0}
              onChange={handleChange}
              className={inputClass}
              required
            >
              <option value={0}>Select Unit</option>
              {units.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {unit.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">Supplier</label>
            <input
              type="text"
              name="supplier"
              value={formData.supplier ?? ""}
              onChange={handleChange}
              className={inputClass}
              placeholder="Supplier Name"
            />
          </div>
        </div>
      </div>

      {/* PRICING */}
      <div className="erp-form-section">
        <h2 className="mb-6 border-b pb-3 text-xl font-semibold">
          💰 Product Pricing
        </h2>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
          {[
            { name: "cost_price", label: "Cost Price" },
            { name: "wholesale_price", label: "Wholesale Price" },
            { name: "retail_price", label: "Retail Price" },
            { name: "colgate_staff_price", label: "Colgate Staff Price" },
          ].map((field) => (
            <div key={field.name}>
              <label className="mb-2 block text-sm font-medium">
                {field.label}
                {field.name === "colgate_staff_price" && (
                  <span className="ml-1 text-xs font-normal text-slate-400">
                    (Optional)
                  </span>
                )}
              </label>

              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-500">
                  ₦
                </span>
                <input
                  type="number"
                  name={field.name}
                  value={
                    formData[field.name as keyof Product] == null
                      ? ""
                      : String(formData[field.name as keyof Product])
                  }
                  onChange={handleChange}
                  className={`${inputClass} pl-8`}
                  min={0}
                  step="0.01"
                  required={field.name !== "colgate_staff_price"}
                />
              </div>
            </div>
          ))}
        </div>

        <p className="mt-3 text-xs text-slate-500">
          Colgate Staff Price is optional. Leave it blank if this product
          does not have a separate staff price.
        </p>
      </div>

      {/* INVENTORY */}
      <div className="erp-form-section">
        <h2 className="mb-6 border-b pb-3 text-xl font-semibold">
          📦 Inventory
        </h2>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div>
            <label className="mb-2 block text-sm font-medium">Opening Stock</label>
            <input
              type="number"
              name="stock_quantity"
              value={formData.stock_quantity ?? 0}
              onChange={handleChange}
              className={inputClass}
              min={0}
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">Reorder Level</label>
            <input
              type="number"
              name="reorder_level"
              value={formData.reorder_level ?? 0}
              onChange={handleChange}
              className={inputClass}
              min={0}
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">Status</label>
            <select
              name="status"
              value={formData.status ?? "ACTIVE"}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
        </div>
      </div>

      {/* ACTION */}
      <div className="flex justify-end gap-4 pt-2">
        <button
          type="submit"
          disabled={loading}
          className={`rounded-lg px-8 py-3 font-semibold text-white transition ${
            loading
              ? "cursor-not-allowed bg-gray-400"
              : "bg-indigo-600 shadow-sm hover:bg-indigo-700"
          }`}
        >
          {loading ? "Saving..." : submitText}
        </button>
      </div>
    </form>
  );
}
