"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import ResistorPreview from "@/components/ResistorPreview";
import ResistorBandPicker from "@/components/ResistorBandPicker";
import MultimeterPreview from "@/components/MultimeterPreview";
import AnswerKeypad, { useIsMobileViewport } from "@/components/AnswerKeypad";
import ElectronicsBackdrop from "@/components/ElectronicsBackdrop";
import {
  generateMultimeterQuestion,
  parseMultimeterAnswer,
  MultimeterQuestion,
} from "@/lib/multimeter";
import {
  digits,
  multipliers,
  tolerances,
  calculate4Band,
  calculate5Band,
  COLOR_MAP,
  DIGIT_MAP,
  MULTIPLIER_MAP,
  TOLERANCE_MAP,
  formatValue,
  parseTextAnswer,
  isReverseBandAnswerCorrect,
  formatBandNamesTh,
  formatMultiplierValue,
} from "@/lib/resistor";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  TooltipProvider,
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Trophy,
  HelpCircle,
  XCircle,
  Timer,
  Clock,
  RotateCcw,
  Home,
  Check,
  ArrowRight,
  Loader2,
  Shuffle,
  Gauge,
  Zap,
  Sparkles,
  CheckCircle2,
  SkipForward,
  SlidersHorizontal,
  Play,
  ArrowLeft,
  Info,
  Palette,
} from "lucide-react";
import Link from "next/link";

interface Question {
  bands?: 4 | 5;
  colors?: string[];
  resistance?: number;
  formatted: string;
  tolerance?: number;
  isReverse?: boolean;
  multimeterData?: MultimeterQuestion;
}

interface UserAttempt {
  question: Question;
  userAnswer: string;
  isCorrect: boolean;
  isTimeout: boolean;
}

type QuizMode = "mixed" | "4-band" | "5-band" | "reverse" | "multimeter";
type ReverseBandOption = "4" | "5" | "mixed";
type ReviewFilter = "all" | "correct" | "wrong";

const TOTAL_QUESTIONS = 10;
const SECONDS_PER_QUESTION = 30;

const MODE_OPTIONS: {
  id: QuizMode;
  title: string;
  subtitle: string;
  badge: string;
  accent: string;
  activeRing: string;
  icon: "4band" | "5band" | "mixed" | "reverse" | "multimeter";
}[] = [
  {
    id: "4-band",
    title: "4 แถบสี",
    subtitle: "ตัวต้านทานมาตรฐาน Carbon Film",
    badge: "พื้นฐาน",
    accent: "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20",
    activeRing:
      "border-amber-500/70 bg-amber-500/[0.06] dark:bg-amber-500/[0.08] ring-1 ring-amber-500/30",
    icon: "4band",
  },
  {
    id: "5-band",
    title: "5 แถบสี",
    subtitle: "ความแม่นยำสูง Metal Film",
    badge: "ขั้นกลาง",
    accent: "text-sky-600 dark:text-sky-400 bg-sky-500/10 border-sky-500/20",
    activeRing:
      "border-sky-500/70 bg-sky-500/[0.06] dark:bg-sky-500/[0.08] ring-1 ring-sky-500/30",
    icon: "5band",
  },
  {
    id: "mixed",
    title: "สุ่ม (4 และ 5 แถบ)",
    subtitle: "คละทั้ง 4 แถบสีและ 5 แถบสี",
    badge: "แนะนำ",
    accent:
      "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    activeRing:
      "border-emerald-500/70 bg-emerald-500/[0.06] dark:bg-emerald-500/[0.08] ring-1 ring-emerald-500/30",
    icon: "mixed",
  },
  {
    id: "reverse",
    title: "เลือกแถบสี (Reverse)",
    subtitle: "โจทย์ให้ค่า Ω แล้วกดเลือกแถบสีให้ตรง",
    badge: "ใหม่",
    accent:
      "text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20",
    activeRing:
      "border-rose-500/70 bg-rose-500/[0.06] dark:bg-rose-500/[0.08] ring-1 ring-rose-500/30",
    icon: "reverse",
  },
  {
    id: "multimeter",
    title: "สเกลมัลติมิเตอร์",
    subtitle: "อ่านค่าเข็มอนาล็อก Ω / DCV / ACV",
    badge: "เครื่องมือวัด",
    accent:
      "text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 border-indigo-500/20",
    activeRing:
      "border-indigo-500/70 bg-indigo-500/[0.06] dark:bg-indigo-500/[0.08] ring-1 ring-indigo-500/30",
    icon: "multimeter",
  },
];

const generateQuestion = (
  mode: QuizMode,
  reverseBandOption: ReverseBandOption = "4"
): Question => {
  if (mode === "multimeter") {
    const q = generateMultimeterQuestion();
    return {
      formatted: q.formatted,
      multimeterData: q,
    };
  }

  let bands: 4 | 5 = 4;
  if (mode === "4-band") bands = 4;
  else if (mode === "5-band") bands = 5;
  else if (mode === "reverse") {
    if (reverseBandOption === "4") bands = 4;
    else if (reverseBandOption === "5") bands = 5;
    else bands = Math.random() > 0.5 ? 5 : 4;
  } else {
    bands = Math.random() > 0.5 ? 5 : 4;
  }

  if (bands === 4) {
    const first = digits[Math.floor(Math.random() * (digits.length - 1)) + 1];
    const second = digits[Math.floor(Math.random() * digits.length)];
    const mult = multipliers[Math.floor(Math.random() * multipliers.length)];
    const tol = tolerances[Math.floor(Math.random() * tolerances.length)];
    const res = calculate4Band(first, second, mult, tol);
    return {
      bands: 4,
      colors: [first, second, mult, tol],
      resistance: res.resistance,
      formatted: res.formatted,
      tolerance: res.tolerance,
      isReverse: mode === "reverse",
    };
  } else {
    const first = digits[Math.floor(Math.random() * (digits.length - 1)) + 1];
    const second = digits[Math.floor(Math.random() * digits.length)];
    const third = digits[Math.floor(Math.random() * digits.length)];
    const mult = multipliers[Math.floor(Math.random() * multipliers.length)];
    const tol = tolerances[Math.floor(Math.random() * tolerances.length)];
    const res = calculate5Band(first, second, third, mult, tol);
    return {
      bands: 5,
      colors: [first, second, third, mult, tol],
      resistance: res.resistance,
      formatted: res.formatted,
      tolerance: res.tolerance,
      isReverse: mode === "reverse",
    };
  }
};

