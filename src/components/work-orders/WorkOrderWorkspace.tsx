"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  CarFront,
  CheckCircle2,
  ClipboardList,
  Cog,
  RefreshCw,
  ShieldCheck,
  ShieldX,
  UserCheck,
  Wrench,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  assignTechnicianAction,
  completeHandoverAction,
  recordTaskQcAction,
  syncWorkOrderAction,
  updateTaskStatusAction,
} from "@/app/actions/work-orders";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { formatDateTime, formatNumber } from "@/lib/utils/format";
import {
  handoverFormSchema,
  type HandoverFormValues,
} from "@/lib/validations/workshop";
import {
  QC_STATUS_META,
  WORK_TASK_STATUS_META,
  type QuotationWithItems,
  type RepairOrderDetail,
  type Technician,
  type WorkOrderTaskStatus,
  type WorkOrderTaskWithTechnician,
} from "@/types/domain";

interface WorkOrderWorkspaceProps {
  detail: RepairOrderDetail;
  quotations: QuotationWithItems[];
  tasks: WorkOrderTaskWithTechnician[];
  technicians: Technician[];
  canManageWorkOrder?: boolean;
  canUpdateProgress?: boolean;
  canManageQc?: boolean;
  canHandover?: boolean;
}

export function WorkOrderWorkspace({
  detail,
  quotations,
  tasks,
  technicians,
  canManageWorkOrder = true,
  canUpdateProgress = true,
  canManageQc = true,
  canHandover = true,
}: WorkOrderWorkspaceProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [qcModalTask, setQcModalTask] =
    useState<WorkOrderTaskWithTechnician | null>(null);
  const [qcFailNote, setQcFailNote] = useState("");
  const [qcError, setQcError] = useState<string | null>(null);

  const [handoverOpen, setHandoverOpen] = useState(false);
  const [handoverServerError, setHandoverServerError] = useState<string | null>(
    null
  );

  const handoverForm = useForm<HandoverFormValues>({
    resolver: zodResolver(handoverFormSchema),
    mode: "onBlur",
    defaultValues: {
      handover_receiver_name: detail.customer.full_name,
      handover_odometer_km: String(detail.odometer_km),
      handover_notes: "",
    },
  });

  const isLocked =
    detail.status === "delivered" || detail.status === "cancelled";

  const approvedQuoteItemsCount = useMemo(() => {
    let count = 0;
    for (const q of quotations) {
      for (const item of q.items) {
        if (item.approval_status === "approved") count += 1;
      }
    }
    return count;
  }, [quotations]);

  const unsyncedApprovedCount = useMemo(() => {
    const syncedIds = new Set(
      tasks
        .map((t) => t.quotation_item_id)
        .filter((id): id is string => Boolean(id))
    );
    let missing = 0;
    for (const q of quotations) {
      for (const item of q.items) {
        if (item.approval_status === "approved" && !syncedIds.has(item.id)) {
          missing += 1;
        }
      }
    }
    return missing;
  }, [quotations, tasks]);

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.task_status === "completed").length;
    const qcPassed = tasks.filter((t) => t.qc_status === "passed").length;
    const rework = tasks.filter(
      (t) => t.task_status === "rework" || t.qc_status === "failed"
    ).length;
    const waitingQc = tasks.filter(
      (t) => t.task_status === "completed" && t.qc_status === "pending"
    ).length;
    const notDone = tasks.filter((t) => t.task_status !== "completed").length;
    return { total, completed, qcPassed, rework, waitingQc, notDone };
  }, [tasks]);

  const activeTechs = useMemo(
    () => technicians.filter((t) => t.is_active),
    [technicians]
  );

  const readyForHandover =
    tasks.length > 0 &&
    stats.completed === tasks.length &&
    stats.qcPassed === tasks.length &&
    detail.status !== "delivered" &&
    detail.status !== "cancelled";

  const handleSyncWorkOrder = () => {
    startTransition(async () => {
      const res = await syncWorkOrderAction(detail.id);
      if (res.ok) {
        toast.success(res.message ?? "Đã đồng bộ lệnh sửa chữa.");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  };

  const handleAssignTechnician = (taskId: string, val: string) => {
    const technicianId = val === "UNASSIGNED" ? null : val;
    startTransition(async () => {
      const res = await assignTechnicianAction(taskId, detail.id, technicianId);
      if (res.ok) {
        toast.success(res.message ?? "Đã phân công kỹ thuật viên.");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  };

  const handleChangeTaskStatus = (
    taskId: string,
    nextStatus: Extract<
      WorkOrderTaskStatus,
      "pending" | "in_progress" | "completed"
    >
  ) => {
    startTransition(async () => {
      const res = await updateTaskStatusAction(taskId, detail.id, nextStatus);
      if (res.ok) {
        toast.success(res.message ?? "Đã cập nhật tiến độ sửa chữa.");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  };

  const handleQcPass = (task: WorkOrderTaskWithTechnician) => {
    startTransition(async () => {
      const res = await recordTaskQcAction(
        task.id,
        detail.id,
        "passed",
        "Đạt yêu cầu kiểm tra chất lượng sau sửa chữa"
      );
      if (res.ok) {
        toast.success(res.message ?? "Đã ghi nhận đạt QC.");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  };

  const openQcFailModal = (task: WorkOrderTaskWithTechnician) => {
    setQcModalTask(task);
    setQcFailNote(task.qc_status === "failed" ? (task.qc_note ?? "") : "");
    setQcError(null);
  };

  const handleConfirmQcFail = () => {
    if (!qcModalTask) return;
    if (qcFailNote.trim().length < 3) {
      setQcError(
        "Vui lòng nhập rõ vấn đề cần xử lý lại (ít nhất 3 ký tự)."
      );
      return;
    }

    startTransition(async () => {
      const res = await recordTaskQcAction(
        qcModalTask.id,
        detail.id,
        "failed",
        qcFailNote.trim()
      );
      if (res.ok) {
        setQcModalTask(null);
        toast.warning(res.message ?? "Đã chuyển hạng mục sang Cần làm lại.");
        router.refresh();
      } else {
        setQcError(res.error);
        toast.error(res.error);
      }
    });
  };

  const openHandoverModal = () => {
    setHandoverServerError(null);
    handoverForm.reset({
      handover_receiver_name: detail.customer.full_name,
      handover_odometer_km: String(detail.odometer_km),
      handover_notes: "",
    });
    setHandoverOpen(true);
  };

  const onSubmitHandover = (values: HandoverFormValues) => {
    setHandoverServerError(null);
    startTransition(async () => {
      const res = await completeHandoverAction(detail.id, {
        handover_receiver_name: values.handover_receiver_name,
        handover_odometer_km: Number(values.handover_odometer_km),
        handover_notes: values.handover_notes,
      });

      if (!res.ok) {
        setHandoverServerError(res.error);
        if (res.fieldErrors) {
          for (const [key, messages] of Object.entries(res.fieldErrors)) {
            if (messages[0]) {
              handoverForm.setError(key as keyof HandoverFormValues, {
                type: "server",
                message: messages[0],
              });
            }
          }
        }
        toast.error(res.error);
        return;
      }

      setHandoverOpen(false);
      toast.success(res.message ?? "Đã bàn giao xe thành công.");
      router.refresh();
    });
  };

  return (
    <section id="work-order" className="space-y-4">
      {/* Khối 1: Header Lệnh sửa chữa & Đồng bộ báo giá duyệt */}
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900 sm:text-lg">
              <ClipboardList className="h-5 w-5 text-primary" />
              Lệnh sửa chữa, Phân công KTV &amp; Kiểm tra chất lượng (QC)
            </h3>
            {detail.work_order_code ? (
              <Badge variant="outline" className="font-mono text-xs font-bold">
                {detail.work_order_code}
              </Badge>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Tạo lệnh từ các hạng mục khách đã đồng ý, giao kỹ thuật viên thực hiện, kiểm tra QC và bàn giao xe.
          </p>
        </div>

        {!isLocked && canManageWorkOrder && approvedQuoteItemsCount > 0 ? (
          <Button
            type="button"
            disabled={isPending}
            onClick={handleSyncWorkOrder}
            variant={detail.work_order_code ? "outline" : "default"}
            className={cn(
              "h-10 w-full shrink-0 sm:h-9 sm:w-auto",
              detail.work_order_code &&
                unsyncedApprovedCount > 0 &&
                "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
            )}
          >
            <RefreshCw
              className={cn("h-4 w-4", isPending && "animate-spin")}
            />
            {!detail.work_order_code
              ? `Lập lệnh sửa chữa (${approvedQuoteItemsCount} hạng mục)`
              : unsyncedApprovedCount > 0
                ? `Đồng bộ +${unsyncedApprovedCount} phát sinh duyệt`
                : "Đã đồng bộ báo giá"}
          </Button>
        ) : null}
      </div>

      {/* Banner cảnh báo khi có phát sinh đã duyệt nhưng chưa đưa vào lệnh sửa chữa */}
      {!isLocked &&
      canManageWorkOrder &&
      detail.work_order_code &&
      unsyncedApprovedCount > 0 ? (
        <div className="flex flex-col gap-2.5 rounded-lg border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-900 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold">
                Có {unsyncedApprovedCount} hạng mục báo giá bổ sung/phát sinh mới được khách đồng ý
              </p>
              <p className="mt-0.5 text-amber-800">
                Bấm đồng bộ để đưa ngay các hạng mục này vào lệnh sửa chữa {detail.work_order_code} cho kỹ thuật viên xử lý.
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            disabled={isPending}
            onClick={handleSyncWorkOrder}
            className="shrink-0 bg-amber-600 text-white hover:bg-amber-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Đồng bộ ngay
          </Button>
        </div>
      ) : null}

      {/* Trường hợp chưa lập lệnh sửa chữa */}
      {tasks.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 p-6 text-center sm:p-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <ClipboardList className="h-6 w-6" />
            </div>
            <div>
              <p className="font-semibold text-slate-900">
                {approvedQuoteItemsCount > 0
                  ? `Đã có ${approvedQuoteItemsCount} hạng mục khách đồng ý — sẵn sàng lập Lệnh sửa chữa`
                  : "Chưa có hạng mục nào được khách đồng ý để lập Lệnh sửa chữa"}
              </p>
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted-foreground">
                {approvedQuoteItemsCount > 0
                  ? "Bấm nút Lập lệnh sửa chữa để tạo mã LSC và chuyển danh sách hạng mục đã chốt cho kỹ thuật viên thực hiện."
                  : "Hãy hoàn tất bước Báo giá & Khách duyệt ở phía trên (ít nhất 1 hạng mục trạng thái Khách đồng ý) rồi quay lại lập Lệnh sửa chữa."}
              </p>
            </div>
            {!isLocked && canManageWorkOrder && approvedQuoteItemsCount > 0 ? (
              <Button
                type="button"
                disabled={isPending}
                onClick={handleSyncWorkOrder}
              >
                <ClipboardList className="h-4 w-4" />
                Lập lệnh sửa chữa ngay ({approvedQuoteItemsCount} hạng mục)
              </Button>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="p-4 pb-3 sm:p-5 sm:pb-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle className="text-sm sm:text-base">
                Danh sách công việc &amp; Kiểm tra chất lượng ({stats.qcPassed}/
                {stats.total} đạt QC)
              </CardTitle>
              {detail.work_order_created_at ? (
                <span className="text-xs text-muted-foreground">
                  Mở lệnh lúc {formatDateTime(detail.work_order_created_at)}
                </span>
              ) : null}
            </div>

            {/* 4 ô tổng hợp tiến độ */}
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4 sm:gap-3">
              <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Tổng hạng mục
                </p>
                <p className="mt-0.5 text-sm font-bold tabular-nums text-slate-900">
                  {stats.total}
                </p>
              </div>
              <div className="rounded-lg border border-blue-200 bg-blue-50/50 px-3 py-2">
                <p className="text-[11px] font-medium text-blue-700">
                  KTV đã làm xong
                </p>
                <p className="mt-0.5 text-sm font-bold tabular-nums text-blue-700">
                  {stats.completed} / {stats.total}
                </p>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2">
                <p className="text-[11px] font-medium text-emerald-700">
                  Đạt kiểm tra QC
                </p>
                <p className="mt-0.5 text-sm font-bold tabular-nums text-emerald-700">
                  {stats.qcPassed} / {stats.total}
                </p>
              </div>
              <div
                className={cn(
                  "rounded-lg border px-3 py-2",
                  stats.rework > 0
                    ? "border-red-200 bg-red-50/70"
                    : "border-slate-200 bg-slate-50/80"
                )}
              >
                <p
                  className={cn(
                    "text-[11px] font-medium",
                    stats.rework > 0 ? "text-red-700" : "text-muted-foreground"
                  )}
                >
                  Cần làm lại (QC)
                </p>
                <p
                  className={cn(
                    "mt-0.5 text-sm font-bold tabular-nums",
                    stats.rework > 0 ? "text-red-700" : "text-slate-700"
                  )}
                >
                  {stats.rework}
                </p>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4 p-4 pt-0 sm:p-5 sm:pt-0">
            {/* Mobile Cards */}
            <div className="space-y-3 md:hidden">
              {tasks.map((task) => {
                const taskMeta = WORK_TASK_STATUS_META[task.task_status];
                const qcMeta = QC_STATUS_META[task.qc_status];
                const canQc = !isLocked && task.task_status === "completed";

                return (
                  <div
                    key={task.id}
                    className={cn(
                      "rounded-lg border p-3 text-xs",
                      task.task_status === "rework"
                        ? "border-red-200 bg-red-50/40"
                        : "bg-slate-50/60"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="outline" className="font-mono text-[10px]">
                            {task.item_type === "service" ? (
                              <Wrench className="h-3 w-3 text-emerald-600" />
                            ) : (
                              <Cog className="h-3 w-3 text-amber-600" />
                            )}
                            {task.task_code}
                          </Badge>
                          <Badge variant={taskMeta.variant}>
                            {taskMeta.label}
                            {task.rework_count > 0
                              ? ` (Lần ${task.rework_count})`
                              : ""}
                          </Badge>
                          <Badge variant={qcMeta.variant}>{qcMeta.label}</Badge>
                        </div>
                        <p className="mt-1.5 font-semibold text-slate-900">
                          {task.task_name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                          Số lượng: <strong>{task.quantity}</strong> {task.unit}
                        </p>
                      </div>
                    </div>

                    {task.qc_note ? (
                      <div
                        className={cn(
                          "mt-2 rounded-md border px-2.5 py-1.5 text-[11px]",
                          task.qc_status === "failed"
                            ? "border-red-200 bg-red-50 text-red-800"
                            : "border-emerald-200 bg-emerald-50/70 text-emerald-800"
                        )}
                      >
                        <span className="font-semibold">QC:</span> {task.qc_note}
                      </div>
                    ) : null}

                    {/* Chọn kỹ thuật viên */}
                    <div className="mt-2.5 space-y-1">
                      <span className="text-[11px] font-medium text-muted-foreground">
                        Kỹ thuật viên phụ trách
                      </span>
                      <Select
                        disabled={isPending || isLocked || !canManageWorkOrder}
                        value={task.technician_id ?? "UNASSIGNED"}
                        onValueChange={(val) =>
                          handleAssignTechnician(task.id, val)
                        }
                      >
                        <SelectTrigger className="h-9 bg-white text-xs">
                          <SelectValue placeholder="Chưa phân công KTV" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="UNASSIGNED">
                            -- Chưa phân công --
                          </SelectItem>
                          {activeTechs.map((k) => (
                            <SelectItem key={k.id} value={k.id}>
                              {k.code} • {k.full_name}
                            </SelectItem>
                          ))}
                          {task.technician &&
                          !activeTechs.some(
                            (k) => k.id === task.technician?.id
                          ) ? (
                            <SelectItem value={task.technician.id}>
                              {task.technician.code} •{" "}
                              {task.technician.full_name} (Ngưng)
                            </SelectItem>
                          ) : null}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Tiến độ KTV */}
                    <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant={
                          task.task_status === "pending" ? "default" : "outline"
                        }
                        disabled={isPending || isLocked || !canUpdateProgress}
                        onClick={() =>
                          handleChangeTaskStatus(task.id, "pending")
                        }
                        className="h-8 text-[11px]"
                      >
                        Chờ làm
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={
                          task.task_status === "in_progress"
                            ? "default"
                            : "outline"
                        }
                        disabled={isPending || isLocked || !canUpdateProgress}
                        onClick={() =>
                          handleChangeTaskStatus(task.id, "in_progress")
                        }
                        className="h-8 text-[11px]"
                      >
                        Đang sửa
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={
                          task.task_status === "completed"
                            ? "default"
                            : "outline"
                        }
                        disabled={isPending || isLocked || !canUpdateProgress}
                        onClick={() =>
                          handleChangeTaskStatus(task.id, "completed")
                        }
                        className={cn(
                          "h-8 text-[11px]",
                          task.task_status === "completed" &&
                            "bg-emerald-600 hover:bg-emerald-700"
                        )}
                      >
                        Xong sửa
                      </Button>
                    </div>

                    {/* Kiểm tra QC */}
                    {canQc && canManageQc ? (
                      <div className="mt-2 grid grid-cols-2 gap-1.5 border-t pt-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isPending}
                          onClick={() => handleQcPass(task)}
                          className="h-8 border-emerald-300 bg-emerald-50 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Đạt QC
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isPending}
                          onClick={() => openQcFailModal(task)}
                          className="h-8 border-red-200 bg-red-50 text-[11px] font-semibold text-red-700 hover:bg-red-100"
                        >
                          <ShieldX className="h-3.5 w-3.5" />
                          Làm lại
                        </Button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Hạng mục</TableHead>
                    <TableHead className="text-center">SL / ĐVT</TableHead>
                    <TableHead>Kỹ thuật viên</TableHead>
                    <TableHead className="text-center">Tiến độ sửa</TableHead>
                    <TableHead className="text-center">
                      Kiểm tra QC
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tasks.map((task) => {
                    const qcMeta = QC_STATUS_META[task.qc_status];
                    const canQc = !isLocked && task.task_status === "completed";

                    return (
                      <TableRow
                        key={task.id}
                        className={cn(
                          task.task_status === "rework" && "bg-red-50/40"
                        )}
                      >
                        <TableCell>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="outline" className="font-mono text-xs">
                              {task.item_type === "service" ? (
                                <Wrench className="h-3 w-3 text-emerald-600" />
                              ) : (
                                <Cog className="h-3 w-3 text-amber-600" />
                              )}
                              {task.task_code}
                            </Badge>
                            <span className="font-semibold text-slate-900">
                              {task.task_name}
                            </span>
                            {task.rework_count > 0 ? (
                              <Badge variant="destructive" className="text-[10px]">
                                Làm lại lần {task.rework_count}
                              </Badge>
                            ) : null}
                          </div>
                          {task.qc_note ? (
                            <p
                              className={cn(
                                "mt-1 text-xs",
                                task.qc_status === "failed"
                                  ? "font-medium text-red-700"
                                  : "text-emerald-700"
                              )}
                            >
                              QC: {task.qc_note}
                            </p>
                          ) : null}
                        </TableCell>

                        <TableCell className="whitespace-nowrap text-center text-xs tabular-nums">
                          <strong>{task.quantity}</strong> {task.unit}
                        </TableCell>

                        <TableCell className="min-w-[200px]">
                          <Select
                            disabled={
                              isPending || isLocked || !canManageWorkOrder
                            }
                            value={task.technician_id ?? "UNASSIGNED"}
                            onValueChange={(val) =>
                              handleAssignTechnician(task.id, val)
                            }
                          >
                            <SelectTrigger className="h-8 bg-white text-xs">
                              <SelectValue placeholder="Chọn KTV..." />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="UNASSIGNED">
                                -- Chưa phân công --
                              </SelectItem>
                              {activeTechs.map((k) => (
                                <SelectItem key={k.id} value={k.id}>
                                  {k.code} • {k.full_name}
                                </SelectItem>
                              ))}
                              {task.technician &&
                              !activeTechs.some(
                                (k) => k.id === task.technician?.id
                              ) ? (
                                <SelectItem value={task.technician.id}>
                                  {task.technician.code} •{" "}
                                  {task.technician.full_name} (Ngưng)
                                </SelectItem>
                              ) : null}
                            </SelectContent>
                          </Select>
                        </TableCell>

                        <TableCell className="whitespace-nowrap text-center">
                          <div
                            className="inline-flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5"
                            role="group"
                            aria-label="Tiến độ sửa chữa"
                          >
                            <button
                              type="button"
                              disabled={
                                isPending || isLocked || !canUpdateProgress
                              }
                              onClick={() =>
                                handleChangeTaskStatus(task.id, "pending")
                              }
                              className={cn(
                                "rounded-md px-2 py-1 text-[11px] font-medium transition-colors",
                                task.task_status === "pending"
                                  ? "bg-slate-700 text-white shadow-sm"
                                  : "text-slate-600 hover:text-slate-900"
                              )}
                            >
                              Chờ
                            </button>
                            <button
                              type="button"
                              disabled={
                                isPending || isLocked || !canUpdateProgress
                              }
                              onClick={() =>
                                handleChangeTaskStatus(task.id, "in_progress")
                              }
                              className={cn(
                                "rounded-md px-2 py-1 text-[11px] font-medium transition-colors",
                                task.task_status === "in_progress"
                                  ? "bg-blue-600 text-white shadow-sm"
                                  : "text-slate-600 hover:text-blue-700"
                              )}
                            >
                              Đang làm
                            </button>
                            <button
                              type="button"
                              disabled={
                                isPending || isLocked || !canUpdateProgress
                              }
                              onClick={() =>
                                handleChangeTaskStatus(task.id, "completed")
                              }
                              className={cn(
                                "rounded-md px-2 py-1 text-[11px] font-medium transition-colors",
                                task.task_status === "completed"
                                  ? "bg-emerald-600 text-white shadow-sm"
                                  : "text-slate-600 hover:text-emerald-700"
                              )}
                            >
                              Xong
                            </button>
                          </div>
                        </TableCell>

                        <TableCell className="whitespace-nowrap text-center">
                          {canQc && canManageQc ? (
                            <div
                              className="inline-flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5"
                              role="group"
                              aria-label="Kết quả kiểm tra chất lượng"
                            >
                              <button
                                type="button"
                                disabled={isPending}
                                onClick={() => handleQcPass(task)}
                                className={cn(
                                  "rounded-md px-2 py-1 text-[11px] font-medium transition-colors",
                                  task.qc_status === "passed"
                                    ? "bg-emerald-600 text-white shadow-sm"
                                    : "text-slate-600 hover:text-emerald-700"
                                )}
                              >
                                Đạt QC
                              </button>
                              <button
                                type="button"
                                disabled={isPending}
                                onClick={() => openQcFailModal(task)}
                                className={cn(
                                  "rounded-md px-2 py-1 text-[11px] font-medium transition-colors",
                                  task.qc_status === "failed"
                                    ? "bg-red-600 text-white shadow-sm"
                                    : "text-slate-600 hover:text-red-700"
                                )}
                              >
                                Làm lại
                              </button>
                            </div>
                          ) : (
                            <Badge variant={qcMeta.variant}>{qcMeta.label}</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Khối 3: Bàn giao xe */}
      {detail.status === "delivered" ? (
        <Card className="border-emerald-200 bg-emerald-50/50">
          <CardHeader className="p-4 pb-2 sm:p-5 sm:pb-2">
            <CardTitle className="flex items-center gap-2 text-base text-emerald-900">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              Xe đã được bàn giao cho khách hàng
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 p-4 pt-2 text-xs sm:grid-cols-3 sm:p-5 sm:pt-2">
            <div className="rounded-lg border border-emerald-200 bg-white px-3 py-2">
              <p className="text-[11px] text-muted-foreground">Người nhận xe</p>
              <p className="mt-0.5 font-semibold text-slate-900">
                {detail.handover_receiver_name ?? detail.customer.full_name}
              </p>
            </div>
            <div className="rounded-lg border border-emerald-200 bg-white px-3 py-2">
              <p className="text-[11px] text-muted-foreground">
                Thời điểm &amp; ODO bàn giao
              </p>
              <p className="mt-0.5 font-semibold tabular-nums text-slate-900">
                {detail.delivered_at ? formatDateTime(detail.delivered_at) : "—"} •{" "}
                {detail.handover_odometer_km !== null
                  ? `${formatNumber(detail.handover_odometer_km)} km`
                  : `${formatNumber(detail.odometer_km)} km`}
              </p>
            </div>
            <div className="rounded-lg border border-emerald-200 bg-white px-3 py-2">
              <p className="text-[11px] text-muted-foreground">
                Ghi chú bàn giao
              </p>
              <p className="mt-0.5 text-slate-700">
                {detail.handover_notes ?? "Không có ghi chú thêm."}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : tasks.length > 0 && detail.status !== "cancelled" ? (
        <Card
          className={cn(
            readyForHandover
              ? "border-emerald-200 bg-emerald-50/40"
              : "border-slate-200 bg-slate-50/50"
          )}
        >
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex items-start gap-3">
              <div
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                  readyForHandover
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-slate-200 text-slate-600"
                )}
              >
                <CarFront className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {readyForHandover
                    ? "Tất cả hạng mục đã đạt QC — Sẵn sàng bàn giao xe"
                    : "Điều kiện bàn giao xe"}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {readyForHandover
                    ? "Xác nhận người nhận, số km khi giao xe và dặn dò bảo dưỡng định kỳ cho khách."
                    : `Chưa thể bàn giao: còn ${stats.notDone} hạng mục chưa sửa xong và ${stats.waitingQc + stats.rework} hạng mục chưa đạt kiểm tra QC.`}
                </p>
              </div>
            </div>

            {canHandover ? (
              <Button
                type="button"
                disabled={isPending || !readyForHandover}
                onClick={openHandoverModal}
                className={cn(
                  "h-10 shrink-0 sm:h-9",
                  readyForHandover && "bg-emerald-600 hover:bg-emerald-700"
                )}
              >
                <UserCheck className="h-4 w-4" />
                Xác nhận bàn giao xe
              </Button>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {/* Dialog ghi lý do Không đạt QC (yêu cầu làm lại) */}
      <Dialog
        open={Boolean(qcModalTask)}
        onOpenChange={(open) => {
          if (!open) setQcModalTask(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Yêu cầu xử lý lại (Không đạt QC)</DialogTitle>
            <DialogDescription>
              Ghi rõ lỗi hoặc điểm chưa đạt để kỹ thuật viên khắc phục cho hạng mục{" "}
              <strong className="text-slate-800">
                {qcModalTask?.task_code} – {qcModalTask?.task_name}
              </strong>
              .
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            {qcError ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {qcError}
              </div>
            ) : null}
            <div className="space-y-1.5">
              <Label htmlFor="qc_fail_note">
                Nội dung lỗi cần làm lại <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="qc_fail_note"
                rows={3}
                value={qcFailNote}
                onChange={(e) => {
                  setQcFailNote(e.target.value);
                  if (qcError) setQcError(null);
                }}
                placeholder="VD: Phanh trước còn kêu rít nhẹ khi rà chậm, cần vệ sinh và bôi mỡ lại chốt trượt."
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setQcModalTask(null)}
            >
              Hủy
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isPending}
              onClick={handleConfirmQcFail}
            >
              {isPending ? "Đang lưu..." : "Chuyển Cần làm lại"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Xác nhận bàn giao xe */}
      <Dialog open={handoverOpen} onOpenChange={setHandoverOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Xác nhận bàn giao xe cho khách</DialogTitle>
            <DialogDescription>
              Biển số{" "}
              <strong className="text-slate-800">
                {detail.vehicle.license_plate}
              </strong>{" "}
              • Hồ sơ {detail.code}. Sau khi bàn giao, trạng thái hồ sơ sẽ chuyển sang{" "}
              <strong>Đã bàn giao</strong>.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={handoverForm.handleSubmit(onSubmitHandover)}
            className="space-y-4"
          >
            {handoverServerError ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {handoverServerError}
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="handover_receiver_name">
                  Người nhận xe <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="handover_receiver_name"
                  placeholder="Họ tên người đến nhận xe"
                  {...handoverForm.register("handover_receiver_name")}
                />
                {handoverForm.formState.errors.handover_receiver_name ? (
                  <p className="text-xs text-red-600">
                    {
                      handoverForm.formState.errors.handover_receiver_name
                        .message
                    }
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="handover_odometer_km">
                  Số km (ODO) khi giao <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="handover_odometer_km"
                  type="number"
                  min={0}
                  {...handoverForm.register("handover_odometer_km")}
                />
                {handoverForm.formState.errors.handover_odometer_km ? (
                  <p className="text-xs text-red-600">
                    {handoverForm.formState.errors.handover_odometer_km.message}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="handover_notes">
                Ghi chú bàn giao &amp; Dặn dò khách
              </Label>
              <Textarea
                id="handover_notes"
                rows={3}
                placeholder="VD: Đã chạy thử ổn định, hẹn khách kiểm tra lại phanh sau 1.000 km hoặc thay dầu kỳ 50.000 km."
                {...handoverForm.register("handover_notes")}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setHandoverOpen(false)}
              >
                Đóng
              </Button>
              <Button
                type="submit"
                disabled={isPending}
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                {isPending ? "Đang xác nhận..." : "Hoàn tất bàn giao xe"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
