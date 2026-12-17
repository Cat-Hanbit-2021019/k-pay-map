'use client';

import { useState, type ChangeEvent, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  Mail,
  Lock,
  User,
  LogOut,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { useUserStore } from '@/store/useUserStore';
import { useLangStore } from '@/store/useLangStore';
import type { LangCode } from '@/lib/i18n';

interface AuthModalProps {
  onClose: () => void;
}

const AUTH_COPY: Record<
  LangCode,
  {
    guestTitle: string;
    guestDesc: (exp: number, level: number) => string;
    googleBtn: string;
    orDivider: string;
    loginTab: string;
    signupTab: string;
    emailLabel: string;
    passwordLabel: string;
    passwordHint: string;
    nicknameLabel: string;
    nicknamePlaceholder: string;
    loginBtn: string;
    signupBtn: string;
    processing: string;
    confirmEmailNotice: string;
    profileTitle: string;
    verifiedMember: string;
    levelLabel: (lv: number, exp: number) => string;
    nextLevel: (remain: number) => string;
    logoutBtn: string;
    errShortPassword: string;
  }
> = {
  en: {
    guestTitle: 'Save Your Progress',
    guestDesc: (exp, lv) =>
      `Guest Lv.${lv} (${exp} EXP). Sign in to keep your EXP across devices.`,
    googleBtn: 'Continue with Google',
    orDivider: 'or with email',
    loginTab: 'Log In',
    signupTab: 'Sign Up',
    emailLabel: 'Email',
    passwordLabel: 'Password',
    passwordHint: 'At least 6 characters',
    nicknameLabel: 'Nickname (Optional)',
    nicknamePlaceholder: 'e.g. SeoulTraveler',
    loginBtn: 'Log In',
    signupBtn: 'Create Account',
    processing: 'Processing...',
    confirmEmailNotice:
      'Verification email sent! Please check your inbox and then log in.',
    profileTitle: 'My Account',
    verifiedMember: 'Synced Account',
    levelLabel: (lv, exp) => `Level ${lv} · ${exp} EXP`,
    nextLevel: (r) => `${r} EXP to next level`,
    logoutBtn: 'Log Out',
    errShortPassword: 'Password must be at least 6 characters.',
  },
  ja: {
    guestTitle: 'EXP・レベルを保存',
    guestDesc: (exp, lv) =>
      `現在ゲスト Lv.${lv} (${exp} EXP)。ログインするとデータが引き継がれます。`,
    googleBtn: 'Googleで続ける',
    orDivider: 'またはメールアドレスで',
    loginTab: 'ログイン',
    signupTab: '新規登録',
    emailLabel: 'メールアドレス',
    passwordLabel: 'パスワード',
    passwordHint: '6文字以上',
    nicknameLabel: 'ニックネーム（任意）',
    nicknamePlaceholder: '例: SeoulTrip',
    loginBtn: 'ログイン',
    signupBtn: 'アカウント作成',
    processing: '処理中...',
    confirmEmailNotice:
      '確認メールを送信しました。メール内のリンクを開いてからログインしてください。',
    profileTitle: 'マイアカウント',
    verifiedMember: '連携済みアカウント',
    levelLabel: (lv, exp) => `レベル ${lv} · ${exp} EXP`,
    nextLevel: (r) => `次のレベルまであと ${r} EXP`,
    logoutBtn: 'ログアウト',
    errShortPassword: 'パスワードは6文字以上で入力してください。',
  },
  zh: {
    guestTitle: '保存你的经验与等级',
    guestDesc: (exp, lv) =>
      `当前访客 Lv.${lv} (${exp} EXP)。登录账号即可跨设备保留记录。`,
    googleBtn: '使用 Google 继续',
    orDivider: '或使用邮箱',
    loginTab: '登录',
    signupTab: '注册',
    emailLabel: '电子邮箱',
    passwordLabel: '密码',
    passwordHint: '至少6位字符',
    nicknameLabel: '昵称（选填）',
    nicknamePlaceholder: '例如：首尔旅行者',
    loginBtn: '登录',
    signupBtn: '创建账号',
    processing: '处理中...',
    confirmEmailNotice: '验证邮件已发送，请查收邮箱完成验证后再登录。',
    profileTitle: '我的账号',
    verifiedMember: '已同步账号',
    levelLabel: (lv, exp) => `等级 ${lv} · ${exp} EXP`,
    nextLevel: (r) => `距离下一级还差 ${r} EXP`,
    logoutBtn: '退出登录',
    errShortPassword: '密码长度至少需要6位。',
  },
  ko: {
    guestTitle: '내 경험치와 레벨 저장하기',
    guestDesc: (exp, lv) =>
      `현재 게스트 Lv.${lv} (${exp} EXP). 로그인하면 누적 EXP가 그대로 유지됩니다.`,
    googleBtn: 'Google로 계속하기',
    orDivider: '또는 이메일로 계속하기',
    loginTab: '로그인',
    signupTab: '회원가입',
    emailLabel: '이메일',
    passwordLabel: '비밀번호',
    passwordHint: '6자 이상 입력',
    nicknameLabel: '닉네임 (선택)',
    nicknamePlaceholder: '예: 서울탐험가',
    loginBtn: '로그인',
    signupBtn: '회원가입 완료',
    processing: '처리 중...',
    confirmEmailNotice:
      '인증 메일을 보냈습니다. 메일함에서 인증 후 로그인해 주세요.',
    profileTitle: '내 계정',
    verifiedMember: '동기화된 회원',
    levelLabel: (lv, exp) => `레벨 ${lv} · 누적 ${exp} EXP`,
    nextLevel: (r) => `다음 레벨까지 ${r} EXP 남음`,
    logoutBtn: '로그아웃',
    errShortPassword: '비밀번호는 6자 이상이어야 합니다.',
  },
};

function GoogleIcon() {
  return (
    <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export default function AuthModal({ onClose }: AuthModalProps) {
  const { user, signInWithGoogle, signIn, signUp, signOut } = useUserStore();
  const lang = useLangStore((state) => state.lang);
  const copy = AUTH_COPY[lang];

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const isRegistered = Boolean(user?.is_registered);
  const exp = user?.exp ?? 0;
  const level = user?.level ?? 1;
  const expInLevel = exp % 50;
  const remainExp = 50 - expInLevel;

  const handleGoogleLogin = async () => {
    if (isGoogleLoading || isSubmitting) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setIsGoogleLoading(true);

    const res = await signInWithGoogle();
    if (res.error) {
      setErrorMsg(res.error);
      setIsGoogleLoading(false);
    }
    // 성공 시 Google OAuth 화면으로 자동 리디렉션됨
  };

  const handleSwitchLogin = () => {
    setMode('login');
    setErrorMsg(null);
    setInfoMsg(null);
  };

  const handleSwitchSignup = () => {
    setMode('signup');
    setErrorMsg(null);
    setInfoMsg(null);
  };

  const handleEmailChange = (e: ChangeEvent<HTMLInputElement>) =>
    setEmail(e.target.value);
  const handlePasswordChange = (e: ChangeEvent<HTMLInputElement>) =>
    setPassword(e.target.value);
  const handleNicknameChange = (e: ChangeEvent<HTMLInputElement>) =>
    setNickname(e.target.value);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting || isGoogleLoading) return;

    setErrorMsg(null);
    setInfoMsg(null);

    if (password.length < 6) {
      setErrorMsg(copy.errShortPassword);
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === 'signup') {
        const res = await signUp(email, password, nickname);
        if (res.error) {
          setErrorMsg(res.error);
        } else if (res.needsEmailConfirmation) {
          setInfoMsg(copy.confirmEmailNotice);
          setMode('login');
        } else {
          onClose();
        }
      } else {
        const res = await signIn(email, password);
        if (res.error) {
          setErrorMsg(res.error);
        } else {
          onClose();
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      await signOut();
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <motion.div
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 80, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 360, damping: 30 }}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90dvh] w-full overflow-y-auto rounded-t-3xl bg-white px-5 pt-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:max-w-sm sm:rounded-3xl sm:pb-6"
      >
        {/* 헤더 */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-stone-900">
              {isRegistered ? copy.profileTitle : copy.guestTitle}
            </h2>
            {!isRegistered && (
              <p className="mt-1 text-xs leading-relaxed text-stone-500">
                {copy.guestDesc(exp, level)}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 touch-manipulation items-center justify-center rounded-full bg-stone-100 text-stone-500 active:bg-stone-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 로그인된 상태: 프로필 & 로그아웃 */}
        {isRegistered ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl bg-stone-50 p-4 ring-1 ring-stone-200/80">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500 text-sm font-black text-white">
                  L{level}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-sm font-extrabold text-stone-900">
                      {user?.nickname || user?.email || 'Member'}
                    </p>
                    <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-500" />
                  </div>
                  {user?.email && (
                    <p className="truncate text-xs text-stone-500">
                      {user.email}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between text-xs font-bold text-stone-700">
                  <span className="flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                    {copy.levelLabel(level, exp)}
                  </span>
                  <span className="text-[11px] font-medium text-stone-400">
                    {copy.nextLevel(remainExp)}
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-stone-200">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${(expInLevel / 50) * 100}%` }}
                  />
                </div>
              </div>

              <p className="mt-3 flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {copy.verifiedMember}
              </p>
            </div>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleLogout}
              className="flex min-h-12 w-full touch-manipulation items-center justify-center gap-2 rounded-2xl bg-stone-100 py-3 text-sm font-bold text-stone-700 transition active:bg-stone-200 disabled:opacity-50"
            >
              <LogOut className="h-4 w-4" />
              <span>{copy.logoutBtn}</span>
            </button>
          </div>
        ) : (
          /* 게스트 상태: Google 원클릭 + 이메일 로그인/회원가입 */
          <div className="mt-4">
            {/* Google 로그인 버튼 */}
            <button
              type="button"
              disabled={isGoogleLoading || isSubmitting}
              onClick={handleGoogleLogin}
              className="flex min-h-12 w-full touch-manipulation items-center justify-center gap-2.5 rounded-2xl border border-stone-200 bg-white py-3 text-sm font-bold text-stone-800 shadow-sm transition active:scale-[0.98] active:bg-stone-50 disabled:opacity-50 sm:hover:bg-stone-50"
            >
              <GoogleIcon />
              <span>{isGoogleLoading ? copy.processing : copy.googleBtn}</span>
            </button>

            {/* 구분선 */}
            <div className="my-4 flex items-center gap-3">
              <div className="h-px flex-1 bg-stone-200" />
              <span className="text-[11px] font-semibold text-stone-400">
                {copy.orDivider}
              </span>
              <div className="h-px flex-1 bg-stone-200" />
            </div>

            {/* 로그인 / 회원가입 전환 탭 */}
            <div className="grid grid-cols-2 gap-1 rounded-2xl bg-stone-100 p-1">
              <button
                type="button"
                onClick={handleSwitchLogin}
                className={`min-h-10 touch-manipulation rounded-xl text-xs font-extrabold transition ${
                  mode === 'login'
                    ? 'bg-white text-stone-900 shadow-sm'
                    : 'text-stone-500'
                }`}
              >
                {copy.loginTab}
              </button>
              <button
                type="button"
                onClick={handleSwitchSignup}
                className={`min-h-10 touch-manipulation rounded-xl text-xs font-extrabold transition ${
                  mode === 'signup'
                    ? 'bg-white text-stone-900 shadow-sm'
                    : 'text-stone-500'
                }`}
              >
                {copy.signupTab}
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-3.5 space-y-3">
              {mode === 'signup' && (
                <div>
                  <label className="mb-1 block text-xs font-bold text-stone-600">
                    {copy.nicknameLabel}
                  </label>
                  <div className="flex h-11 items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 focus-within:border-stone-900 focus-within:bg-white">
                    <User className="h-4 w-4 shrink-0 text-stone-400" />
                    <input
                      type="text"
                      value={nickname}
                      onChange={handleNicknameChange}
                      placeholder={copy.nicknamePlaceholder}
                      maxLength={30}
                      className="w-full bg-transparent text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold text-stone-600">
                  {copy.emailLabel}
                </label>
                <div className="flex h-11 items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 focus-within:border-stone-900 focus-within:bg-white">
                  <Mail className="h-4 w-4 shrink-0 text-stone-400" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={handleEmailChange}
                    placeholder="you@example.com"
                    className="w-full bg-transparent text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-stone-600">
                  {copy.passwordLabel}
                </label>
                <div className="flex h-11 items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 focus-within:border-stone-900 focus-within:bg-white">
                  <Lock className="h-4 w-4 shrink-0 text-stone-400" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    autoComplete={
                      mode === 'signup' ? 'new-password' : 'current-password'
                    }
                    value={password}
                    onChange={handlePasswordChange}
                    placeholder={copy.passwordHint}
                    className="w-full bg-transparent text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none"
                  />
                </div>
              </div>

              {errorMsg && (
                <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600">
                  {errorMsg}
                </p>
              )}

              {infoMsg && (
                <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                  {infoMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting || isGoogleLoading}
                className="min-h-12 w-full touch-manipulation rounded-2xl bg-stone-900 py-3 text-sm font-extrabold text-white transition active:scale-[0.98] disabled:opacity-50"
              >
                {isSubmitting
                  ? copy.processing
                  : mode === 'signup'
                    ? copy.signupBtn
                    : copy.loginBtn}
              </button>
            </form>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}