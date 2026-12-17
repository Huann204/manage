import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  Car,
  CheckCircle2,
  ClipboardCheck,
  Cog,
  FileSpreadsheet,
  Phone,
  Users,
  Wallet,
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
import {
  formatCurrency,
  formatDateTime,
  formatNumber,
} from "@/lib/utils/format";
import { REPAIR_ORDER_STATUS_META } from "@/types/domain";

export const dynamic = "force-dynamic";

const WORKSHOP_STEPS = [
  { step: 1, title: "Đặt lịch hẹn", phase: "Đã xong", active: true },
  { step: 2, title: "Tiếp nhận xe", phase: "Đã xong", active: true },
  { step: 3, title: "Kiểm tra xe", phase: "Đã xong", active: true },
  { step: 4, title: "Lập báo giá", phase: "Đã xong", active: true },
  { step: 5, title: "Lệnh sửa chữa", phase: "Đã xong", active: true },
  { step: 6, title: "Phân công KTV", phase: "Đã xong", active: true },
  { step: 7, title: "Kiểm tra CL (QC)", phase: "Đã xong", active: true },
  { step: 8, title: "Bàn giao xe", phase: "Đã xong", active: true },
  { step: 9, title: "Thanh toán & Công nợ", phase: "Đã xong", active: true },
];

