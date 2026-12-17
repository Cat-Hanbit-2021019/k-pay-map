'use client';

import { useEffect, useState, type MouseEvent } from 'react';
import { motion } from 'framer-motion';
import { Volume2, Square, X } from 'lucide-react';
import { TRANSLATIONS } from '@/lib/i18n';
import { useLangStore } from '@/store/useLangStore';

interface SosModalProps {
  onClose: () => void;
}

export default function SosModal({ onClose }: SosModalProps) {
  const lang = useLangStore((state) => state.lang);
  const t = TRANSLATIONS[lang];
  const phrases = t.sosPhrases;

  const [activeId, setActiveId] = useState<string>(phrases[0].id);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsSupported, setTtsSupported] = useState(true);

  const activePhrase =
    phrases.find((p) => p.id === activeId) ?? phrases[0];

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setTtsSupported(false);
      return;
    }
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const handleTabClick = (e: MouseEvent<HTMLButtonElement>) => {
    const id = e.currentTarget.dataset.phraseId;
    if (!id) return;
    stopSpeech();
    setActiveId(id);
  };

  const handleToggleSpeak = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setTtsSupported(false);
      return;
    }

    if (isSpeaking) {
      stopSpeech();
      return;
    }

    window.speechSynthesis.cancel();

    const text = activePhrase.korean.replace(/\n/g, ' ');
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ko-KR';
    utterance.rate = 0.92;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const koVoice = voices.find((v) => v.lang.toLowerCase().startsWith('ko'));
    if (koVoice) {
      utterance.voice = koVoice;
    }

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(30);
    }

    window.speechSynthesis.speak(utterance);
  };

  const handleClose = () => {
    stopSpeech();
    onClose();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex h-dvh w-full flex-col justify-between bg-stone-950 px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-white"
    >
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-2.5 w-2.5 animate-pulse rounded-full bg-rose-500" />
          <span className="text-sm font-extrabold tracking-wide text-rose-400">
            PAYMENT SOS
          </span>
        </div>

        <button
          type="button"
          onClick={handleClose}
          className="flex h-10 w-10 touch-manipulation items-center justify-center rounded-full bg-white/10 text-white active:bg-white/20"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="mx-auto my-auto flex w-full max-w-md flex-col items-center text-center">
        <span className="mb-4 rounded-full bg-white/10 px-3.5 py-1 text-xs font-medium text-stone-300">
          {activePhrase.hint}
        </span>

        <motion.div
          key={`${lang}-${activePhrase.id}`}
          initial={{ scale: 0.96, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.18 }}
          className="w-full rounded-3xl bg-white px-6 py-9 text-stone-950 shadow-2xl"
        >
          <p className="whitespace-pre-line text-2xl leading-snug font-black break-keep sm:text-3xl">
            {activePhrase.korean}
          </p>
          <p className="mt-5 border-t border-stone-200 pt-4 text-sm font-medium text-stone-500">
            {activePhrase.translated}
          </p>
        </motion.div>

        <button
          type="button"
          disabled={!ttsSupported}
          onClick={handleToggleSpeak}
          className={`mt-5 flex min-h-14 w-full touch-manipulation items-center justify-center gap-2.5 rounded-2xl text-base font-extrabold shadow-lg transition active:scale-[0.98] disabled:bg-stone-700 disabled:text-stone-400 ${
            isSpeaking
              ? 'bg-amber-400 text-stone-950'
              : 'bg-rose-500 text-white active:bg-rose-600'
          }`}
        >
          {isSpeaking ? (
            <>
              <Square className="h-5 w-5 fill-current" />
              <span>{t.sosStop}</span>
            </>
          ) : (
            <>
              <Volume2 className="h-5 w-5" />
              <span>{ttsSupported ? t.sosSpeak : t.sosUnsupported}</span>
            </>
          )}
        </button>
      </div>

      <div className="mx-auto w-full max-w-md">
        <p className="mb-2 text-center text-[11px] font-semibold text-stone-400">
          {t.sosSelectSituation}
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {phrases.map((phrase) => {
            const isActive = phrase.id === activeId;
            return (
              <button
                key={phrase.id}
                type="button"
                data-phrase-id={phrase.id}
                onClick={handleTabClick}
                className={`min-h-11 touch-manipulation rounded-xl px-2 py-2 text-xs font-bold transition ${
                  isActive
                    ? 'bg-white text-stone-950 shadow-md'
                    : 'bg-white/10 text-stone-300 active:bg-white/20'
                }`}
              >
                {phrase.tabLabel}
              </button>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}