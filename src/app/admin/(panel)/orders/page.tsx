import { OrdersWorkspace } from "@/components/admin/orders-workspace";

type PageProps = {
  searchParams: Promise<{ tab?: string }>;
};

export default async function AdminOrdersPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const initialTab = params.tab === "profits"
    ? "profits"
    : params.tab === "expenses"
      ? "expenses"
      : "orders";
  return <OrdersWorkspace initialTab={initialTab} />;
}
