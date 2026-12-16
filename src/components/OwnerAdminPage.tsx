import React, { useCallback, useEffect, useState } from 'react';
import {
  BellRing,
  Check,
  Clock,
  FileText,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import type {
  AdminOverviewData,
  ExamLanguage,
  PaymentOrder,
  PlanTier,
  UserProfile,
} from '../types/exam.ts';

interface OwnerAdminPageProps {
  lang: ExamLanguage;
  user: UserProfile;
  onUserUpdated: (user: UserProfile) => void;
  onOpenGenerator: () => void;
  onPendingCountChange?: (count: number) => void;
}

export const OwnerAdminPage: React.FC<OwnerAdminPageProps> = ({
  lang,
  user,
  onUserUpdated,
  onOpenGenerator,
  onPendingCountChange,
}) => {
  const isRtl = lang === 'ar';
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [notice, setNotice] = useState('');
  const [busyOrderId, setBusyOrderId] = useState<number | null>(null);
  const [busyUserId, setBusyUserId] = useState<number | null>(null);
  const [teacherSearch, setTeacherSearch] = useState('');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await authFetch('/api/admin/overview');
      const json = (await res.json()) as AdminOverviewData & { error?: string };
      if (!res.ok) {
        throw new Error(json.error || 'Failed to load owner console');
      }
      setData(json);
      onPendingCountChange?.(json.stats.pendingOrdersCount);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Load error');
    } finally {
      setLoading(false);
    }
  }, [onPendingCountChange]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleOrderAction = async (
    orderId: number,
    action: 'approve' | 'not-received' | 'reject',
  ) => {
    setBusyOrderId(orderId);
    setNotice('');
    setErrorMsg('');
    try {
      const res = await authFetch(`/api/admin/payments/${orderId}/${action}`, {
        method: 'POST',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Action failed');
      setNotice(
        action === 'approve'
          ? isRtl
            ? 'تم اعتماد التحويل وتفعيل باقة المشترك بنجاح.'
            : 'Transfer approved and teacher plan activated.'
          : action === 'not-received'
            ? isRtl
              ? 'تم إرسال تنبيه للمشترك بأن المبلغ لم يصل بعد.'
              : 'Order marked as transfer not received yet.'
            : isRtl
              ? 'تم رفض طلب الدفع.'
              : 'Payment order marked as rejected.',
      );
      await loadOverview();
      const meRes = await authFetch('/api/me');
      if (meRes.ok) {
        const meJson = await meRes.json();
        onUserUpdated(meJson.user);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleChangeTeacherPlan = async (
    targetUserId: number,
    plan: PlanTier,
  ) => {
    setBusyUserId(targetUserId);
    setNotice('');
    setErrorMsg('');
    try {
      const res = await authFetch(`/api/admin/users/${targetUserId}/plan`, {
        method: 'PATCH',
        body: JSON.stringify({ plan }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to update plan');
      if (targetUserId === user.id && json.user) {
        onUserUpdated(json.user);
      }
      setNotice(
        isRtl
          ? `تم تحديث باقة الحساب إلى ${plan.toUpperCase()} بنجاح.`
          : `Account plan updated to ${plan.toUpperCase()}.`,
      );
      await loadOverview();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Update error');
    } finally {
      setBusyUserId(null);
    }
  };

  const renderOrderStatus = (status: PaymentOrder['status']) => {
    if (status === 'PAID') {
      return (
        <span className="font-semibold text-emerald-700 dark:text-emerald-400">
          {isRtl ? 'تم الدفع والتفعيل' : 'PAID'}
        </span>
      );
    }
    if (status === 'NOT_RECEIVED') {
      return (
        <span className="font-semibold text-amber-700 dark:text-amber-400">
          {isRtl ? 'لم تصل الفلوس بعد' : 'NOT RECEIVED'}
        </span>
      );
    }
    if (status === 'FAILED' || status === 'EXPIRED') {
      return (
        <span className="font-semibold text-red-600 dark:text-red-400">
          {isRtl ? 'مرفوض' : 'REJECTED'}
        </span>
      );
    }
    return (
      <span className="font-semibold text-violet-700 dark:text-violet-400">
        {isRtl ? 'طلب جديد (قيد المراجعة)' : 'PENDING'}
      </span>
    );
  };

  if (loading && !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-24 rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 rounded-xl bg-slate-200 dark:bg-slate-800"
            />
          ))}
        </div>
        <div className="h-64 rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  const pendingOrders = (data?.orders ?? []).filter(
    (o) => o.status === 'PENDING',
  );
  const vodafoneCashNumber = data?.paymentConfig.vodafoneCashNumber || '01062614132';

  const filteredUsers = (data?.users ?? []).filter((u) => {
    const q = teacherSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.email.toLowerCase().includes(q) ||
      u.displayName.toLowerCase().includes(q) ||
      (u.schoolName || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-8">
      {/* Owner Identity Header */}
      <div className="border border-violet-200 dark:border-violet-900/60 bg-white dark:bg-slate-900 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700 dark:text-violet-400">
            <ShieldCheck className="w-4 h-4" />
            <span>
              {isRtl ? 'صلاحية مالك المنصة' : 'Platform Owner Console'}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {isRtl
              ? `إدارة المنصة والاشتراكات — ${user.displayName}`
              : `Owner Management — ${user.displayName}`}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
            {user.email} · {isRtl ? 'رقم فودافون كاش المعتمد:' : 'Vodafone Cash:'}{' '}
            {vodafoneCashNumber}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadOverview}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{isRtl ? 'تحديث البيانات' : 'Refresh'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenGenerator}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-violet-700 hover:bg-violet-800 rounded-lg cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isRtl ? 'إنشاء امتحان (غير محدود)' : 'Create Exam (Unlimited)'}</span>
          </button>
        </div>
      </div>

      {/* Live In-Platform Incoming Vodafone Cash Notifications */}
      {pendingOrders.length > 0 && (
        <div className="border-2 border-red-300 dark:border-red-800 bg-red-50/70 dark:bg-red-950/20 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-red-800 dark:text-red-300">
            <BellRing className="w-4 h-4" />
            <span>
              {isRtl
                ? `رسائل وطلبات فودافون كاش جديدة (${pendingOrders.length}) بانتظار قرارك:`
                : `New Vodafone Cash Requests (${pendingOrders.length}) awaiting review:`}
            </span>
          </div>
          <div className="space-y-2">
            {pendingOrders.map((ord) => (
              <div
                key={ord.id}
                className="bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/60 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="font-semibold text-slate-900 dark:text-white">
                    {isRtl
                      ? `تحويل فودافون كاش من الرقم (${ord.customerMobile}) — ${ord.amountEgp} ج.م لباقة ${ord.plan.toUpperCase()}`
                      : `Vodafone Cash from ${ord.customerMobile} — ${ord.amountEgp} EGP (${ord.plan.toUpperCase()})`}
                  </div>
                  <div className="text-slate-500">
                    {ord.userName} ({ord.userEmail})
                    {ord.fawryRefNumber
                      ? ` · ${isRtl ? 'مرجع العملية:' : 'Ref:'} ${ord.fawryRefNumber}`
                      : ''}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busyOrderId === ord.id}
                    onClick={() => handleOrderAction(ord.id, 'approve')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-semibold cursor-pointer disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{isRtl ? 'قبول وتفعيل الباقة' : 'Approve'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyOrderId === ord.id}
                    onClick={() => handleOrderAction(ord.id, 'not-received')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-amber-400 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30 font-semibold cursor-pointer disabled:opacity-50"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>{isRtl ? 'لم تصل الفلوس بعد' : 'Not Received Yet'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyOrderId === ord.id}
                    onClick={() => handleOrderAction(ord.id, 'reject')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-red-300 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 font-semibold cursor-pointer disabled:opacity-50"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>{isRtl ? 'رفض' : 'Reject'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {notice && (
        <div className="rounded-lg border border-violet-200 dark:border-violet-800 bg-violet-50 dark:bg-violet-950/30 px-4 py-3 text-sm text-violet-900 dark:text-violet-200">
          {notice}
        </div>
      )}

      {errorMsg && (
        <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {/* 4-Column Platform KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{isRtl ? 'المعلمون المسجلون' : 'Registered Teachers'}</span>
            <Users className="w-4 h-4 text-violet-600" />
          </div>
          <div className="mt-2 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            {data?.stats.totalUsers ?? 0}
          </div>
        </div>

        <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{isRtl ? 'إجمالي الامتحانات بالمنصة' : 'Platform Exams'}</span>
            <FileText className="w-4 h-4 text-violet-600" />
          </div>
          <div className="mt-2 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            {data?.stats.totalExams ?? 0}
          </div>
        </div>

        <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{isRtl ? 'طلبات فودافون كاش المعلّقة' : 'Pending Requests'}</span>
            <Smartphone className="w-4 h-4 text-red-600" />
          </div>
          <div className="mt-2 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            {data?.stats.pendingOrdersCount ?? 0}
          </div>
        </div>

        <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{isRtl ? 'إجمالي الإيرادات' : 'Total Revenue'}</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            {data?.stats.totalRevenueEgp ?? 0}{' '}
            <span className="text-xs font-normal text-slate-500">
              {isRtl ? 'ج.م' : 'EGP'}
            </span>
          </div>
        </div>
      </div>

      {/* All Vodafone Cash Orders Table */}
      <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {isRtl
              ? `سجل طلبات فودافون كاش (${vodafoneCashNumber})`
              : `Vodafone Cash Payment Orders (${vodafoneCashNumber})`}
          </h2>
          <span className="text-xs font-mono-num text-slate-500">
            {(data?.orders ?? []).length} {isRtl ? 'طلب' : 'orders'}
          </span>
        </div>

        {(data?.orders ?? []).length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
            {isRtl
              ? 'لا توجد طلبات دفع مسجلة من المعلمين حتى الآن.'
              : 'No payment orders submitted yet.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <tr>
                  <th className="py-2 text-start">{isRtl ? 'المعلم' : 'Teacher'}</th>
                  <th className="py-2 text-start">{isRtl ? 'الباقة' : 'Plan'}</th>
                  <th className="py-2 text-start">
                    {isRtl ? 'الرقم المحوّل منه / المرجع' : 'Sender Mobile / Ref'}
                  </th>
                  <th className="py-2 text-start">{isRtl ? 'الحالة' : 'Status'}</th>
                  <th className="py-2 text-end">{isRtl ? 'الإجراء' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(data?.orders ?? []).map((ord) => (
                  <tr key={ord.id}>
                    <td className="py-3">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {ord.userName}
                      </div>
                      <div className="text-[11px] text-slate-500">{ord.userEmail}</div>
                    </td>
                    <td className="py-3 uppercase font-semibold">
                      {ord.plan} · {ord.amountEgp} {isRtl ? 'ج.م' : 'EGP'}
                    </td>
                    <td className="py-3 font-mono-num">
                      <div>{ord.customerMobile}</div>
                      {ord.fawryRefNumber && (
                        <div className="text-[11px] text-slate-500">
                          {ord.fawryRefNumber}
                        </div>
                      )}
                    </td>
                    <td className="py-3">{renderOrderStatus(ord.status)}</td>
                    <td className="py-3 text-end">
                      {(ord.status === 'PENDING' ||
                        ord.status === 'NOT_RECEIVED') && (
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={busyOrderId === ord.id}
                            onClick={() => handleOrderAction(ord.id, 'approve')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer disabled:opacity-50"
                          >
                            {busyOrderId === ord.id ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Check className="w-3 h-3" />
                            )}
                            <span>{isRtl ? 'قبول وتفعيل' : 'Approve'}</span>
                          </button>
                          {ord.status !== 'NOT_RECEIVED' && (
                            <button
                              type="button"
                              disabled={busyOrderId === ord.id}
                              onClick={() =>
                                handleOrderAction(ord.id, 'not-received')
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-amber-400 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30 cursor-pointer disabled:opacity-50"
                            >
                              <Clock className="w-3 h-3" />
                              <span>
                                {isRtl ? 'لم تصل الفلوس' : 'Not Received'}
                              </span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busyOrderId === ord.id}
                            onClick={() => handleOrderAction(ord.id, 'reject')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-300 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer disabled:opacity-50"
                          >
                            <XCircle className="w-3 h-3" />
                            <span>{isRtl ? 'رفض' : 'Reject'}</span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Registered Teachers & Subscription Control */}
      <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {isRtl
              ? 'حسابات المعلمين وإدارة الباقات'
              : 'Registered Educators & Plan Controls'}
          </h2>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              value={teacherSearch}
              onChange={(e) => setTeacherSearch(e.target.value)}
              placeholder={
                isRtl ? 'بحث بالاسم أو البريد...' : 'Search name or email...'
              }
              className="w-full ps-8 pe-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <tr>
                <th className="py-2 text-start">{isRtl ? 'المعلم' : 'Educator'}</th>
                <th className="py-2 text-start">{isRtl ? 'المدرسة' : 'School'}</th>
                <th className="py-2 text-start">{isRtl ? 'الاستهلاك' : 'Usage'}</th>
                <th className="py-2 text-end">
                  {isRtl ? 'تعيين الباقة' : 'Assign Plan'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredUsers.map((u) => (
                <tr key={u.id}>
                  <td className="py-3">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {u.displayName}{' '}
                      {u.email.toLowerCase() === user.email.toLowerCase() && (
                        <span className="text-[11px] font-semibold text-violet-700 dark:text-violet-400">
                          ({isRtl ? 'المالك' : 'Owner'})
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500">{u.email}</div>
                  </td>
                  <td className="py-3 text-slate-600 dark:text-slate-300">
                    {u.schoolName || '—'}
                  </td>
                  <td className="py-3 font-mono-num">
                    {u.examsGeneratedThisMonth} / {u.monthlyLimit}
                  </td>
                  <td className="py-3 text-end">
                    <select
                      aria-label={`Plan for ${u.email}`}
                      disabled={busyUserId === u.id}
                      value={u.plan}
                      onChange={(e) =>
                        handleChangeTeacherPlan(u.id, e.target.value as PlanTier)
                      }
                      className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs font-semibold uppercase cursor-pointer"
                    >
                      <option value="free">FREE (0 EGP)</option>
                      <option value="pro">PRO (200 EGP)</option>
                      <option value="school">SCHOOL (600 EGP)</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
