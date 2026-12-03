import type { Metadata } from "next";
import Admin from "@/components/Admin";

export const metadata: Metadata = { title: "ทีมจัดงาน · พ.แพะ พาเฮ 2027", robots: { index: false } };

export default function AdminPage() {
  return <Admin />;
}
