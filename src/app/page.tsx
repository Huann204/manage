import Link from "next/link";
import {
  ArrowRight,
  Car,
  CheckCircle2,
  Cog,
  Users,
  Wrench,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getFoundationStats } from "@/lib/repositories/dashboard-repo";
import { formatNumber } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

const WORKSHOP_STEPS = [
  { step: 1, title: "Đặt lịch hẹn", phase: "Giai đoạn 2" },
  { step: 2, title: "Tiếp nhận xe", phase: "Giai đoạn 2" },
  { step: 3, title: "Kiểm tra xe", phase: "Giai đoạn 2" },
  { step: 4, title: "Lập báo giá", phase: "Giai đoạn 2" },
  { step: 5, title: "Lệnh sửa chữa", phase: "Giai đoạn 3" },
  { step: 6, title: "Phân công KTV", phase: "Giai đoạn 3" },
  { step: 7, title: "Kiểm tra CL (QC)", phase: "Giai đoạn 3" },
  { step: 8, title: "Bàn giao & Thanh toán", phase: "Giai đoạn 3" },
];

export default async function DashboardPage() {
  const stats = await getFoundationStats();

  const cards = [
    {
      label: "Khách hàng",
      value: stats.totalCustomers,
      sub: "Hồ sơ khách đã lưu",
      href: "/customers",
      icon: Users,
      accent: "bg-blue-50 text-blue-600",
    },
    {
      label: "Phương tiện",
      value: stats.totalVehicles,
      sub: "Xe liên kết chủ sở hữu",
      href: "/vehicles",
      icon: Car,
      accent: "bg-indigo-50 text-indigo-600",
    },
    {
      label: "Dịch vụ báo giá",
      value: `${stats.activeServices}/${stats.totalServices}`,
      sub: "Đang áp dụng / Tổng số",
      href: "/catalog/services",
      icon: Wrench,
      accent: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Danh mục phụ tùng",
      value: `${stats.activeParts}/${stats.totalParts}`,
      sub: "Đang sử dụng / Tổng số",
      href: "/catalog/parts",
      icon: Cog,
      accent: "bg-amber-50 text-amber-600",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <Card>
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Badge className="bg-blue-50 text-blue-700 hover:bg-blue-50">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Giai đoạn 1: Nền tảng dữ liệu gốc
            </Badge>
            <h2 className="mt-2 text-xl font-bold text-slate-900">
              Tổng quan Dữ liệu Xưởng Ô tô
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Quản lý tập trung hồ sơ khách hàng, phương tiện và bảng đơn giá chuẩn phục vụ đặt lịch, tiếp nhận và báo giá nhanh.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <Link href="/customers">
                Quản lý Khách &amp; Xe
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/catalog/services">Bảng giá Dịch vụ</Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.label} href={card.href} className="group block">
              <Card className="transition hover:border-blue-300 hover:shadow-md">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-muted-foreground">
                      {card.label}
                    </p>
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-lg ${card.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                  <p className="mt-3 text-2xl font-bold text-slate-900">
                    {card.value}
                  </p>
                  <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                    <span>{card.sub}</span>
                    <span className="font-medium text-primary opacity-0 transition group-hover:opacity-100">
                      Mở →
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle>Phương tiện gần đây trong hồ sơ</CardTitle>
              <CardDescription className="mt-1">
                Tra cứu nhanh biển số, hãng xe và thông tin chủ sở hữu
              </CardDescription>
            </div>
            <Link
              href="/vehicles"
              className="text-xs font-semibold text-primary hover:underline"
            >
              Xem tất cả →
            </Link>
          </CardHeader>

          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Biển số</TableHead>
                  <TableHead>Hãng / Dòng xe</TableHead>
                  <TableHead>Chủ xe</TableHead>
                  <TableHead className="text-right">ODO gần nhất</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.recentVehicles.map((v) => (
                  <TableRow key={v.id}>
                    <TableCell className="font-mono text-xs font-bold">
                      <span className="inline-block rounded border border-slate-300 bg-slate-50 px-2 py-0.5 text-slate-900">
                        {v.license_plate}
                      </span>
                    </TableCell>
                    <TableCell>
                      <p className="font-medium text-slate-900">
                        {v.brand} {v.model}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {v.year ? `Đời ${v.year}` : "Chưa rõ đời"}
                        {v.color ? ` • ${v.color}` : ""}
                      </p>
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/customers/${v.customer.id}`}
                        className="font-medium text-primary hover:underline"
                      >
                        {v.customer.full_name}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {v.customer.phone}
                      </p>
                    </TableCell>
                    <TableCell className="text-right text-xs text-slate-600">
                      {v.last_odometer_km !== null
                        ? `${formatNumber(v.last_odometer_km)} km`
                        : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle>Kiến trúc Quy trình 8 bước tại xưởng</CardTitle>
            <CardDescription>
              Dữ liệu Khách &amp; Xe + Danh mục Giai đoạn 1 sẽ cấp dữ liệu trực tiếp cho các bước dưới đây:
            </CardDescription>
          </CardHeader>

          <CardContent>
            <ol className="space-y-2">
              {WORKSHOP_STEPS.map((item) => (
                <li
                  key={item.step}
                  className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                >
                  <span className="flex items-center gap-2.5 font-medium text-slate-700">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-200 text-[11px] font-bold text-slate-700">
                      {item.step}
                    </span>
                    {item.title}
                  </span>
                  <Badge variant="outline" className="text-[11px]">
                    {item.phase}
                  </Badge>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