export default async function DashboardPage() {
  const stats = await getFoundationStats();

  const cards = [
    {
      label: "Lịch hẹn chờ xử lý",
      value: stats.pendingAppointments,
      sub: "Chờ xác nhận / sắp đến",
      href: "/appointments",
      icon: CalendarClock,
      accent: "bg-blue-50 text-blue-600",
    },
    {
      label: "Xe đang tại xưởng",
      value: stats.activeRepairOrders,
      sub: "Hồ sơ đang xử lý",
      href: "/receptions",
      icon: ClipboardCheck,
      accent: "bg-amber-50 text-amber-600",
    },
    {
      label: "Khách hàng & Xe",
      value: `${stats.totalCustomers} / ${stats.totalVehicles}`,
      sub: "Khách hàng / Phương tiện",
      href: "/customers",
      icon: Users,
      accent: "bg-indigo-50 text-indigo-600",
    },
    {
      label: "Số dư Quỹ / Công nợ",
      value: formatCurrency(stats.cashBalance),
      sub: `Nợ phải thu: ${formatCurrency(stats.totalDebt)}`,
      href: "/finance",
      icon: Wallet,
      accent: "bg-emerald-50 text-emerald-600",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-4 sm:space-y-6">
      <Card>
        <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Hoàn thiện toàn bộ 4 phân hệ: Quy trình xưởng – Khách &amp; Xe – Tài chính – Danh mục
            </Badge>
            <h2 className="mt-2 text-lg font-bold text-slate-900 sm:text-xl">
              Tổng quan Hoạt động Xưởng Ô tô
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
              Theo dõi lịch hẹn sắp đến, xe đang tiếp nhận/kiểm tra tại xưởng và tra cứu nhanh danh mục chuẩn.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <Button asChild className="h-10 sm:h-9">
              <Link href="/receptions">
                Tiếp nhận xe
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button variant="outline" asChild className="h-10 sm:h-9">
              <Link href="/finance">Quỹ &amp; Công nợ</Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.label} href={card.href} className="group block">
              <Card className="h-full transition hover:border-blue-300 hover:shadow-md active:scale-[0.99]">
                <CardContent className="p-3.5 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                      {card.label}
                    </p>
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg sm:h-10 sm:w-10 ${card.accent}`}
                    >
                      <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                    </div>
                  </div>
                  <p className="mt-2 text-xl font-bold text-slate-900 sm:mt-3 sm:text-2xl">
                    {card.value}
                  </p>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground sm:text-xs">
                    <span className="truncate">{card.sub}</span>
                    <span className="hidden font-medium text-primary opacity-0 transition group-hover:opacity-100 sm:inline">
                      Mở →
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Lối tắt nhanh cho mobile sang Lịch hẹn, Báo giá & Danh mục */}
      <div className="grid grid-cols-2 gap-2.5 lg:hidden">
        <Button variant="outline" asChild className="h-10 justify-start bg-white">
          <Link href="/appointments">
            <CalendarClock className="h-4 w-4 text-blue-600" />
            Đặt lịch hẹn
          </Link>
        </Button>
        <Button variant="outline" asChild className="h-10 justify-start bg-white">
          <Link href="/quotations">
            <FileSpreadsheet className="h-4 w-4 text-indigo-600" />
            Báo giá &amp; Duyệt
          </Link>
        </Button>
        <Button variant="outline" asChild className="h-10 justify-start bg-white">
          <Link href="/catalog/services">
            <Wrench className="h-4 w-4 text-emerald-600" />
            Danh mục Dịch vụ
          </Link>
        </Button>
        <Button variant="outline" asChild className="h-10 justify-start bg-white">
          <Link href="/catalog/parts">
            <Cog className="h-4 w-4 text-amber-600" />
            Danh mục Phụ tùng
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-3 sm:p-5 sm:pb-3">
            <div>
              <CardTitle className="text-sm sm:text-base">
                Hồ sơ lượt xe đang xử lý tại xưởng
              </CardTitle>
              <CardDescription className="mt-0.5">
                Bấm vào từng hồ sơ để xem phiếu tiếp nhận và ghi nhận kiểm tra xe
              </CardDescription>
            </div>
            <Link
              href="/receptions"
              className="shrink-0 text-xs font-semibold text-primary hover:underline"
            >
              Xem tất cả →
            </Link>
          </CardHeader>

          <CardContent className="p-4 pt-0 sm:p-5 sm:pt-0">
            <div className="space-y-2.5 md:hidden">
              {stats.recentRepairOrders.map((ro) => {
                const meta = REPAIR_ORDER_STATUS_META[ro.status];
                return (
                  <Link
                    key={ro.id}
                    href={`/receptions/${ro.id}`}
                    className="block rounded-lg border border-slate-200 bg-slate-50/70 p-3 active:bg-slate-100"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-primary">
                        {ro.code}
                      </span>
                      <Badge variant={meta.variant}>{meta.label}</Badge>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="rounded border border-slate-300 bg-white px-2 py-0.5 font-mono text-xs font-bold text-slate-900">
                        {ro.vehicle.license_plate}
                      </span>
                      <span className="text-xs font-medium text-slate-700">
                        {ro.vehicle.brand} {ro.vehicle.model}
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-1 text-xs text-slate-600">
                      {ro.customer_request}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>{ro.customer.full_name}</span>
                      <span>{ro.inspection_count} hạng mục KT</span>
                    </div>
                  </Link>
                );
              })}
            </div>

            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Hồ sơ</TableHead>
                    <TableHead>Biển số &amp; Xe</TableHead>
                    <TableHead>Khách hàng</TableHead>
                    <TableHead className="text-center">Trạng thái</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.recentRepairOrders.map((ro) => {
                    const meta = REPAIR_ORDER_STATUS_META[ro.status];
                    return (
                      <TableRow key={ro.id}>
                        <TableCell className="whitespace-nowrap">
                          <Link
                            href={`/receptions/${ro.id}`}
                            className="font-mono text-xs font-bold text-primary hover:underline"
                          >
                            {ro.code}
                          </Link>
                          <p className="text-[11px] text-muted-foreground">
                            {formatDateTime(ro.received_at)}
                          </p>
                        </TableCell>
                        <TableCell>
                          <span className="inline-block rounded border border-slate-300 bg-slate-50 px-2 py-0.5 font-mono text-xs font-bold text-slate-900">
                            {ro.vehicle.license_plate}
                          </span>
                          <p className="mt-0.5 text-xs text-slate-700">
                            {ro.vehicle.brand} {ro.vehicle.model}
                          </p>
                        </TableCell>
                        <TableCell>
                          <p className="text-xs font-semibold text-slate-900">
                            {ro.customer.full_name}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            ODO {formatNumber(ro.odometer_km)} km • {ro.inspection_count} KT
                          </p>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-center">
                          <Badge variant={meta.variant}>{meta.label}</Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="p-4 pb-3 sm:p-5 sm:pb-3">
            <CardTitle className="text-sm sm:text-base">
              Tiến độ Quy trình tại xưởng
            </CardTitle>
            <CardDescription>
              Đã hoàn thành 9/9 công đoạn từ Đặt lịch đến Thanh toán &amp; Công nợ:
            </CardDescription>
          </CardHeader>

          <CardContent className="p-4 pt-0 sm:p-5 sm:pt-0">
            <ol className="space-y-2">
              {WORKSHOP_STEPS.map((item) => (
                <li
                  key={item.step}
                  className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                >
                  <span className="flex items-center gap-2.5 font-medium text-slate-700">
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                        item.active
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {item.step}
                    </span>
                    {item.title}
                  </span>
                  <Badge
                    variant={item.active ? "success" : "outline"}
                    className="text-[11px]"
                  >
                    {item.phase}
                  </Badge>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>

      {/* Bảng phương tiện gần đây giữ nguyên cho tra cứu nhanh */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-3 sm:p-5 sm:pb-3">
          <div>
            <CardTitle className="text-sm sm:text-base">
              Phương tiện trong hồ sơ xưởng
            </CardTitle>
            <CardDescription className="mt-0.5">
              Tra cứu nhanh biển số, chủ xe và số km ODO gần nhất
            </CardDescription>
          </div>
          <Link
            href="/vehicles"
            className="shrink-0 text-xs font-semibold text-primary hover:underline"
          >
            Tất cả xe →
          </Link>
        </CardHeader>
        <CardContent className="p-4 pt-0 sm:p-5 sm:pt-0">
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {stats.recentVehicles.map((v) => (
              <div
                key={v.id}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-block rounded border border-slate-300 bg-white px-2 py-0.5 font-mono text-xs font-bold text-slate-900">
                    {v.license_plate}
                  </span>
                  <span className="text-xs font-medium text-slate-600">
                    {v.last_odometer_km !== null
                      ? `${formatNumber(v.last_odometer_km)} km`
                      : "Chưa rõ ODO"}
                  </span>
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <Car className="h-3.5 w-3.5 text-slate-400" />
                  {v.brand} {v.model}
                </p>
                <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
                  <Link
                    href={`/customers/${v.customer.id}`}
                    className="truncate font-medium text-primary hover:underline"
                  >
                    {v.customer.full_name}
                  </Link>
                  <a
                    href={`tel:${v.customer.phone}`}
                    className="inline-flex shrink-0 items-center gap-1 font-medium text-slate-700"
                  >
                    <Phone className="h-3 w-3 text-slate-400" />
                    {v.customer.phone}
                  </a>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
