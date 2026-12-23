"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Grid2X2, ImagePlus, Plus, ReceiptText, RefreshCw, Search, Table2, Trash2, X } from "lucide-react";
import { formatPrice } from "@/lib/pricing";

const emptyForm = {
  orderDate: new Date().toISOString().slice(0, 10),
  customerName: "",
  country: "",
  city: "",
  address: "",
  productName: "",
  size: "",
  quantity: "1",
  productPrice: "",
  shippingCharge: "0",
  expenses: "0",
  advancePaid: "0",
  source: "Instagram",
  fulfillmentStatus: "Pending",
};

type Tab = "orders" | "profits" | "expenses";
type OrderRecord = {
  _id: string;
  orderDate: string;
  source: "Website" | "Instagram" | "WhatsApp" | "Other";
  customerName: string;
  country: string;
  city: string;
  address: string;
  productName: string;
  size: string;
  quantity: number;
  productPrice: number;
  shippingCharge: number;
  expenses: number;
  advancePaid: number;
  fulfillmentStatus: "Pending" | "Fulfilled";
  orderStatus: string;
  orderRevenue: number;
  totalProfit: number;
  profitPerPiece: number;
  remainingAmount: number;
  isManual: boolean;
};

export function OrdersWorkspace({ initialTab }: { initialTab: Tab }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>(initialTab);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [q, setQ] = useState("");
  const [source, setSource] = useState("all");
  const [fulfillmentStatus, setFulfillmentStatus] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0, limit: 25 });
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<OrderRecord | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [profits, setProfits] = useState<any>(null);
  const [profitMonth, setProfitMonth] = useState(() => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi", year: "numeric", month: "2-digit" }).format(new Date()).replace("/", "-").slice(0, 7));
  const [orderView, setOrderView] = useState<"table" | "cards">("table");
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [expenseSaving, setExpenseSaving] = useState(false);
  const [expenses, setExpenses] = useState<Array<{ _id: string; amount: number; expenseDate: string; screenshotUrl: string; description: string }>>([]);
  const [expenseForm, setExpenseForm] = useState({ amount: "", expenseDate: new Date().toISOString().slice(0, 10), description: "" });
  const [expenseFile, setExpenseFile] = useState<File | null>(null);

  function switchTab(next: Tab) {
    setTab(next);
    router.replace(`/admin/orders?tab=${next}`);
  }

  async function loadOrders() {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ page: String(page), limit: "25", sort });
    if (q.trim()) params.set("q", q.trim());
    if (source !== "all") params.set("source", source);
    if (fulfillmentStatus !== "all") params.set("fulfillmentStatus", fulfillmentStatus);
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);

    try {
      const response = await fetch(`/api/orders?${params.toString()}`);
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Could not load orders");
      setOrders(body.orders);
      setPagination(body.pagination);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load orders");
    } finally {
      setLoading(false);
    }
  }

  async function loadProfits(selectedMonth = profitMonth) {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/profits?month=${encodeURIComponent(selectedMonth)}`);
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Could not load profits");
      setProfits(body);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load profits");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (tab === "orders") {
      loadOrders();
    } else if (tab === "profits") {
      loadProfits(profitMonth);
    } else {
      loadExpenses();
    }
  }, [tab, page, sort, source, fulfillmentStatus, dateFrom, dateTo]);

  async function loadExpenses() {
    try {
      const response = await fetch("/api/admin/expenses?limit=100");
      const body = await response.json();
      if (response.ok) setExpenses(body.expenses ?? []);
    } catch {
      // Keep the order workspace usable if expense history cannot be loaded.
    }
  }

  async function submitExpense(event: React.FormEvent) {
    event.preventDefault();
    if (!expenseFile) {
      setError("Expense screenshot is required.");
      return;
    }

    setExpenseSaving(true);
    setError("");
    setSuccess("");
    try {
      const formData = new FormData();
      formData.append("file", expenseFile);
      formData.append("kind", "expense");
      const uploadResponse = await fetch("/api/upload", { method: "POST", body: formData });
      const uploadBody = await uploadResponse.json();
      if (!uploadResponse.ok) throw new Error(uploadBody.error || "Could not upload screenshot");

      const response = await fetch("/api/admin/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: Number(expenseForm.amount),
          expenseDate: expenseForm.expenseDate,
          description: expenseForm.description,
          screenshotUrl: uploadBody.url,
        }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Could not save expense");

      setExpenseOpen(false);
      setExpenseFile(null);
      setExpenseForm({ amount: "", expenseDate: new Date().toISOString().slice(0, 10), description: "" });
      setSuccess("Expense added and included in profit calculations.");
      await Promise.all([loadExpenses(), loadProfits(profitMonth)]);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save expense");
    } finally {
      setExpenseSaving(false);
    }
  }

  async function deleteExpense(expense: { _id: string; amount: number }) {
    if (!window.confirm(`Delete expense of ${formatPrice(expense.amount)}?`)) return;
    setError("");
    const response = await fetch(`/api/admin/expenses/${expense._id}`, { method: "DELETE" });
    const body = await response.json();
    if (!response.ok) {
      setError(body.error || "Could not delete expense");
      return;
    }
    setSuccess("Expense deleted.");
    await Promise.all([loadExpenses(), loadProfits(profitMonth)]);
  }

  function openAdd() {
    setEditing(null);
    setForm({ ...emptyForm, orderDate: new Date().toISOString().slice(0, 10) });
    setFormOpen(true);
  }

  function openEdit(order: OrderRecord) {
    setEditing(order);
    setForm({
      orderDate: order.orderDate.slice(0, 10),
      customerName: order.customerName,
      country: order.country,
      city: order.city,
      address: order.address,
      productName: order.productName,
      size: order.size,
      quantity: String(order.quantity),
      productPrice: String(order.productPrice),
      shippingCharge: String(order.shippingCharge),
      expenses: String(order.expenses),
      advancePaid: String(order.advancePaid),
      source: order.source,
      fulfillmentStatus: order.fulfillmentStatus,
    });
    setFormOpen(true);
  }


  async function submitOrder(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const payload = editing
        ? {
            orderDate: form.orderDate,
            customerName: form.customerName,
            country: form.country,
            city: form.city,
            address: form.address,
            productName: form.productName,
            size: form.size,
            quantity: Number(form.quantity),
            productPrice: Number(form.productPrice),
            shippingCharge: Number(form.shippingCharge),
            expenses: Number(form.expenses),
            advancePaid: Number(form.advancePaid),
            source: form.source,
            fulfillmentStatus: form.fulfillmentStatus,
          }
        : {
            ...form,
            quantity: Number(form.quantity),
            productPrice: Number(form.productPrice),
            shippingCharge: Number(form.shippingCharge),
            expenses: Number(form.expenses),
            advancePaid: Number(form.advancePaid),
          };

      const response = await fetch(editing ? `/api/orders/${editing._id}` : "/api/orders", {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Could not save order");
      setSuccess(editing ? "Order updated." : "Order added.");
      setFormOpen(false);
      setEditing(null);
      await loadOrders();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save order");
    } finally {
      setSaving(false);
    }
  }

  async function updateFulfillment(order: OrderRecord, fulfillmentStatus: "Pending" | "Fulfilled") {
    setError("");
    const response = await fetch(`/api/orders/${order._id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fulfillmentStatus }),
    });
    const body = await response.json();
    if (!response.ok) {
      setError(body.error || "Could not update fulfillment status");
      return;
    }
    setSuccess("Fulfillment status updated.");
    await loadOrders();
  }

  async function deleteOrder(order: OrderRecord) {
    if (!window.confirm(`Permanently delete the order for ${order.customerName}? This cannot be undone.`)) return;
    setError("");
    const response = await fetch(`/api/orders/${order._id}`, { method: "DELETE" });
    const body = await response.json();
    if (!response.ok) {
      setError(body.error || "Could not delete order");
      return;
    }
    setSuccess("Order deleted.");
    await loadOrders();
  }

  const hasFilters = useMemo(() => q || source !== "all" || fulfillmentStatus !== "all" || dateFrom || dateTo, [q, source, fulfillmentStatus, dateFrom, dateTo]);

  function resetFilters() {
    setQ(""); setSource("all"); setFulfillmentStatus("all"); setDateFrom(""); setDateTo(""); setPage(1);
  }

  return (
    <div>
      <p className="font-sans text-[0.65rem] tracking-[0.28em] text-burnt-orange uppercase">Studio</p>
      <h1 className="mt-2 mb-6 font-serif text-4xl">Orders &amp; Profits</h1>

      <div className="mb-6 flex border-b border-line" role="tablist" aria-label="Admin reports">
        {(["orders", "profits", "expenses"] as Tab[]).map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={tab === item}
            onClick={() => switchTab(item)}
            className={`px-5 py-3 font-sans text-xs tracking-[0.16em] uppercase ${tab === item ? "border-b-2 border-burnt-orange text-ink" : "text-muted"}`}
          >
            {item === "expenses" ? "Add Expense" : item}
          </button>
        ))}
      </div>

      {success ? <p role="status" className="mb-4 border border-green-700/20 bg-green-50 px-4 py-3 text-sm text-green-800">{success}</p> : null}
      {error ? <p role="alert" className="mb-4 border border-red-700/20 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p> : null}

      {tab === "orders" ? (
        <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <button type="button" onClick={openAdd} className="inline-flex items-center gap-2 bg-ink px-4 py-3 font-sans text-xs tracking-[0.12em] text-ivory uppercase">
              <Plus size={16} /> Add order
            </button>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={loadOrders} className="inline-flex items-center gap-2 border border-line px-3 py-2.5 text-sm text-muted">
                <RefreshCw size={15} /> Refresh
              </button>
              <div className="flex border border-line bg-ivory p-1" role="group" aria-label="Orders view">
                <button
                  type="button"
                  aria-pressed={orderView === "table"}
                  onClick={() => setOrderView("table")}
                  className={`inline-flex items-center gap-2 px-3 py-2 font-sans text-xs transition-colors ${orderView === "table" ? "bg-ink text-ivory" : "text-muted hover:text-ink"}`}
                >
                  <Table2 size={15} /> Table
                </button>
                <button
                  type="button"
                  aria-pressed={orderView === "cards"}
                  onClick={() => setOrderView("cards")}
                  className={`inline-flex items-center gap-2 px-3 py-2 font-sans text-xs transition-colors ${orderView === "cards" ? "bg-ink text-ivory" : "text-muted hover:text-ink"}`}
                >
                  <Grid2X2 size={15} /> Cards
                </button>
              </div>
            </div>
          </div>

          <section className="mb-5 grid gap-3 border border-line bg-cream/50 p-4 md:grid-cols-[minmax(220px,1fr)_150px_150px_150px_150px_auto]" aria-label="Order filters">
            <label className="relative">
              <span className="sr-only">Search orders</span>
              <Search size={16} className="absolute top-3 left-3 text-muted" />
              <input value={q} onChange={(event) => setQ(event.target.value)} onKeyDown={(event) => event.key === "Enter" && (setPage(1), loadOrders())} placeholder="ID, customer, product, address" className="w-full border border-line bg-ivory py-2.5 pr-3 pl-9 text-sm" />
            </label>
            <select value={source} onChange={(event) => { setSource(event.target.value); setPage(1); }} className="border border-line bg-ivory px-3 py-2 text-sm">
              <option value="all">All sources</option><option>Website</option><option>Instagram</option><option>WhatsApp</option><option>Other</option>
            </select>
            <select value={fulfillmentStatus} onChange={(event) => { setFulfillmentStatus(event.target.value); setPage(1); }} className="border border-line bg-ivory px-3 py-2 text-sm">
              <option value="all">All statuses</option><option>Pending</option><option>Fulfilled</option>
            </select>
            <input type="date" aria-label="Date from" value={dateFrom} onChange={(event) => { setDateFrom(event.target.value); setPage(1); }} className="border border-line bg-ivory px-3 py-2 text-sm" />
            <input type="date" aria-label="Date to" value={dateTo} onChange={(event) => { setDateTo(event.target.value); setPage(1); }} className="border border-line bg-ivory px-3 py-2 text-sm" />
            {hasFilters ? <button type="button" onClick={resetFilters} className="inline-flex items-center gap-1 px-2 text-sm text-burnt-orange"><X size={14} /> Reset</button> : <span />}
          </section>

          {loading ? <p className="py-12 text-center text-muted">Loading orders...</p> : null}
          {!loading && orders.length === 0 ? <div className="border border-line py-12 text-center"><p className="font-serif text-xl">No orders found</p><p className="mt-2 text-sm text-muted">Add an order or reset your filters.</p></div> : null}

          {!loading && orders.length > 0 && orderView === "cards" ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {orders.map((order) => (
                <article key={order._id} className="flex min-w-0 flex-col border border-line bg-ivory transition-shadow hover:shadow-[0_8px_24px_rgba(45,38,30,0.08)]">
                  <div className="flex items-start justify-between gap-3 border-b border-line bg-cream/45 px-4 py-4">
                    <div className="min-w-0">
                      <p className="truncate font-serif text-xl text-ink">{order.customerName}</p>
                      <p className="mt-1 font-mono text-[0.68rem] text-muted">#{order._id.slice(-8).toUpperCase()}</p>
                    </div>
                    <span className={`shrink-0 border px-2 py-1 font-sans text-[0.62rem] tracking-[0.12em] uppercase ${order.source === "Website" ? "border-blue-200 bg-blue-50 text-blue-800" : order.source === "WhatsApp" ? "border-green-200 bg-green-50 text-green-800" : "border-pink-200 bg-pink-50 text-pink-800"}`}>
                      {order.source}
                    </span>
                  </div>

                  <div className="flex-1 p-4">
                    <div className="mb-4 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs text-muted">Product</p>
                        <p className="mt-1 break-words font-serif text-lg text-ink">{order.productName}</p>
                        <p className="mt-1 text-xs text-muted">{order.size || "No size"} · Qty {order.quantity}</p>
                      </div>
                      <time dateTime={order.orderDate} className="shrink-0 text-xs text-muted">
                        {new Date(order.orderDate).toLocaleDateString("en-GB")}
                      </time>
                    </div>

                    <div className="grid grid-cols-2 gap-px overflow-hidden border border-line bg-line">
                      <FinancialCell label="Revenue" value={formatPrice(order.orderRevenue)} />
                      <FinancialCell label="Total profit" value={formatPrice(order.totalProfit)} emphasized />
                      <FinancialCell label="Profit / piece" value={formatPrice(order.profitPerPiece)} />
                      <FinancialCell label="Shipping" value={formatPrice(order.shippingCharge)} />
                      <FinancialCell label="Expenses" value={formatPrice(order.expenses)} />
                      <FinancialCell label="Advance" value={formatPrice(order.advancePaid)} />
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3">
                      <p className="text-xs text-muted">Remaining</p>
                      <p className={`font-serif text-lg ${order.remainingAmount < 0 ? "text-amber-700" : "text-ink"}`}>
                        {order.remainingAmount < 0 ? `${formatPrice(Math.abs(order.remainingAmount))} credit` : formatPrice(order.remainingAmount)}
                      </p>
                    </div>

                    <p className="mt-3 min-h-8 text-xs leading-5 text-muted">
                      {[order.country, order.city, order.address].filter(Boolean).join(" · ") || "Address not recorded"}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 border-t border-line px-4 py-3">
                    <select
                      aria-label={`Fulfillment for ${order.customerName}`}
                      value={order.fulfillmentStatus}
                      onChange={(event) => updateFulfillment(order, event.target.value as "Pending" | "Fulfilled")}
                      className={`min-w-0 flex-1 border px-3 py-2.5 text-sm ${order.fulfillmentStatus === "Fulfilled" ? "border-green-200 bg-green-50 text-green-800" : "border-amber-200 bg-amber-50 text-amber-800"}`}
                    >
                      <option>Pending</option>
                      <option>Fulfilled</option>
                    </select>
                    <button type="button" onClick={() => openEdit(order)} className="border border-line px-3 py-2.5 text-xs font-medium text-ink hover:bg-cream">Edit</button>
                    <button type="button" onClick={() => deleteOrder(order)} aria-label={`Delete order for ${order.customerName}`} className="border border-line p-2.5 text-red-700 hover:border-red-300 hover:bg-red-50">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : null}

          {!loading && orders.length > 0 && orderView === "table" ? (
            <div className="overflow-x-auto border border-line">
              <table className="w-full min-w-[1500px] border-collapse text-left text-sm">
                <thead className="bg-cream/70 text-xs uppercase text-muted"><tr>
                  {["Date", "Order ID", "Source", "Customer", "Country", "City / Address", "Product", "Size", "Qty", "Price/Piece", "Shipping", "Expenses", "Profit/Piece", "Total Profit", "Advance", "Remaining", "Fulfillment", "Actions"].map((heading) => <th key={heading} className="border-b border-line px-3 py-3 font-sans font-normal">{heading}</th>)}
                </tr></thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order._id} className="border-b border-line align-top last:border-0">
                      <td className="px-3 py-3 whitespace-nowrap">{new Date(order.orderDate).toLocaleDateString("en-GB")}</td>
                      <td className="px-3 py-3 font-mono text-xs">{order._id.slice(-8)}</td>
                      <td className="px-3 py-3">{order.source}</td>
                      <td className="px-3 py-3">{order.customerName}</td>
                      <td className="px-3 py-3">{order.country || "-"}</td>
                      <td className="min-w-48 px-3 py-3">{[order.city, order.address].filter(Boolean).join(" — ") || "-"}</td>
                      <td className="min-w-40 px-3 py-3">{order.productName}</td>
                      <td className="px-3 py-3">{order.size || "-"}</td>
                      <td className="px-3 py-3">{order.quantity}</td>
                      <td className="px-3 py-3 whitespace-nowrap">{formatPrice(order.productPrice)}</td>
                      <td className="px-3 py-3 whitespace-nowrap">{formatPrice(order.shippingCharge)}</td>
                      <td className="px-3 py-3 whitespace-nowrap">{formatPrice(order.expenses)}</td>
                      <td className="px-3 py-3 whitespace-nowrap">{formatPrice(order.profitPerPiece)}</td>
                      <td className="px-3 py-3 whitespace-nowrap">{formatPrice(order.totalProfit)}</td>
                      <td className="px-3 py-3 whitespace-nowrap">{formatPrice(order.advancePaid)}</td>
                      <td className={`px-3 py-3 whitespace-nowrap ${order.remainingAmount < 0 ? "text-amber-700" : ""}`}>{order.remainingAmount < 0 ? `${formatPrice(Math.abs(order.remainingAmount))} credit` : formatPrice(order.remainingAmount)}</td>
                      <td className="px-3 py-3"><select aria-label={`Fulfillment for ${order.customerName}`} value={order.fulfillmentStatus} onChange={(event) => updateFulfillment(order, event.target.value as "Pending" | "Fulfilled")} className="border border-line bg-ivory px-2 py-2"><option>Pending</option><option>Fulfilled</option></select></td>
                      <td className="px-3 py-3"><div className="flex gap-2"><button type="button" onClick={() => openEdit(order)} className="border border-line px-2 py-2 text-xs">Edit</button><button type="button" onClick={() => deleteOrder(order)} aria-label={`Delete order for ${order.customerName}`} className="border border-line px-2 py-2 text-red-700"><Trash2 size={14} /></button></div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          {pagination.pages > 1 ? <div className="mt-4 flex items-center justify-between"><p className="text-xs text-muted">{pagination.total} orders</p><div className="flex gap-2"><button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)} className="border border-line px-3 py-2 disabled:opacity-40">Previous</button><span className="px-3 py-2 text-sm">{page} / {pagination.pages}</span><button type="button" disabled={page >= pagination.pages} onClick={() => setPage((value) => value + 1)} className="border border-line px-3 py-2 disabled:opacity-40">Next</button></div></div> : null}

        </>
      ) : tab === "profits" ? (
        profits ? <ProfitView profits={profits} month={profitMonth} onMonthChange={(month) => { setProfitMonth(month); loadProfits(month); }} /> : loading ? <p className="py-12 text-center text-muted">Loading profits...</p> : null
      ) : (
        <section>
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <p className="font-sans text-[0.65rem] tracking-[0.22em] text-burnt-orange uppercase">Profit deductions</p>
              <h2 className="mt-1 font-serif text-3xl">Additional Expenses</h2>
            </div>
            <button type="button" onClick={() => setExpenseOpen(true)} className="inline-flex items-center gap-2 bg-ink px-4 py-3 font-sans text-xs tracking-[0.12em] text-ivory uppercase"><ReceiptText size={16} /> Add expense</button>
          </div>
          {loading ? <p className="py-12 text-center text-muted">Loading expenses...</p> : expenses.length === 0 ? (
            <div className="border border-line py-12 text-center"><p className="font-serif text-xl">No additional expenses</p><p className="mt-2 text-sm text-muted">Add a screenshot-backed expense to deduct it from profits.</p></div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {expenses.map((expense) => (
                <article key={expense._id} className="overflow-hidden border border-line bg-ivory transition-shadow hover:shadow-[0_8px_24px_rgba(45,38,30,0.08)]">
                  <a href={expense.screenshotUrl} target="_blank" rel="noreferrer" className="block border-b border-line bg-cream/40">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={expense.screenshotUrl} alt={expense.description || "Expense screenshot"} className="h-48 w-full object-cover" />
                  </a>
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-serif text-2xl text-burnt-orange">{formatPrice(expense.amount)}</p>
                        <time dateTime={expense.expenseDate} className="mt-1 block text-xs text-muted">{new Date(expense.expenseDate).toLocaleDateString("en-GB")}</time>
                      </div>
                      <button type="button" onClick={() => deleteExpense(expense)} aria-label="Delete expense" className="border border-line p-2 text-red-700 hover:border-red-300"><Trash2 size={15} /></button>
                    </div>
                    {expense.description ? <p className="mt-3 text-sm text-ink-soft">{expense.description}</p> : null}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {expenseOpen ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/35 p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Add expense">
          <form onSubmit={submitExpense} className="w-full max-w-lg bg-ivory p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <p className="font-sans text-[0.65rem] tracking-[0.2em] text-burnt-orange uppercase">Profit deduction</p>
                <h2 className="mt-1 font-serif text-2xl">Add Expense</h2>
              </div>
              <button type="button" onClick={() => setExpenseOpen(false)} aria-label="Close" className="border border-line p-2"><X size={16} /></button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Expense date" required><input type="date" required value={expenseForm.expenseDate} onChange={(event) => setExpenseForm({ ...expenseForm, expenseDate: event.target.value })} /></Field>
              <Field label="Amount" required><input type="number" min="0.01" step="0.01" required value={expenseForm.amount} onChange={(event) => setExpenseForm({ ...expenseForm, amount: event.target.value })} /></Field>
              <div className="sm:col-span-2"><Field label="Description"><input value={expenseForm.description} onChange={(event) => setExpenseForm({ ...expenseForm, description: event.target.value })} /></Field></div>
              <label className="sm:col-span-2 grid gap-2 border border-dashed border-line bg-cream/40 p-4 text-sm text-muted">
                <span className="inline-flex items-center gap-2 font-sans text-xs tracking-[0.12em] uppercase"><ImagePlus size={16} /> Screenshot / receipt *</span>
                <input
                  type="file"
                  accept="image/*"
                  required
                  onChange={(event) => setExpenseFile(event.target.files?.[0] ?? null)}
                  className="block w-full text-xs file:mr-3 file:border-0 file:bg-ink file:px-3 file:py-2 file:text-ivory"
                />
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setExpenseOpen(false)} className="border border-line px-4 py-3 text-sm">Cancel</button>
              <button type="submit" disabled={expenseSaving} className="bg-ink px-5 py-3 text-sm text-ivory disabled:opacity-50">{expenseSaving ? "Uploading..." : "Save expense"}</button>
            </div>
          </form>
        </div>
      ) : null}

      {formOpen ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/35 p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={editing ? "Edit order" : "Add order"}>
          <form onSubmit={submitOrder} className="max-h-[92vh] w-full max-w-3xl overflow-y-auto bg-ivory p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between"><h2 className="font-serif text-2xl">{editing ? "Edit order" : "Add order"}</h2><button type="button" onClick={() => setFormOpen(false)} aria-label="Close" className="border border-line p-2"><X size={16} /></button></div>
            {editing && !editing.isManual ? <p className="mb-4 border border-line bg-cream/50 p-3 text-xs text-muted">Website checkout fields are preserved. Fulfillment can be updated; source remains Website.</p> : null}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Order date"><input type="date" required value={form.orderDate} disabled={editing ? !editing.isManual : false} onChange={(event) => setForm({ ...form, orderDate: event.target.value })} /></Field>
              <Field label="Order source" required={!editing}><select required={!editing} disabled={editing ? !editing.isManual : false} value={form.source} onChange={(event) => setForm({ ...form, source: event.target.value })}><option>Instagram</option><option>WhatsApp</option><option>Other</option>{editing?.source === "Website" ? <option>Website</option> : null}</select></Field>
              <Field label="Customer name" required><input required disabled={editing ? !editing.isManual : false} value={form.customerName} onChange={(event) => setForm({ ...form, customerName: event.target.value })} /></Field>
              <Field label="Country"><input disabled={editing ? !editing.isManual : false} value={form.country} onChange={(event) => setForm({ ...form, country: event.target.value })} /></Field>
              <Field label="City"><input disabled={editing ? !editing.isManual : false} value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} /></Field>
              <Field label="City / full address"><input disabled={editing ? !editing.isManual : false} value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} /></Field>
              <Field label="Product name" required><input required disabled={editing ? !editing.isManual : false} value={form.productName} onChange={(event) => setForm({ ...form, productName: event.target.value })} /></Field>
              <Field label="Size"><input disabled={editing ? !editing.isManual : false} value={form.size} onChange={(event) => setForm({ ...form, size: event.target.value })} /></Field>
              <Field label="Quantity" required><input type="number" min="1" step="1" required disabled={editing ? !editing.isManual : false} value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} /></Field>
              <Field label="Product price per piece" required><input type="number" min="0" step="0.01" required disabled={editing ? !editing.isManual : false} value={form.productPrice} onChange={(event) => setForm({ ...form, productPrice: event.target.value })} /></Field>
              <Field label="Shipping / delivery charge (order total)"><input type="number" min="0" step="0.01" disabled={editing ? !editing.isManual : false} value={form.shippingCharge} onChange={(event) => setForm({ ...form, shippingCharge: event.target.value })} /></Field>
              <Field label="Expenses (order total)"><input type="number" min="0" step="0.01" disabled={editing ? !editing.isManual : false} value={form.expenses} onChange={(event) => setForm({ ...form, expenses: event.target.value })} /></Field>
              <Field label="Advance paid"><input type="number" min="0" step="0.01" disabled={editing ? !editing.isManual : false} value={form.advancePaid} onChange={(event) => setForm({ ...form, advancePaid: event.target.value })} /></Field>
              <Field label="Fulfillment status"><select value={form.fulfillmentStatus} onChange={(event) => setForm({ ...form, fulfillmentStatus: event.target.value })}><option>Pending</option><option>Fulfilled</option></select></Field>
            </div>
            <div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => setFormOpen(false)} className="border border-line px-4 py-3 text-sm">Cancel</button><button type="submit" disabled={saving} className="bg-ink px-5 py-3 text-sm text-ivory disabled:opacity-50">{saving ? "Saving..." : "Save order"}</button></div>
          </form>
        </div>
      ) : null}
    </div>
  );
}

function FinancialCell({ label, value, emphasized = false }: { label: string; value: string; emphasized?: boolean }) {
  return (
    <div className="min-w-0 bg-ivory px-3 py-3">
      <p className="text-[0.68rem] text-muted">{label}</p>
      <p className={`mt-1 truncate ${emphasized ? "font-serif text-lg text-burnt-orange" : "font-sans text-sm text-ink"}`}>{value}</p>
    </div>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return <label className="grid gap-1.5 font-sans text-xs text-muted">{label}{required ? " *" : ""}<span className="[&_input]:w-full [&_input]:border [&_input]:border-line [&_input]:bg-ivory [&_input]:px-3 [&_input]:py-2.5 [&_select]:w-full [&_select]:border [&_select]:border-line [&_select]:bg-ivory [&_select]:px-3 [&_select]:py-2.5 [&_input]:text-ink [&_select]:text-ink">{children}</span></label>;
}

function ProfitView({ profits, month, onMonthChange }: { profits: any; month: string; onMonthChange: (month: string) => void }) {
  const monthLabel = new Intl.DateTimeFormat("en-GB", {
    timeZone: profits.timezone,
    month: "long",
    year: "numeric",
  }).format(new Date(`${month}-01T12:00:00.000Z`));
  const cards = [
    [`${monthLabel} Revenue`, profits.summary.totalRevenue],
    [`${monthLabel} Expenses`, profits.summary.totalExpenses],
    [`${monthLabel} Profit`, profits.summary.totalProfit],
    [`${monthLabel} Orders`, profits.summary.totalOrders],
    [`${monthLabel} Products Sold`, profits.summary.totalProductsSold],
  ];
  return (
    <div className="space-y-8">
      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-sans text-[0.65rem] tracking-[0.22em] text-burnt-orange uppercase">Selected month</p>
            <h2 className="mt-1 font-serif text-2xl">{monthLabel}</h2>
          </div>
          <label className="text-xs text-muted">Change month
            <select value={month} onChange={(event) => onMonthChange(event.target.value)} className="ml-2 border border-line bg-ivory px-3 py-2 text-sm text-ink">
              <option value={month}>{month}</option>
              {profits.monthly.filter((entry: any) => entry.month !== month).map((entry: any) => <option key={entry.month} value={entry.month}>{entry.month}</option>)}
            </select>
          </label>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {cards.map(([label, value]) => <div key={String(label)} className="border border-line bg-cream/40 p-5"><p className="font-sans text-xs text-muted">{label}</p><p className="mt-2 font-serif text-2xl">{typeof value === "number" && !String(label).endsWith("Orders") && !String(label).endsWith("Products Sold") ? formatPrice(value) : value}</p></div>)}
        </div>
      </section>

      <section><h2 className="mb-3 font-serif text-2xl">Lifetime owner profit</h2><div className="grid gap-3 sm:grid-cols-3">{profits.lifetime.allocations.map((owner: any) => <div key={owner.name} className="border border-line p-4"><p className="text-sm text-muted">{owner.name} ({owner.percentage}%)</p><p className="mt-2 font-serif text-2xl">{formatPrice(owner.amount)}</p></div>)}</div></section>

      <section><div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 className="font-serif text-2xl">Monthly owner profit</h2><label className="text-xs text-muted">Month <select value={month} onChange={(event) => onMonthChange(event.target.value)} className="ml-2 border border-line bg-ivory px-3 py-2 text-sm text-ink"><option value={month}>{month}</option>{profits.monthly.filter((entry: any) => entry.month !== month).map((entry: any) => <option key={entry.month} value={entry.month}>{entry.month}</option>)}</select></label><p className="text-xs text-muted">Timezone: {profits.timezone}</p></div><div className="overflow-x-auto border border-line"><table className="w-full min-w-[700px] text-left text-sm"><thead className="bg-cream/70"><tr><th className="border-b border-line px-3 py-3">Month</th><th className="border-b border-line px-3 py-3">Total Profit</th>{profits.owners.map((owner: any) => <th key={owner.name} className="border-b border-line px-3 py-3">{owner.name} ({owner.percentage}%)</th>)}</tr></thead><tbody>{profits.monthly.map((entry: any) => <tr key={entry.month} className={`border-b border-line last:border-0 ${entry.month === month ? "bg-cream/40" : ""}`}><td className="px-3 py-3">{entry.month}</td><td className="px-3 py-3">{formatPrice(entry.totalProfit)}</td>{entry.owners.map((owner: any) => <td key={owner.name} className="px-3 py-3">{formatPrice(owner.amount)}</td>)}</tr>)}</tbody></table></div></section>
    </div>
  );
}
