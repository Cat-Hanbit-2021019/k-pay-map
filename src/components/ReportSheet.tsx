'use client';

import { useState, type MouseEvent } from 'react';
import { motion, type PanInfo } from 'framer-motion';
import {
  MapPin,
  X,
  CreditCard,
  ChevronLeft,
  Sparkles,
  CheckCircle2,
  Navigation,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useUserStore } from '@/store/useUserStore';
import { useLangStore } from '@/store/useLangStore';
import { TRANSLATIONS } from '@/lib/i18n';

export interface StoreItem {
  id: string;
  name: string;
  name_en?: string | null;
  category?: string | null;
  address: string | null;
  is_popup: boolean;
  popup_end_date: string | null;
  status_color: 'green' | 'yellow' | 'red' | 'gray';
  lat: number;
  lng: number;
}

export interface PaymentMethod {
  id: number;
  code: string;
  display_name: string;
}

interface ReportSheetProps {
  store: StoreItem;
  paymentMethods: PaymentMethod[];
  userCoords: { lat: number; lng: number } | null;
  onClose: () => void;
  onReportSuccess: (
    storeId: string,
    newColor: 'green' | 'yellow' | 'red',
    newExp: number,
    newLevel: number
  ) => void;
}

const BADGE_CLASS = {
  green: 'bg-emerald-100 text-emerald-700',
  yellow: 'bg-amber-100 text-amber-700',
  red: 'bg-rose-100 text-rose-700',
  gray: 'bg-stone-200 text-stone-600',
} as const;

const METHOD_ICON: Record<string, string> = {
  VISA: '💳',
  MASTERCARD: '🟠',
  APPLE_PAY: '🍎',
  AMEX: '🔷',
  UNIONPAY: '🔴',
  ALIPAY: '💙',
};

function getDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function ReportSheet({
  store,
  paymentMethods,
  userCoords,
  onClose,
  onReportSuccess,
}: ReportSheetProps) {
  const { user, initUser } = useUserStore();
  const lang = useLangStore((state) => state.lang);
  const t = TRANSLATIONS[lang];

  const [step, setStep] = useState<'info' | 'method' | 'result' | 'done'>('info');
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(null);
  const [isPopup, setIsPopup] = useState(store.is_popup);
  const [bypassGps, setBypassGps] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [rewardInfo, setRewardInfo] = useState<{ exp: number; level: number } | null>(
    null
  );

  const badgeClass = BADGE_CLASS[store.status_color] ?? BADGE_CLASS.gray;
  const badgeLabel = t.statusBadge[store.status_color] ?? t.statusBadge.gray;

  // 외국어 모드에서 영문명이 있으면 우선 표시하고 한글명 병기
  const primaryTitle = lang !== 'ko' && store.name_en ? store.name_en : store.name;
  const secondaryKoreanName =
    lang !== 'ko' && store.name_en && store.name_en !== store.name
      ? store.name
      : null;

  const distanceMeters = userCoords
    ? Math.round(getDistanceMeters(userCoords.lat, userCoords.lng, store.lat, store.lng))
    : null;

  const isWithin50m =
    bypassGps || (distanceMeters !== null && distanceMeters <= 50);

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 80 || info.velocity.y > 400) {
      onClose();
    }
  };

  const handleStartReport = () => {
    setSubmitError(null);
    setStep('method');
  };

  const handleMethodClick = (e: MouseEvent<HTMLButtonElement>) => {
    const id = Number(e.currentTarget.dataset.methodId);
    const found = paymentMethods.find((m) => m.id === id) ?? null;
    if (!found) return;
    setSelectedMethod(found);
    setStep('result');
  };

  const handleSubmitResult = async (isSuccess: boolean) => {
    if (!selectedMethod || isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      let currentUser = user;
      if (!currentUser) {
        await initUser();
        currentUser = useUserStore.getState().user;
      }

      if (!currentUser) {
        setSubmitError(t.errGuestInit);
        setIsSubmitting(false);
        return;
      }

      const { data, error } = await supabase.rpc('submit_payment_report', {
        p_store_id: store.id,
        p_user_id: currentUser.id,
        p_method_id: selectedMethod.id,
        p_is_success: isSuccess,
        p_is_popup: isPopup,
      });

      if (error) {
        setSubmitError(`${t.errReportFailed}: ${error.message}`);
        setIsSubmitting(false);
        return;
      }

      const result = data as {
        exp: number;
        level: number;
        status_color: 'green' | 'yellow' | 'red';
      };

      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(40);
      }

      setRewardInfo({ exp: result.exp, level: result.level });
      onReportSuccess(store.id, result.status_color, result.exp, result.level);
      setStep('done');
    } catch {
      setSubmitError(t.errNetwork);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSuccessBtn = () => {
    void handleSubmitResult(true);
  };

  const handleFailBtn = () => {
    void handleSubmitResult(false);
  };

  const handleBackStep = () => {
    setSubmitError(null);
    if (step === 'result') setStep('method');
    else if (step === 'method') setStep('info');
  };

  const handleToggleBypass = () => setBypassGps((prev) => !prev);
  const handleTogglePopup = () => setIsPopup((prev) => !prev);

  return (
    <motion.div
      drag="y"
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0, bottom: 0.4 }}
      onDragEnd={handleDragEnd}
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 360, damping: 32 }}
      className="fixed inset-x-0 bottom-0 z-20 mx-auto max-h-[82dvh] w-full overflow-y-auto rounded-t-3xl bg-white/95 px-5 pt-2.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_rgba(0,0,0,0.12)] backdrop-blur-md sm:bottom-6 sm:max-w-md sm:rounded-3xl sm:pb-5 sm:shadow-2xl"
    >
      <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-stone-300 sm:hidden" />

      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2">
          {(step === 'method' || step === 'result') && (
            <button
              type="button"
              onClick={handleBackStep}
              className="mt-0.5 flex h-9 w-9 shrink-0 touch-manipulation items-center justify-center rounded-full bg-stone-100 text-stone-600 active:bg-stone-200"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-block rounded-full px-2.5 py-1 text-[11px] font-bold ${badgeClass}`}
              >
                {badgeLabel}
              </span>
              {store.is_popup && (
                <span className="rounded-full bg-purple-100 px-2.5 py-1 text-[11px] font-bold text-purple-700">
                  {t.popupTag}
                </span>
              )}
            </div>
            <h2 className="mt-1.5 truncate text-base font-extrabold text-stone-900 sm:text-lg">
              {primaryTitle}
            </h2>
            {secondaryKoreanName && (
              <p className="truncate text-xs font-medium text-stone-500">
                {secondaryKoreanName}
              </p>
            )}
            {store.address && (
              <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-stone-400">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{store.address}</span>
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 shrink-0 touch-manipulation items-center justify-center rounded-full bg-stone-100 text-stone-500 active:bg-stone-200"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {step === 'info' && (
        <div className="mt-4 space-y-3">
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-stone-100 px-3.5 py-2.5 text-xs text-stone-600">
            <span className="flex min-w-0 items-center gap-1.5 truncate">
              <Navigation className="h-3.5 w-3.5 shrink-0 text-stone-500" />
              <span className="truncate">
                {bypassGps
                  ? t.gpsTestMode
                  : distanceMeters !== null
                    ? t.gpsDistance(distanceMeters)
                    : t.gpsLocating}
              </span>
            </span>
            <button
              type="button"
              onClick={handleToggleBypass}
              className="shrink-0 touch-manipulation font-bold text-stone-900 underline"
            >
              {bypassGps ? t.switchToRealGps : t.switchToTestMode}
            </button>
          </div>

          <button
            type="button"
            disabled={!isWithin50m}
            onClick={handleStartReport}
            className="min-h-12 w-full touch-manipulation rounded-2xl bg-stone-900 py-3.5 text-sm font-bold text-white transition active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-stone-300"
          >
            {isWithin50m ? t.startReportBtn : t.outOfRangeBtn}
          </button>
        </div>
      )}

      {step === 'method' && (
        <div className="mt-4">
          <p className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-stone-600">
            <CreditCard className="h-4 w-4" />
            {t.step1Title}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {paymentMethods.map((method) => (
              <button
                key={method.id}
                type="button"
                data-method-id={method.id}
                onClick={handleMethodClick}
                className="flex min-h-20 touch-manipulation flex-col items-center justify-center gap-1.5 rounded-2xl border border-stone-200 bg-stone-50 px-2 py-3 text-xs font-bold text-stone-800 transition active:scale-95 active:border-stone-900 active:bg-white sm:hover:border-stone-900 sm:hover:bg-white"
              >
                <span className="text-2xl">{METHOD_ICON[method.code] ?? '💳'}</span>
                <span className="truncate">{method.display_name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 'result' && selectedMethod && (
        <div className="mt-4 space-y-3">
          <p className="text-xs font-bold text-stone-600">
            {t.step2Title(selectedMethod.display_name)}
          </p>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleSuccessBtn}
              className="flex min-h-24 touch-manipulation flex-col items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 py-4 text-white shadow-md transition active:scale-95 active:bg-emerald-600 disabled:opacity-50"
            >
              <span className="text-3xl">👍</span>
              <span className="text-sm font-extrabold">{t.paySuccess}</span>
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleFailBtn}
              className="flex min-h-24 touch-manipulation flex-col items-center justify-center gap-1.5 rounded-2xl bg-rose-500 py-4 text-white shadow-md transition active:scale-95 active:bg-rose-600 disabled:opacity-50"
            >
              <span className="text-3xl">👎</span>
              <span className="text-sm font-extrabold">{t.payFail}</span>
            </button>
          </div>

          <label className="flex min-h-11 cursor-pointer touch-manipulation items-center gap-2.5 rounded-xl bg-stone-100 px-3.5 py-2.5 text-xs text-stone-700">
            <input
              type="checkbox"
              checked={isPopup}
              onChange={handleTogglePopup}
              className="h-4 w-4 shrink-0 rounded accent-stone-900"
            />
            <span>{t.popupCheckbox}</span>
          </label>

          {submitError && (
            <p className="text-center text-xs font-semibold text-rose-600">
              {submitError}
            </p>
          )}
        </div>
      )}

      {step === 'done' && rewardInfo && (
        <motion.div
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="mt-4 flex flex-col items-center rounded-2xl bg-emerald-50 px-4 py-5 text-center"
        >
          <CheckCircle2 className="h-10 w-10 text-emerald-500" />
          <p className="mt-2 text-base font-extrabold text-stone-900">
            {t.reportDoneTitle}
          </p>
          <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-3.5 py-1.5 text-xs font-bold text-amber-300">
            <Sparkles className="h-3.5 w-3.5" />
            {t.reportReward(rewardInfo.level, rewardInfo.exp)}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="mt-4 min-h-11 w-full touch-manipulation rounded-xl bg-white py-2.5 text-xs font-bold text-stone-800 shadow-sm active:bg-stone-100"
          >
            {t.backToMap}
          </button>
        </motion.div>
      )}
    </motion.div>
  );
}