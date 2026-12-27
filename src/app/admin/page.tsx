import type { Metadata } from "next";
import AdminApp from "@/components/admin/AdminApp";

export const metadata: Metadata = {
  title: "Thumbforge Studio",
  description: "Manage thumbnails, YouTube proof, reveals and the look of your Thumbforge site.",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminApp />;
}
