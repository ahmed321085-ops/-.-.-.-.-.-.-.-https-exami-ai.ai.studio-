import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Upload,
  XCircle,
} from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import { t } from '../i18n/translations.ts';
import type {
  ExamLanguage,
  PaymentOrder,
  PlanTier,
  UserProfile,
} from '../types/exam.ts';

interface PricingPageProps {
  lang: ExamLanguage;
  user: UserProfile;
  onUserUpdated: (user: UserProfile) => void;
}

export const PricingPage: React.FC<PricingPageProps> = ({
  lang,
  user,
  onUserUpdated,
}) => {
  const isRtl = lang === 'ar';
  const [vodafoneCashNumber, setVodafoneCashNumber] = useState('01062614132');
  const [orders, setOrders] = useState<PaymentOrder[]>([]);
  const [adminOrders, setAdminOrders] = useState<PaymentOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const [checkoutPlan, setCheckoutPlan] = useState<'pro' | 'school' | null>(
    null,
  );
  const [customerMobile, setCustomerMobile] = useState('');
  const [transactionRef, setTransactionRef] = useState('');
  const [notes, setNotes] = useState('');
  const [copiedKey, setCopiedKey] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [adminBusyId, setAdminBusyId] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadBillingData = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const [cfgRes, ordRes] = await Promise.all([
        authFetch('/api/payments/config'),
        authFetch('/api/payments/orders'),
      ]);
      if (cfgRes.ok) {
        const cfg = await cfgRes.json();
        setVodafoneCashNumber(cfg.vodafoneCashNumber || '01062614132');
      }
      if (ordRes.ok) {
        const ordData = await ordRes.json();
        setOrders(ordData.orders || []);
      }
      if (user.isAdmin) {
        const admRes = await authFetch('/api/admin/payments');
        if (admRes.ok) {
          const admData = await admRes.json();
          setAdminOrders(admData.orders || []);
        }
      }
    } finally {
      setLoadingOrders(false);
    }
  }, [user.isAdmin]);

  useEffect(() => {
    loadBillingData();
  }, [loadBillingData]);

  const handleCopy = (key: string, val: string) => {
    navigator.clipboard?.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1800);
  };

  const handleDowngradeFree = async () => {
    setSubmitting(true);
    setMessage('');
    setErrorMsg('');
    try {
      const res = await authFetch('/api/subscription', {
        method: 'POST',
        body: JSON.stringify({ plan: 'free' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to switch plan');
      onUserUpdated(data.user);
      setCheckoutPlan(null);
      setMessage(
        isRtl ? 'تم العودة إلى الباقة المجانية.' : 'Switched to Free plan.',
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitVodafoneCash = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutPlan) return;
    setSubmitting(true);
    setMessage('');
    setErrorMsg('');
    try {
      const res = await authFetch('/api/payments/vodafone-cash', {
        method: 'POST',
        body: JSON.stringify({
          plan: checkoutPlan,
          customerMobile,
          transactionRef,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Payment submission failed');

      setMessage(
        isRtl
          ? `تم إرسال طلب الدفع عبر فودافون كاش من رقمك (${customerMobile}) إلى الإدارة بنجاح، وسيتم تفعيل الباقة فور تأكيد استلام التحويل.`
          : `Vodafone Cash transfer request from ${customerMobile} has been sent to the platform owner for verification.`,
      );
      setCheckoutPlan(null);
      setTransactionRef('');
      setNotes('');
      await loadBillingData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Payment error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminAction = async (
    orderId: number,
    action: 'approve' | 'not-received' | 'reject',
  ) => {
    setAdminBusyId(orderId);
    try {
      const res = await authFetch(`/api/admin/payments/${orderId}/${action}`, {
        method: 'POST',
      });
      if (res.ok) {
        await loadBillingData();
        const meRes = await authFetch('/api/me');
        if (meRes.ok) {
          const meData = await meRes.json();
          onUserUpdated(meData.user);
        }
      }
    } finally {
      setAdminBusyId(null);
    }
  };

  const renderStatusLabel = (status: PaymentOrder['status']) => {
    if (status === 'PAID') {
      return (
        <span className="font-semibold text-emerald-700 dark:text-emerald-400">
          {isRtl ? 'تم الدفع والتفعيل' : 'Paid & Active'}
        </span>
      );
    }
    if (status === 'NOT_RECEIVED') {
      return (
        <span className="font-semibold text-amber-700 dark:text-amber-400">
          {isRtl
            ? `لم تصل الفلوس بعد — راجع التحويل إلى ${vodafoneCashNumber}`
            : `Not Received Yet — Verify transfer to ${vodafoneCashNumber}`}
        </span>
      );
    }
    if (status === 'FAILED' || status === 'EXPIRED') {
      return (
        <span className="font-semibold text-red-600 dark:text-red-400">
          {isRtl ? 'مرفوض' : 'Rejected'}
        </span>
      );
    }
    return (
      <span className="font-semibold text-violet-700 dark:text-violet-400">
        {isRtl ? 'قيد المراجعة' : 'Pending Review'}
      </span>
    );
  };

  const plans: Array<{
    id: PlanTier;
    title: string;
    price: string;
    egp: number;
    limit: string;
    features: string[];
  }> = [
    {
      id: 'free',
      title: isRtl ? 'الباقة المجانية (Free)' : 'Free Plan',
      price: isRtl ? '0 ج.م / شهريًا' : '0 EGP / mo',
      egp: 0,
      limit: isRtl ? '5 امتحانات شهريًا' : '5 exams / month',
      features: isRtl
        ? ['توليد أسئلة بالذكاء الاصطناعي', 'معاينة وطباعة A4', 'تصدير نموذج الإجابة']
        : ['AI exam generation', 'A4 print studio', 'Separate answer keys'],
    },
    {
      id: 'pro',
      title: isRtl ? 'المعلم المحترف (Pro)' : 'Pro Educator',
      price: isRtl ? '200 ج.م / شهريًا' : '200 EGP / mo',
      egp: 200,
      limit: isRtl ? '150 امتحانًا شهريًا' : '150 exams / month',
      features: isRtl
        ? ['توليد نماذج A / B / C', 'قارئ المنهج الذكي', 'تصدير Word (.docx) مع العلامة المائية']
        : ['A / B / C exam variations', 'Smart Curriculum Reader', 'Word (.docx) + Watermark'],
    },
    {
      id: 'school',
      title: isRtl ? 'باقة المدارس (School)' : 'School License',
      price: isRtl ? '600 ج.م / شهريًا' : '600 EGP / mo',
      egp: 600,
      limit: isRtl ? '1,000 امتحان شهريًا' : '1,000 exams / month',
      features: isRtl
        ? ['هوية المدرسة والشعار الموحد', 'سعة مكتبة ملفات عالية', 'أولوية قصوى']
        : ['Unified school branding', 'Expanded file library', 'Priority curriculum parsing'],
    },
  ];

  return (
    <div className="space-y-8 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {t(lang).menuPricing}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {isRtl
            ? `باقتك الحالية: ${user.plan.toUpperCase()} · الدفع عبر فودافون كاش على رقم ${vodafoneCashNumber}.`
            : `Current plan: ${user.plan.toUpperCase()} · Pay via Vodafone Cash to ${vodafoneCashNumber}.`}
        </p>
      </div>

      {message && (
        <div className="rounded-lg border border-violet-200 dark:border-violet-800 bg-violet-50 dark:bg-violet-950/30 px-4 py-3 text-sm text-violet-900 dark:text-violet-200">
          {message}
        </div>
      )}

      {errorMsg && (
        <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((p) => {
          const isCurrent = user.plan === p.id;
          return (
            <div
              key={p.id}
              className={`rounded-xl border p-6 flex flex-col justify-between ${
                isCurrent
                  ? 'border-violet-600 bg-white dark:bg-slate-900'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60'
              }`}
            >
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {p.title}
                </h2>
                <div className="mt-3 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
                  {p.price}
                </div>
                <div className="mt-1 text-xs font-mono-num text-violet-700 dark:text-violet-400">
                  {p.limit}
                </div>
                <ul className="mt-5 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-violet-600 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {p.id === 'free' ? (
                <button
                  type="button"
                  disabled={isCurrent || submitting}
                  onClick={handleDowngradeFree}
                  className={`mt-6 w-full py-2.5 px-4 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 cursor-default'
                      : 'bg-slate-800 hover:bg-slate-700 text-white'
                  }`}
                >
                  {isCurrent
                    ? isRtl
                      ? 'الباقة الحالية'
                      : 'Current Plan'
                    : isRtl
                      ? 'التحويل للمجانية'
                      : 'Switch to Free'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isCurrent}
                  onClick={() => setCheckoutPlan(p.id as 'pro' | 'school')}
                  className={`mt-6 w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 cursor-default'
                      : 'bg-violet-700 hover:bg-violet-800 text-white'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>
                    {isCurrent
                      ? isRtl
                        ? 'الباقة الحالية'
                        : 'Current Plan'
                      : isRtl
                        ? `اشترك عبر فودافون كاش (${p.egp} ج.م)`
                        : `Pay via Vodafone Cash (${p.egp} EGP)`}
                  </span>
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Vodafone Cash Checkout Form */}
      {checkoutPlan && (
        <form
          onSubmit={handleSubmitVodafoneCash}
          className="border border-red-300 dark:border-red-900/70 bg-white dark:bg-slate-900 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Smartphone className="w-5 h-5 text-red-600" />
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {isRtl
                    ? `الدفع عبر فودافون كاش — باقة ${checkoutPlan.toUpperCase()}`
                    : `Vodafone Cash Checkout — ${checkoutPlan.toUpperCase()} Plan`}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                  {isRtl
                    ? `المبلغ المطلوب تحويله: ${checkoutPlan === 'pro' ? 200 : 600} جنيه مصري`
                    : `Transfer exact amount: ${checkoutPlan === 'pro' ? 200 : 600} EGP`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCheckoutPlan(null)}
              className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              {isRtl ? 'إلغاء' : 'Cancel'}
            </button>
          </div>

          <div className="space-y-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {isRtl
                    ? 'حوّل المبلغ إلى رقم فودافون كاش التالي:'
                    : 'Transfer exact amount to Vodafone Cash:'}
                </div>
                <div className="mt-0.5 font-mono-num text-xl font-bold text-red-600 dark:text-red-400">
                  {vodafoneCashNumber}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('vfNum', vodafoneCashNumber)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>
                  {copiedKey === 'vfNum'
                    ? isRtl
                      ? 'تم النسخ'
                      : 'Copied'
                    : isRtl
                      ? 'نسخ الرقم'
                      : 'Copy'}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  {isRtl
                    ? 'الرقم الذي تم التحويل منه *'
                    : 'Sender Vodafone Cash Number *'}
                </label>
                <input
                  type="tel"
                  required
                  placeholder="010xxxxxxxx"
                  value={customerMobile}
                  onChange={(e) => setCustomerMobile(e.target.value)}
                  className="w-full font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  {isRtl
                    ? 'رقم مرجع العملية / ملاحظة (اختياري)'
                    : 'Transaction Reference / Note (Optional)'}
                </label>
                <input
                  type="text"
                  value={transactionRef}
                  onChange={(e) => setTransactionRef(e.target.value)}
                  placeholder={isRtl ? 'مثال: رقم العملية في الرسالة' : 'Operation ID'}
                  className="w-full font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-violet-700 hover:bg-violet-800 rounded-lg cursor-pointer disabled:opacity-50"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              {isRtl
                ? 'إرسال طلب التحويل للمراجعة والتفعيل'
                : 'Submit Vodafone Cash Transfer'}
            </span>
          </button>
        </form>
      )}

      {/* User Payment Orders History */}
      <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {isRtl ? 'سجل طلبات فودافون كاش' : 'My Vodafone Cash Orders'}
          </h2>
          <button
            type="button"
            onClick={loadBillingData}
            className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{isRtl ? 'تحديث' : 'Refresh'}</span>
          </button>
        </div>

        {loadingOrders ? (
          <div className="text-xs text-slate-500">
            {isRtl ? 'جارٍ التحميل...' : 'Loading...'}
          </div>
        ) : orders.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isRtl
              ? 'لا توجد عمليات دفع مسجلة حتى الآن.'
              : 'No payment orders recorded yet.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <tr>
                  <th className="py-2 text-start">{isRtl ? 'الباقة' : 'Plan'}</th>
                  <th className="py-2 text-start">{isRtl ? 'المبلغ' : 'Amount'}</th>
                  <th className="py-2 text-start">
                    {isRtl ? 'الرقم المحوّل منه / المرجع' : 'Sender Mobile / Ref'}
                  </th>
                  <th className="py-2 text-start">{isRtl ? 'الحالة' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {orders.map((ord) => (
                  <tr key={ord.id}>
                    <td className="py-2.5 uppercase font-semibold">{ord.plan}</td>
                    <td className="py-2.5 font-mono-num">
                      {ord.amountEgp} {isRtl ? 'ج.م' : 'EGP'}
                    </td>
                    <td className="py-2.5 font-mono-num">
                      <div>{ord.customerMobile}</div>
                      {ord.fawryRefNumber && (
                        <div className="text-[11px] text-slate-500">
                          {ord.fawryRefNumber}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5">{renderStatusLabel(ord.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick Admin Approvals if Owner visits Pricing Page */}
      {user.isAdmin && adminOrders.length > 0 && (
        <div className="border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-violet-600" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {isRtl
                ? 'طلبات فودافون كاش الواردة (اعتماد المالك)'
                : 'Incoming Vodafone Cash Requests (Owner)'}
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <tr>
                  <th className="py-2 text-start">{isRtl ? 'المعلم' : 'Teacher'}</th>
                  <th className="py-2 text-start">{isRtl ? 'الباقة' : 'Plan'}</th>
                  <th className="py-2 text-start">
                    {isRtl ? 'الرقم المحوّل منه' : 'Sender Number'}
                  </th>
                  <th className="py-2 text-start">{isRtl ? 'الحالة' : 'Status'}</th>
                  <th className="py-2 text-end">{isRtl ? 'إجراء' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {adminOrders.map((ord) => (
                  <tr key={ord.id}>
                    <td className="py-2.5">
                      <div className="font-semibold">{ord.userName}</div>
                      <div className="text-[11px] text-slate-500">
                        {ord.userEmail}
                      </div>
                    </td>
                    <td className="py-2.5 uppercase font-semibold">
                      {ord.plan} ({ord.amountEgp} {isRtl ? 'ج.م' : 'EGP'})
                    </td>
                    <td className="py-2.5 font-mono-num">
                      <div>{ord.customerMobile}</div>
                      {ord.fawryRefNumber && (
                        <div className="text-[11px] text-slate-500">
                          {ord.fawryRefNumber}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5">{renderStatusLabel(ord.status)}</td>
                    <td className="py-2.5 text-end">
                      {(ord.status === 'PENDING' ||
                        ord.status === 'NOT_RECEIVED') && (
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={adminBusyId === ord.id}
                            onClick={() => handleAdminAction(ord.id, 'approve')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer"
                          >
                            <Check className="w-3 h-3" />
                            <span>{isRtl ? 'تفعيل' : 'Approve'}</span>
                          </button>
                          {ord.status !== 'NOT_RECEIVED' && (
                            <button
                              type="button"
                              disabled={adminBusyId === ord.id}
                              onClick={() =>
                                handleAdminAction(ord.id, 'not-received')
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-amber-400 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 cursor-pointer"
                            >
                              <Clock className="w-3 h-3" />
                              <span>
                                {isRtl ? 'لم تصل الفلوس' : 'Not Received'}
                              </span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={adminBusyId === ord.id}
                            onClick={() => handleAdminAction(ord.id, 'reject')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-300 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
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
        </div>
      )}
    </div>
  );
};

interface UserSettingsPageProps {
  lang: ExamLanguage;
  theme: 'light' | 'dark';
  user: UserProfile;
  onUserUpdated: (user: UserProfile) => void;
  onChangeLang: (lang: ExamLanguage) => void;
  onChangeTheme: (theme: 'light' | 'dark') => void;
}

export const UserSettingsPage: React.FC<UserSettingsPageProps> = ({
  lang,
  theme,
  user,
  onUserUpdated,
  onChangeLang,
  onChangeTheme,
}) => {
  const isRtl = lang === 'ar';
  const [displayName, setDisplayName] = useState(user.displayName);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || '');
  const [schoolName, setSchoolName] = useState(user.schoolName);
  const [schoolLogo, setSchoolLogo] = useState(user.schoolLogo);
  const [watermarkLogo, setWatermarkLogo] = useState(user.watermarkLogo || '');
  const [defaultSubject, setDefaultSubject] = useState(user.defaultSubject);
  const [defaultGrade, setDefaultGrade] = useState(user.defaultGrade);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  const handleImagePick = (
    setter: (val: string) => void,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setter(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice('');
    try {
      const res = await authFetch('/api/me', {
        method: 'PATCH',
        body: JSON.stringify({
          displayName,
          avatarUrl,
          schoolName,
          schoolLogo,
          watermarkLogo,
          defaultSubject,
          defaultGrade,
          preferredLang: lang,
          preferredTheme: theme,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Save failed');
      onUserUpdated(data.user);
      setSavedNotice(
        isRtl ? 'تم حفظ الإعدادات بنجاح' : 'Settings saved successfully',
      );
    } catch (err) {
      setSavedNotice(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {t(lang).menuSettings}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {isRtl
            ? 'إعدادات الصورة الشخصية للمعلم، شعار المدرسة، والعلامة المائية لأوراق الامتحان.'
            : 'Teacher avatar, school header logo, and exam paper watermark settings.'}
        </p>
      </div>

      <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-6 space-y-6">
        {/* Profile Avatar Picker */}
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
            {isRtl
              ? 'الصورة الشخصية (تظهر بجانب الاسم بالأعلى)'
              : 'Profile Photo (Displayed next to your name)'}
          </label>
          <div className="flex items-center gap-4">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <div className="w-16 h-16 rounded-xl bg-slate-900 dark:bg-violet-600 text-white font-bold text-lg flex items-center justify-center uppercase">
                {(displayName || user.email || 'T').slice(0, 2)}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-lg cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">
                <Upload className="w-3.5 h-3.5" />
                <span>{isRtl ? 'تغيير الصورة' : 'Change Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImagePick(setAvatarUrl, e)}
                  className="hidden"
                />
              </label>
              {avatarUrl && (
                <button
                  type="button"
                  onClick={() => setAvatarUrl('')}
                  className="text-xs text-red-600 hover:underline cursor-pointer"
                >
                  {isRtl ? 'استخدام الحروف فقط' : 'Use Initials'}
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              {isRtl ? 'اسم المعلم' : 'Teacher Name'}
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              {isRtl ? 'اسم المدرسة / الأكاديمية' : 'School / Academy Name'}
            </label>
            <input
              type="text"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              {isRtl ? 'المادة الافتراضية' : 'Default Subject'}
            </label>
            <input
              type="text"
              value={defaultSubject}
              onChange={(e) => setDefaultSubject(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              {isRtl ? 'الصف الافتراضي' : 'Default Grade'}
            </label>
            <input
              type="text"
              value={defaultGrade}
              onChange={(e) => setDefaultGrade(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        {/* School Header Logo & Teacher Watermark Logo */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
              {isRtl ? 'شعار الترويسة (أعلى الورقة)' : 'Header Logo (Top of Exam)'}
            </label>
            <div className="flex items-center gap-3">
              {schoolLogo ? (
                <img
                  src={schoolLogo}
                  alt="School Logo"
                  className="w-14 h-14 rounded-lg object-contain border border-slate-200 dark:border-slate-700 bg-white p-1"
                />
              ) : (
                <div className="w-14 h-14 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center text-[11px] text-slate-400">
                  Logo
                </div>
              )}
              <div className="space-y-1">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-lg cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isRtl ? 'رفع الشعار' : 'Upload Logo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImagePick(setSchoolLogo, e)}
                    className="hidden"
                  />
                </label>
                {schoolLogo && (
                  <button
                    type="button"
                    onClick={() => setSchoolLogo('')}
                    className="block text-xs text-red-600 hover:underline cursor-pointer"
                  >
                    {isRtl ? 'إزالة' : 'Remove'}
                  </button>
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
              {isRtl
                ? 'لوجو المعلم كعلامة مائية (Watermark)'
                : 'Teacher Watermark Logo'}
            </label>
            <div className="flex items-center gap-3">
              {watermarkLogo ? (
                <img
                  src={watermarkLogo}
                  alt="Watermark Logo"
                  className="w-14 h-14 rounded-lg object-contain border border-slate-200 dark:border-slate-700 bg-white p-1"
                />
              ) : (
                <div className="w-14 h-14 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center text-[11px] text-slate-400">
                  Mark
                </div>
              )}
              <div className="space-y-1">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-lg cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isRtl ? 'رفع العلامة المائية' : 'Upload Watermark'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImagePick(setWatermarkLogo, e)}
                    className="hidden"
                  />
                </label>
                {watermarkLogo && (
                  <button
                    type="button"
                    onClick={() => setWatermarkLogo('')}
                    className="block text-xs text-red-600 hover:underline cursor-pointer"
                  >
                    {isRtl ? 'إزالة' : 'Remove'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Interface Language & Theme */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              {isRtl ? 'لغة الواجهة' : 'Interface Language'}
            </label>
            <select
              value={lang}
              onChange={(e) => onChangeLang(e.target.value as ExamLanguage)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm"
            >
              <option value="ar">العربية (RTL)</option>
              <option value="en">English (LTR)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              {isRtl ? 'المظهر' : 'Appearance'}
            </label>
            <select
              value={theme}
              onChange={(e) => onChangeTheme(e.target.value as 'light' | 'dark')}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm"
            >
              <option value="light">{isRtl ? 'الوضع النهاري' : 'Light Mode'}</option>
              <option value="dark">{isRtl ? 'الوضع الداكن' : 'Dark Mode'}</option>
            </select>
          </div>
        </div>
      </div>

      {savedNotice && (
        <div className="text-sm text-violet-700 dark:text-violet-400">
          {savedNotice}
        </div>
      )}

      <button
        type="submit"
        disabled={saving}
        className="px-6 py-2.5 text-sm font-semibold text-white bg-violet-700 hover:bg-violet-800 rounded-lg cursor-pointer disabled:opacity-60"
      >
        {saving ? (isRtl ? 'جارٍ الحفظ...' : 'Saving...') : t(lang).saveChanges}
      </button>
    </form>
  );
};
