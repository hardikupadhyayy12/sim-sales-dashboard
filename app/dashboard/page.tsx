import DashboardClient from "@/components/dashboard/DashboardClient";
import { fetchSalesData } from "@/lib/api";
import { DEFAULT_REPORT_DATE } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  try {
    const data = await fetchSalesData(DEFAULT_REPORT_DATE);
    return <DashboardClient initialData={data} />;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load data";
    return <DashboardClient initialData={null} initialError={message} />;
  }
}