export default function QuizPage() {
  const [gameState, setGameState] = useState<"idle" | "playing" | "ended">(
    "idle"
  );
  const [quizMode, setQuizMode] = useState<QuizMode>("mixed");
  const [reverseBandOption, setReverseBandOption] =
    useState<ReverseBandOption>("4");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState("");
  const [selectedBands, setSelectedBands] = useState<string[]>(["", "", "", ""]);
  const [attempts, setAttempts] = useState<UserAttempt[]>([]);
  const [timeLeft, setTimeLeft] = useState(SECONDS_PER_QUESTION);
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const handleImageLoad = useCallback(() => {
    setIsImageLoaded(true);
  }, []);

  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>("all");
  const [useNativeKeyboard, setUseNativeKeyboard] = useState(false);
  const isMobileViewport = useIsMobileViewport();

  const inputRef = useRef<HTMLInputElement>(null);
  const processingRef = useRef(false);

  // Load highscore from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("resistor_quiz_highscore_v2");
    if (saved) {
      setHighScore(parseInt(saved, 10));
    }
  }, []);

  // Autofocus input only on desktop so mobile OS keyboard doesn't pop up
  useEffect(() => {
    if (gameState === "playing" && !isMobileViewport && inputRef.current) {
      inputRef.current.focus();
    }
  }, [gameState, currentIndex, isMobileViewport]);

  // Reset processing ref on index/state transitions
  useEffect(() => {
    processingRef.current = false;
  }, [currentIndex, gameState]);

  const currentQuestion = questions[currentIndex];

  // Reset image load state on question change
  useEffect(() => {
    setIsImageLoaded(false);
  }, [currentIndex]);

  const saveAttemptAndProceed = useCallback(
    (answer: string, isTimeoutState = false) => {
      if (gameState !== "playing") return;
      if (processingRef.current) return;

      const activeQ = questions[currentIndex];
      if (!activeQ) return;

      processingRef.current = true;
      const cleanAnswer = answer.trim();

      let isCorrect = false;
      let displayAnswer = isTimeoutState ? "หมดเวลา" : cleanAnswer || "ข้าม";

      if (cleanAnswer && !isTimeoutState) {
        if (activeQ.isReverse) {
          const picked = cleanAnswer
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
          displayAnswer =
            picked.length > 0 ? formatBandNamesTh(picked) : "ข้าม";
          if (
            activeQ.resistance !== undefined &&
            activeQ.tolerance !== undefined
          ) {
            isCorrect = isReverseBandAnswerCorrect(
              picked,
              activeQ.resistance,
              activeQ.tolerance,
              activeQ.bands || 4
            );
          }
        } else if (quizMode === "multimeter" && activeQ.multimeterData) {
          const parsed = parseMultimeterAnswer(
            cleanAnswer,
            activeQ.multimeterData.range.type
          );
          if (parsed !== null) {
            const diff = Math.abs(parsed - activeQ.multimeterData.value);
            isCorrect = diff <= 0.001;
          }
        } else {
          const parsed = parseTextAnswer(cleanAnswer);
          if (parsed !== null && activeQ.resistance !== undefined) {
            const diff = Math.abs(parsed - activeQ.resistance);
            const limit = 0.01 * activeQ.resistance;
            isCorrect = diff <= limit;
          }
        }
      }

      const newAttempt: UserAttempt = {
        question: activeQ,
        userAnswer: displayAnswer,
        isCorrect,
        isTimeout: isTimeoutState,
      };

      const nextAttempts = [...attempts, newAttempt];
      setAttempts(nextAttempts);

      const currentScore = nextAttempts.filter((a) => a.isCorrect).length;
      setScore(currentScore);

      if (nextAttempts.length === TOTAL_QUESTIONS) {
        setGameState("ended");
        setReviewFilter("all");
        if (currentScore > highScore) {
          setHighScore(currentScore);
          setIsNewRecord(true);
          localStorage.setItem(
            "resistor_quiz_highscore_v2",
            currentScore.toString()
          );
        } else {
          setIsNewRecord(false);
        }
      } else {
        const nextIdx = currentIndex + 1;
        setCurrentIndex(nextIdx);
        setUserAnswer("");
        setSelectedBands(Array(questions[nextIdx]?.bands || 4).fill(""));
        setTimeLeft(SECONDS_PER_QUESTION);
      }
    },
    [questions, currentIndex, highScore, gameState, attempts, quizMode]
  );

  const handleTimeout = useCallback(() => {
    saveAttemptAndProceed("", true);
  }, [saveAttemptAndProceed]);

  // Countdown timer effect
  useEffect(() => {
    if (gameState !== "playing" || !isImageLoaded) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleTimeout();
          return SECONDS_PER_QUESTION;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [gameState, currentIndex, handleTimeout, isImageLoaded]);

  const startQuiz = () => {
    const newQuestions = Array.from({ length: TOTAL_QUESTIONS }, () =>
      generateQuestion(quizMode, reverseBandOption)
    );
    setQuestions(newQuestions);
    setCurrentIndex(0);
    setUserAnswer("");
    setSelectedBands(Array(newQuestions[0]?.bands || 4).fill(""));
    setAttempts([]);
    setScore(0);
    setIsNewRecord(false);
    setTimeLeft(SECONDS_PER_QUESTION);
    setIsImageLoaded(false);
    processingRef.current = false;
    setGameState("playing");
  };

  const handleNext = () => {
    if (currentQuestion?.isReverse) {
      const hasAny = selectedBands.some(Boolean);
      saveAttemptAndProceed(hasAny ? selectedBands.join(",") : "", false);
      return;
    }
    saveAttemptAndProceed(userAnswer, false);
  };

  const handleSkip = () => {
    saveAttemptAndProceed("", false);
  };

  const getExplanation = (q: Question) => {
    if (q.multimeterData) {
      return (
        <div className="space-y-3 text-xs text-muted-foreground bg-muted/30 dark:bg-zinc-950/60 p-4 rounded-xl border border-border/70 mt-2">
          <h4 className="font-semibold text-foreground text-sm flex items-center gap-1.5">
            <HelpCircle className="size-4 text-indigo-500" />
            <span>
              วิธีอ่านค่ามัลติมิเตอร์ ({q.multimeterData.range.name})
            </span>
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="flex items-center justify-between gap-2 rounded-lg bg-background/70 dark:bg-zinc-900/70 px-3 py-2 border border-border/60">
              <span className="text-muted-foreground">ย่านวัด (Range)</span>
              <Badge variant="secondary" className="font-mono">
                {q.multimeterData.range.name}
              </Badge>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-lg bg-background/70 dark:bg-zinc-900/70 px-3 py-2 border border-border/60">
              <span className="text-muted-foreground">ตำแหน่งเข็ม</span>
              <span className="font-mono font-semibold text-foreground">
                {q.multimeterData.pointerValue}
              </span>
            </div>
          </div>
          <div className="pt-2.5 border-t border-border/60 font-mono text-xs flex flex-wrap gap-1.5 items-center">
            <span className="font-sans font-semibold text-foreground">
              ผลลัพธ์:
            </span>
            <span className="text-foreground">
              {q.multimeterData.range.type === "OHM"
                ? `${q.multimeterData.pointerValue} × ${q.multimeterData.range.maxScale} = ${q.multimeterData.value} Ω`
                : `${q.multimeterData.pointerValue} V`}{" "}
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                ({q.formatted})
              </span>
            </span>
          </div>
        </div>
      );
    }

    const is5 = q.bands === 5;
    const first = q.colors![0];
    const second = q.colors![1];
    const third = is5 ? q.colors![2] : null;
    const mult = is5 ? q.colors![3] : q.colors![2];
    const tol = is5 ? q.colors![4] : q.colors![3];

    const d1 = DIGIT_MAP[first] ?? 0;
    const d2 = DIGIT_MAP[second] ?? 0;
    const d3 = third ? DIGIT_MAP[third] ?? 0 : 0;
    const multiplierVal = MULTIPLIER_MAP[mult] ?? 1;
    const toleranceVal = TOLERANCE_MAP[tol] ?? 5;

    const info1 = COLOR_MAP[first];
    const info2 = COLOR_MAP[second];
    const info3 = third ? COLOR_MAP[third] : null;
    const infoMult = COLOR_MAP[mult];
    const infoTol = COLOR_MAP[tol];

    const rows = [
      { label: "แถบที่ 1 (หลักที่ 1)", info: info1, value: `${d1}` },
      { label: "แถบที่ 2 (หลักที่ 2)", info: info2, value: `${d2}` },
      ...(is5 && info3
        ? [{ label: "แถบที่ 3 (หลักที่ 3)", info: info3, value: `${d3}` }]
        : []),
      {
        label: `แถบที่ ${is5 ? 4 : 3} (ตัวคูณ)`,
        info: infoMult,
        value: `× ${formatMultiplierValue(multiplierVal)}`,
      },
      {
        label: "แถบความคลาดเคลื่อน",
        info: infoTol,
        value: `±${toleranceVal}%`,
      },
    ];

    return (
      <div className="space-y-3 text-xs text-muted-foreground bg-muted/30 dark:bg-zinc-950/60 p-4 rounded-xl border border-border/70 mt-2">
        <h4 className="font-semibold text-foreground text-sm flex items-center gap-1.5">
          <HelpCircle className="size-4 text-amber-500" />
          <span>วิธีคำนวณคำตอบ ({q.bands} แถบสี)</span>
        </h4>
        <div className="divide-y divide-border/50 rounded-lg border border-border/60 bg-background/60 dark:bg-zinc-900/60 overflow-hidden">
          {rows.map((row, rIdx) => (
            <div
              key={rIdx}
              className="flex items-center justify-between gap-2 px-3 py-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="size-3.5 rounded-full border border-black/15 dark:border-white/20 shrink-0 shadow-xs"
                  style={{ backgroundColor: row.info?.hex }}
                />
                <span className="text-muted-foreground truncate">
                  {row.label}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-medium text-foreground">
                  {row.info?.nameTh}
                </span>
                <Badge
                  variant="secondary"
                  className="px-1.5 h-5 rounded font-mono text-[11px]"
                >
                  {row.value}
                </Badge>
              </div>
            </div>
          ))}
        </div>
        <div className="pt-2 border-t border-border/60 font-mono text-xs flex flex-wrap gap-1.5 items-center">
          <span className="font-sans font-semibold text-foreground">
            สมการ:
          </span>
          <span className="text-foreground">
            ({is5 ? `${d1}${d2}${d3}` : `${d1}${d2}`}) ×{" "}
            {formatMultiplierValue(multiplierVal)} ={" "}
            <strong className="text-emerald-600 dark:text-emerald-400">
              {formatValue(q.resistance || 0)}
            </strong>{" "}
            ±{toleranceVal}%
          </span>
        </div>
      </div>
    );
  };

  const getVerdict = (finalScore: number) => {
    if (finalScore === TOTAL_QUESTIONS)
      return {
        title: "ระดับเทพ!",
        text: "อ่านรหัสสีและวัดค่าได้แม่นยำและรวดเร็วไม่มีที่ติ",
        color: "text-emerald-600 dark:text-emerald-400",
        ring: "#10b981",
      };
    if (finalScore >= 8)
      return {
        title: "ยอดเยี่ยมมาก!",
        text: "คุณมีความเข้าใจในการอ่านค่าอย่างดีเยี่ยม",
        color: "text-emerald-600 dark:text-emerald-400",
        ring: "#10b981",
      };
    if (finalScore >= 5)
      return {
        title: "ผ่านเกณฑ์!",
        text: "ฝึกฝนอีกนิดจะช่วยให้คำนวณได้ไวและแม่นยำยิ่งขึ้น",
        color: "text-amber-600 dark:text-amber-400",
        ring: "#f59e0b",
      };
    return {
      title: "ลองใหม่อีกครั้ง!",
      text: "ทบทวนตารางรหัสสีและลองฝึกซ้อมอีกสักรอบนะ",
      color: "text-rose-600 dark:text-rose-400",
      ring: "#f43f5e",
    };
  };

  const renderModeIcon = (icon: (typeof MODE_OPTIONS)[number]["icon"]) => {
    if (icon === "4band") {
      return (
        <div className="flex items-center gap-0.5 px-2 py-1.5 rounded-md bg-amber-500/15 border border-amber-500/25">
          <span className="w-1 h-3.5 rounded-xs bg-[#7B3F00]" />
          <span className="w-1 h-3.5 rounded-xs bg-[#000000]" />
          <span className="w-1 h-3.5 rounded-xs bg-[#EF6C00]" />
          <span className="w-1 h-3.5 rounded-xs bg-[#D4AF37] ml-0.5" />
        </div>
      );
    }
    if (icon === "5band") {
      return (
        <div className="flex items-center gap-0.5 px-2 py-1.5 rounded-md bg-sky-500/15 border border-sky-500/25">
          <span className="w-1 h-3.5 rounded-xs bg-[#7B3F00]" />
          <span className="w-1 h-3.5 rounded-xs bg-[#000000]" />
          <span className="w-1 h-3.5 rounded-xs bg-[#000000]" />
          <span className="w-1 h-3.5 rounded-xs bg-[#D32F2F]" />
          <span className="w-1 h-3.5 rounded-xs bg-[#D4AF37] ml-0.5" />
        </div>
      );
    }
    if (icon === "mixed") {
      return (
        <div className="size-8 rounded-lg bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
          <Shuffle className="size-4" />
        </div>
      );
    }
    if (icon === "reverse") {
      return (
        <div className="size-8 rounded-lg bg-rose-500/15 border border-rose-500/25 flex items-center justify-center text-rose-600 dark:text-rose-400">
          <Palette className="size-4" />
        </div>
      );
    }
    return (
      <div className="size-8 rounded-lg bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
        <Gauge className="size-4" />
      </div>
    );
  };

  const correctCount = attempts.filter((a) => a.isCorrect).length;
  const timeoutCount = attempts.filter((a) => a.isTimeout).length;
  const wrongCount = attempts.length - correctCount;

  const filteredAttempts = attempts
    .map((attempt, originalIndex) => ({ attempt, originalIndex }))
    .filter(({ attempt }) => {
      if (reviewFilter === "correct") return attempt.isCorrect;
      if (reviewFilter === "wrong") return !attempt.isCorrect;
      return true;
    });

  const activeModeMeta = MODE_OPTIONS.find((m) => m.id === quizMode)!;
  const timerPercent = (timeLeft / SECONDS_PER_QUESTION) * 100;
  const timerColorClass =
    timeLeft <= 5
      ? "bg-rose-500 animate-pulse"
      : timeLeft <= 10
        ? "bg-amber-500"
        : "bg-emerald-500";
  const timerTextClass =
    timeLeft <= 5
      ? "text-rose-500 animate-pulse"
      : timeLeft <= 10
        ? "text-amber-500"
        : "text-foreground";

  return (
    <TooltipProvider>
      <div className="relative overflow-hidden min-h-[calc(100vh-4rem)] bg-zinc-50 dark:bg-zinc-950 text-foreground px-3 sm:px-6 lg:px-8 py-5 sm:py-8 lg:py-10">
        <ElectronicsBackdrop variant="hero" />
        <div className="relative z-10 w-full max-w-5xl mx-auto">
          {/* ==================== IDLE STATE (START SCREEN) ==================== */}
          {gameState === "idle" && (
            <div className="max-w-3xl mx-auto space-y-6">
              {/* Hero Header Card */}
              <div className="relative overflow-hidden rounded-3xl border border-border bg-card/90 backdrop-blur-md shadow-xl">
                <ElectronicsBackdrop variant="card" />
                <div className="relative z-10 p-5 sm:p-8 space-y-6">
                  {/* Top Title + Stats Row */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-3 py-1 text-[11px] font-medium text-muted-foreground">
                        <Zap className="size-3.5 text-amber-500" />
                        <span>Practice Mode • ฝึกอ่านค่าจับเวลา</span>
                      </div>
                      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                        แบบทดสอบอ่านค่าอิเล็กทรอนิกส์
                      </h1>
                      <p className="text-sm text-muted-foreground">
                        เลือกโหมดที่ต้องการฝึก ทดสอบความแม่นยำและความเร็ว 10 ข้อ
                      </p>
                    </div>

                    {/* High Score Pill */}
                    <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-1 rounded-2xl border border-amber-500/25 bg-amber-500/[0.07] px-4 py-3 shrink-0">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                        <Trophy className="size-3.5" />
                        สถิติสูงสุด
                      </span>
                      <span className="text-2xl font-bold font-mono tracking-tight text-foreground">
                        {highScore}
                        <span className="text-sm font-normal text-muted-foreground">
                          /{TOTAL_QUESTIONS}
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* Quick Spec Chips */}
                  <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                    <div className="rounded-xl border border-border/80 bg-muted/30 dark:bg-zinc-900/60 px-3 py-2.5 flex items-center gap-2.5">
                      <div className="size-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <SlidersHorizontal className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">
                          จำนวนข้อ
                        </div>
                        <div className="text-sm font-semibold text-foreground">
                          {TOTAL_QUESTIONS} ข้อ
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-border/80 bg-muted/30 dark:bg-zinc-900/60 px-3 py-2.5 flex items-center gap-2.5">
                      <div className="size-8 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                        <Timer className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">
                          เวลาต่อข้อ
                        </div>
                        <div className="text-sm font-semibold text-foreground">
                          {SECONDS_PER_QUESTION} วินาที
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-border/80 bg-muted/30 dark:bg-zinc-900/60 px-3 py-2.5 flex items-center gap-2.5">
                      <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <Sparkles className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">
                          เฉลยละเอียด
                        </div>
                        <div className="text-sm font-semibold text-foreground">
                          ครบทุกข้อ
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Mode Selector Cards */}
                  <div className="space-y-3">
                    <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      เลือกรูปแบบการทดสอบ
                    </Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {MODE_OPTIONS.map((opt) => {
                        const selected = quizMode === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setQuizMode(opt.id)}
                            className={`group relative text-left rounded-2xl border p-4 transition-all duration-200 cursor-pointer flex items-start gap-3.5 ${
                              selected
                                ? opt.activeRing
                                : "border-border bg-background/60 dark:bg-zinc-900/40 hover:bg-muted/50 hover:border-foreground/20"
                            }`}
                          >
                            <div className="shrink-0 mt-0.5">
                              {renderModeIcon(opt.icon)}
                            </div>
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-sm text-foreground">
                                  {opt.title}
                                </span>
                                <span
                                  className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${opt.accent}`}
                                >
                                  {opt.badge}
                                </span>
                              </div>
                              <p className="text-xs text-muted-foreground leading-relaxed">
                                {opt.subtitle}
                              </p>
                            </div>
                            {selected && (
                              <span className="absolute -top-2 -right-2 size-5 rounded-full bg-foreground text-background flex items-center justify-center shadow-sm">
                                <Check className="size-3 stroke-[3]" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Sub-option for Reverse Color-Code Mode: 4-Band / 5-Band / Mixed */}
                    {quizMode === "reverse" && (
                      <div className="rounded-2xl border border-rose-500/25 bg-rose-500/[0.05] p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                            เลือกจำนวนแถบสีสำหรับโหมด Reverse:
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          {(
                            [
                              { id: "4", label: "4 แถบสี" },
                              { id: "5", label: "5 แถบสี" },
                              { id: "mixed", label: "สุ่ม (4 และ 5)" },
                            ] as { id: ReverseBandOption; label: string }[]
                          ).map((bandOpt) => {
                            const active = reverseBandOption === bandOpt.id;
                            return (
                              <button
                                key={bandOpt.id}
                                type="button"
                                onClick={() => setReverseBandOption(bandOpt.id)}
                                className={`h-9 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                                  active
                                    ? "bg-rose-600 text-white border-rose-500 shadow-xs"
                                    : "bg-background/80 dark:bg-zinc-900/70 text-foreground border-border hover:border-rose-500/40"
                                }`}
                              >
                                {bandOpt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Compact Tips */}
                  <div className="rounded-xl border border-border/70 bg-muted/25 dark:bg-zinc-900/40 px-4 py-3 flex items-start gap-2.5 text-xs text-muted-foreground">
                    <Info className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                    <p className="leading-relaxed">
                      สามารถพิมพ์ตัวย่อหน่วยได้ เช่น{" "}
                      <code className="font-mono font-semibold text-foreground bg-muted px-1 py-0.5 rounded">
                        1.5k
                      </code>{" "}
                      แทน 1,500 Ω หรือ{" "}
                      <code className="font-mono font-semibold text-foreground bg-muted px-1 py-0.5 rounded">
                        2.2M
                      </code>{" "}
                      แทน 2,200,000 Ω หากหมดเวลาในข้อนั้นจะถือว่าผิดและข้ามไปข้อถัดไปอัตโนมัติ
                    </p>
                  </div>

                  {/* Start CTA */}
                  <Button
                    onClick={startQuiz}
                    size="lg"
                    className="w-full h-12 rounded-xl text-base font-semibold shadow-lg cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Play className="size-4 fill-current" />
                    <span>เริ่มทำแบบทดสอบ ({activeModeMeta.title})</span>
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== PLAYING STATE ==================== */}
          {gameState === "playing" &&
            questions.length > 0 &&
            currentQuestion && (
              <div className="space-y-4 sm:space-y-5">
                {/* Top HUD Bar */}
                <div className="rounded-2xl border border-border bg-card/90 backdrop-blur-sm px-4 py-3 shadow-sm space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    {/* Left: Exit + Question Counter */}
                    <div className="flex items-center gap-2.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setGameState("idle")}
                        className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        <ArrowLeft className="size-3.5 mr-1" />
                        <span className="hidden sm:inline">เปลี่ยนโหมด</span>
                      </Button>
                      <div className="h-4 w-px bg-border" />
                      <span className="text-sm font-semibold text-foreground">
                        ข้อที่ {currentIndex + 1}
                        <span className="text-muted-foreground font-normal">
                          /{TOTAL_QUESTIONS}
                        </span>
                      </span>
                      <Badge
                        variant="outline"
                        className="text-[11px] font-medium"
                      >
                        {currentQuestion.multimeterData
                          ? `มัลติมิเตอร์ • ${currentQuestion.multimeterData.range.name}`
                          : currentQuestion.isReverse
                            ? `เลือกแถบสี (${currentQuestion.bands}-Band)`
                            : `${currentQuestion.bands}-Band`}
                      </Badge>
                    </div>

                    {/* Right: Score + Countdown Pill */}
                    <div className="flex items-center gap-2.5 ml-auto">
                      <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3 py-1 text-xs">
                        <Trophy className="size-3.5 text-amber-500" />
                        <span className="text-muted-foreground hidden sm:inline">
                          คะแนน
                        </span>
                        <span className="font-mono font-bold text-foreground">
                          {score}
                        </span>
                      </div>

                      <div
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-mono font-bold ${
                          timeLeft <= 5
                            ? "border-rose-500/40 bg-rose-500/10 text-rose-500 animate-pulse"
                            : timeLeft <= 10
                              ? "border-amber-500/40 bg-amber-500/10 text-amber-500"
                              : "border-border bg-muted/50 text-foreground"
                        }`}
                      >
                        <Clock className="size-3.5" />
                        <span>{timeLeft}s</span>
                      </div>
                    </div>
                  </div>

                  {/* Segmented 10-Step Progress Dots */}
                  <div className="grid grid-cols-10 gap-1.5">
                    {Array.from({ length: TOTAL_QUESTIONS }).map((_, idx) => {
                      const pastAttempt = attempts[idx];
                      const isCurrent = idx === currentIndex;
                      let pillClass = "bg-muted";
                      if (pastAttempt) {
                        pillClass = pastAttempt.isCorrect
                          ? "bg-emerald-500"
                          : "bg-rose-500/80";
                      } else if (isCurrent) {
                        pillClass = "bg-foreground animate-pulse";
                      }
                      return (
                        <div
                          key={idx}
                          className={`h-1.5 rounded-full transition-all duration-300 ${pillClass}`}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Main Quiz Workspace Card */}
                <div className="relative overflow-hidden rounded-3xl border border-border bg-card/90 backdrop-blur-md shadow-xl">
                  <ElectronicsBackdrop variant="card" />
                  {/* Sleek Full-Width Countdown Strip */}
                  <div className="relative z-10 w-full h-1.5 bg-muted/70 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-1000 ease-linear ${timerColorClass}`}
                      style={{ width: `${timerPercent}%` }}
                    />
                  </div>

                  <div className="relative z-10 p-4 sm:p-6 lg:p-8">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 lg:gap-8 items-center">
                      {/* Visual Stage (Left on Desktop) */}
                      <div className="lg:col-span-7 flex flex-col justify-center space-y-3">
                        <div className="relative rounded-2xl border border-border/70 bg-muted/25 dark:bg-zinc-950/60 p-3 sm:p-5 min-h-[140px] sm:min-h-[210px] flex flex-col items-center justify-center gap-3">
                          {currentQuestion.isReverse && (
                            <div className="w-full rounded-2xl border border-rose-500/25 bg-rose-500/[0.06] px-4 py-3 text-center space-y-1">
                              <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 block">
                                จงเลือกแถบสีของตัวต้านทาน ({currentQuestion.bands} แถบสี) ให้ตรงกับค่า
                              </span>
                              <div className="text-2xl sm:text-3xl font-black font-mono tracking-tight text-foreground">
                                {currentQuestion.formatted}{" "}
                                <span className="text-base sm:text-lg font-bold text-amber-600 dark:text-amber-400">
                                  ±{currentQuestion.tolerance}%
                                </span>
                              </div>
                            </div>
                          )}

                          <div
                            className={`w-full ${isImageLoaded ? "block" : "hidden"}`}
                          >
                            {currentQuestion.multimeterData ? (
                              <MultimeterPreview
                                range={currentQuestion.multimeterData.range}
                                pointerValue={
                                  currentQuestion.multimeterData.pointerValue
                                }
                                onLoad={handleImageLoad}
                              />
                            ) : (
                              <ResistorPreview
                                colors={
                                  currentQuestion.isReverse
                                    ? selectedBands
                                    : currentQuestion.colors || []
                                }
                                onLoad={handleImageLoad}
                                showBandLabels
                              />
                            )}
                          </div>

                          {!isImageLoaded && (
                            <div className="flex flex-col items-center justify-center space-y-2.5 py-6">
                              <Loader2 className="size-7 text-primary animate-spin" />
                              <span className="text-xs text-muted-foreground">
                                กำลังเตรียมโจทย์...
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Subtle Orientation / Reading Hint */}
                        <div className="flex items-center justify-between text-[11px] text-muted-foreground px-1">
                          <span>
                            {currentQuestion.multimeterData
                              ? "สังเกตย่านวัดที่ตั้งไว้แล้วอ่านค่าตามแนวเข็ม"
                              : currentQuestion.isReverse
                                ? "แตะเลือกสีทีละแถบ ระบบจะเลื่อนไปยังแถบถัดไปให้อัตโนมัติ"
                                : "อ่านแถบสีจากซ้ายไปขวา (แถบความคลาดเคลื่อนอยู่ด้านขวา)"}
                          </span>
                          <span
                            className={`hidden sm:inline font-mono font-semibold ${timerTextClass}`}
                          >
                            เหลือเวลา {timeLeft} วินาที
                          </span>
                        </div>
                      </div>

                      {/* Answer Panel (Right on Desktop) */}
                      <div className="lg:col-span-5 w-full max-w-md mx-auto lg:max-w-none space-y-4">
                        <div className="rounded-2xl border border-border/80 bg-muted/20 dark:bg-zinc-900/50 p-4 sm:p-5 space-y-4">
                          {currentQuestion.isReverse ? (
                            <ResistorBandPicker
                              bandCount={currentQuestion.bands || 4}
                              selectedBands={selectedBands}
                              onChange={setSelectedBands}
                              questionKey={currentIndex}
                            />
                          ) : (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <Label
                                htmlFor="answer-input"
                                className="text-sm font-semibold text-foreground"
                              >
                                {currentQuestion.multimeterData
                                  ? currentQuestion.multimeterData.range
                                      .type === "OHM"
                                    ? "ค่าความต้านทาน"
                                    : "ค่าแรงดันไฟฟ้า"
                                  : "ค่าความต้านทาน"}
                              </Label>
                              <Badge
                                variant="secondary"
                                className="font-mono text-xs"
                              >
                                {currentQuestion.multimeterData
                                  ? currentQuestion.multimeterData.range
                                      .type === "OHM"
                                    ? "หน่วย Ω"
                                    : "หน่วย V"
                                  : "หน่วย Ω"}
                              </Badge>
                            </div>

                            <Input
                              id="answer-input"
                              ref={inputRef}
                              type="text"
                              inputMode={
                                !isMobileViewport || useNativeKeyboard
                                  ? "text"
                                  : "none"
                              }
                              readOnly={isMobileViewport && !useNativeKeyboard}
                              placeholder={
                                currentQuestion.multimeterData
                                  ? "เช่น 1k, 50, 2.5"
                                  : "เช่น 150, 4.7k, 1M"
                              }
                              value={userAnswer}
                              onChange={(e) => setUserAnswer(e.target.value)}
                              className="h-12 text-lg font-mono font-bold tracking-wide bg-background"
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleNext();
                              }}
                            />

                            <AnswerKeypad
                              value={userAnswer}
                              onChange={setUserAnswer}
                              useNativeKeyboard={useNativeKeyboard}
                              onToggleNativeKeyboard={() =>
                                setUseNativeKeyboard((v) => !v)
                              }
                            />

                            <p className="hidden lg:block text-[11px] text-muted-foreground">
                              กด{" "}
                              <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border font-mono text-[10px]">
                                Enter
                              </kbd>{" "}
                              เพื่อส่งคำตอบได้ทันที • รองรับตัวย่อ{" "}
                              <span className="font-mono font-semibold text-foreground">
                                k
                              </span>
                              ,{" "}
                              <span className="font-mono font-semibold text-foreground">
                                M
                              </span>
                            </p>
                          </div>
                          )}

                          {/* Action Buttons */}
                          <div className="flex items-center gap-2 pt-1">
                            <Button
                              type="button"
                              variant="outline"
                              onClick={handleSkip}
                              className="h-11 px-3.5 text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
                              title="ข้ามข้อนี้"
                            >
                              <SkipForward className="size-4" />
                              <span className="sr-only sm:not-sr-only sm:ml-1.5 text-xs">
                                ข้าม
                              </span>
                            </Button>
                            <Button
                              onClick={handleNext}
                              className="flex-1 h-11 font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <span>
                                {currentIndex === TOTAL_QUESTIONS - 1
                                  ? "ส่งคำตอบและตรวจคะแนน"
                                  : "บันทึกและข้อถัดไป"}
                              </span>
                              <ArrowRight className="size-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

          {/* ==================== ENDED STATE (RESULTS SUMMARY) ==================== */}
          {gameState === "ended" && (
            <div className="max-w-3xl mx-auto space-y-6">
              {/* Score Hero Card */}
              <div className="relative overflow-hidden rounded-3xl border border-border bg-card/90 backdrop-blur-md shadow-xl">
                <ElectronicsBackdrop variant="card" />
                <div className="relative z-10 p-6 sm:p-8">
                  <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-8">
                    {/* Circular Score Gauge */}
                    <div className="relative size-36 shrink-0 flex items-center justify-center">
                      <svg className="size-full -rotate-90" viewBox="0 0 120 120">
                        <circle
                          cx="60"
                          cy="60"
                          r="50"
                          fill="none"
                          stroke="currentColor"
                          className="text-muted/60"
                          strokeWidth="10"
                        />
                        <circle
                          cx="60"
                          cy="60"
                          r="50"
                          fill="none"
                          stroke={getVerdict(score).ring}
                          strokeWidth="10"
                          strokeLinecap="round"
                          strokeDasharray={2 * Math.PI * 50}
                          strokeDashoffset={
                            2 *
                            Math.PI *
                            50 *
                            (1 - score / TOTAL_QUESTIONS)
                          }
                          className="transition-all duration-700 ease-out"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-3xl font-bold font-mono tracking-tight text-foreground">
                          {score}
                          <span className="text-base font-normal text-muted-foreground">
                            /{TOTAL_QUESTIONS}
                          </span>
                        </span>
                        <span className="text-[11px] font-medium text-muted-foreground">
                          {Math.round((score / TOTAL_QUESTIONS) * 100)}%
                        </span>
                      </div>
                    </div>

                    {/* Verdict + Stat Chips */}
                    <div className="flex-1 text-center sm:text-left space-y-3">
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <Badge variant="outline" className="text-xs">
                          โหมด: {activeModeMeta.title}
                        </Badge>
                        {isNewRecord && (
                          <Badge className="bg-amber-500 text-zinc-950 hover:bg-amber-500 text-xs font-semibold gap-1">
                            <Trophy className="size-3" />
                            สถิติใหม่!
                          </Badge>
                        )}
                      </div>

                      <div>
                        <h2
                          className={`text-2xl sm:text-3xl font-bold tracking-tight ${getVerdict(score).color}`}
                        >
                          {getVerdict(score).title}
                        </h2>
                        <p className="text-sm text-muted-foreground mt-1">
                          {getVerdict(score).text}
                        </p>
                      </div>

                      <div className="grid grid-cols-3 gap-2.5 pt-1">
                        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] px-3 py-2 text-center">
                          <div className="text-lg font-bold font-mono text-emerald-600 dark:text-emerald-400">
                            {correctCount}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            ตอบถูก
                          </div>
                        </div>
                        <div className="rounded-xl border border-rose-500/20 bg-rose-500/[0.06] px-3 py-2 text-center">
                          <div className="text-lg font-bold font-mono text-rose-600 dark:text-rose-400">
                            {wrongCount}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            ตอบผิด/ข้าม
                          </div>
                        </div>
                        <div className="rounded-xl border border-amber-500/20 bg-amber-500/[0.06] px-3 py-2 text-center">
                          <div className="text-lg font-bold font-mono text-amber-600 dark:text-amber-400">
                            {timeoutCount}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            หมดเวลา
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-6 mt-6 border-t border-border">
                    <Button
                      onClick={startQuiz}
                      className="h-11 rounded-xl font-semibold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <RotateCcw className="size-4" />
                      <span>ทำอีกครั้ง</span>
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setGameState("idle")}
                      className="h-11 rounded-xl font-medium flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <SlidersHorizontal className="size-4" />
                      <span>เปลี่ยนโหมด</span>
                    </Button>
                    <Link href="/" className="w-full block">
                      <Button
                        variant="outline"
                        className="w-full h-11 rounded-xl font-medium flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Home className="size-4" />
                        <span>กลับหน้าหลัก</span>
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>

              {/* Detailed Breakdown Section */}
              <div className="rounded-3xl border border-border bg-card/90 backdrop-blur-md shadow-lg p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h3 className="text-base font-semibold text-foreground">
                    เฉลยและวิธีคำนวณแต่ละข้อ
                  </h3>

                  {/* Filter Pills */}
                  <div className="inline-flex items-center gap-1 rounded-xl bg-muted/60 p-1 border border-border/70 self-start sm:self-auto">
                    {(
                      [
                        { id: "all", label: `ทั้งหมด (${attempts.length})` },
                        { id: "correct", label: `ถูก (${correctCount})` },
                        { id: "wrong", label: `ผิด (${wrongCount})` },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setReviewFilter(tab.id)}
                        className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                          reviewFilter === tab.id
                            ? "bg-background text-foreground shadow-xs"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredAttempts.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
                    ไม่มีรายการในหมวดหมู่นี้
                  </div>
                ) : (
                  <Accordion className="w-full flex flex-col gap-2.5">
                    {filteredAttempts.map(({ attempt, originalIndex }) => {
                      const isCorrect = attempt.isCorrect;
                      const isTimeout = attempt.isTimeout;
                      const isMultimeter = Boolean(
                        attempt.question.multimeterData
                      );

                      return (
                        <AccordionItem
                          key={originalIndex}
                          value={`item-${originalIndex}`}
                          className="bg-background/60 dark:bg-zinc-900/50 border border-border rounded-2xl px-4 py-0.5 overflow-hidden"
                        >
                          <div className="flex items-center justify-between gap-3 w-full">
                            <div className="flex items-center gap-3 py-3 min-w-0">
                              {isCorrect ? (
                                <div className="size-8 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/25 flex items-center justify-center shrink-0">
                                  <CheckCircle2 className="size-4" />
                                </div>
                              ) : (
                                <div className="size-8 rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/25 flex items-center justify-center shrink-0">
                                  <XCircle className="size-4" />
                                </div>
                              )}

                              <div className="min-w-0">
                                <h4 className="text-sm font-semibold text-foreground truncate">
                                  ข้อที่ {originalIndex + 1}:{" "}
                                  {isMultimeter
                                    ? `มัลติมิเตอร์ (${attempt.question.multimeterData?.range.name})`
                                    : attempt.question.isReverse
                                      ? `เลือกแถบสี (${attempt.question.formatted} ±${attempt.question.tolerance}%)`
                                      : `ตัวต้านทานแบบ ${attempt.question.bands} แถบสี`}
                                </h4>
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5 text-xs text-muted-foreground">
                                  <span>
                                    ตอบ:{" "}
                                    <span
                                      className={`font-mono font-semibold ${
                                        isCorrect
                                          ? "text-emerald-600 dark:text-emerald-400"
                                          : "text-rose-600 dark:text-rose-400"
                                      }`}
                                    >
                                      {attempt.userAnswer}
                                    </span>
                                  </span>
                                  <span>•</span>
                                  <span>
                                    เฉลย:{" "}
                                    <span className="font-mono text-foreground font-semibold">
                                      {isMultimeter
                                        ? attempt.question.formatted
                                        : attempt.question.isReverse &&
                                            attempt.question.colors
                                          ? formatBandNamesTh(
                                              attempt.question.colors
                                            )
                                          : formatValue(
                                              attempt.question.resistance || 0
                                            )}
                                    </span>
                                  </span>
                                  {isTimeout && (
                                    <Badge
                                      variant="destructive"
                                      className="h-4.5 rounded py-0 px-1.5 text-[10px] font-medium leading-none"
                                    >
                                      หมดเวลา
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            </div>

                            <AccordionTrigger className="hover:no-underline py-3 text-xs text-muted-foreground hover:text-foreground font-medium cursor-pointer shrink-0">
                              ดูวิธีคิด
                            </AccordionTrigger>
                          </div>

                          <AccordionContent className="pb-4 border-t border-border/70 pt-3 space-y-3">
                            {attempt.question.colors && (
                              <div className="space-y-2">
                                <div className="max-w-md mx-auto">
                                  <ResistorPreview
                                    colors={attempt.question.colors}
                                  />
                                </div>
                                <div className="flex items-center justify-center gap-1.5 flex-wrap">
                                  <span className="text-[11px] text-muted-foreground mr-1">
                                    แถบสี:
                                  </span>
                                  {attempt.question.colors.map(
                                    (color, colorIdx) => {
                                      const info = COLOR_MAP[color];
                                      return (
                                        <Tooltip key={colorIdx}>
                                          <TooltipTrigger className="cursor-pointer bg-transparent border-0 p-0 flex items-center justify-center">
                                            <div
                                              className="size-3.5 rounded-full border border-black/15 dark:border-white/25 shadow-xs"
                                              style={{
                                                backgroundColor:
                                                  info?.hex || "#000",
                                              }}
                                            />
                                          </TooltipTrigger>
                                          <TooltipContent className="bg-popover text-popover-foreground border text-[11px] py-1 px-2">
                                            {colorIdx + 1}. {info?.nameEn} (
                                            {info?.nameTh})
                                          </TooltipContent>
                                        </Tooltip>
                                      );
                                    }
                                  )}
                                </div>
                              </div>
                            )}
                            {getExplanation(attempt.question)}
                          </AccordionContent>
                        </AccordionItem>
                      );
                    })}
                  </Accordion>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </TooltipProvider>
  );
}
