"use client";

import React, { useState, useEffect, useCallback, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import ResistorPreview from "@/components/ResistorPreview";
import ResistorBandPicker from "@/components/ResistorBandPicker";
import MultimeterPreview from "@/components/MultimeterPreview";
import AnswerKeypad, { useIsMobileViewport } from "@/components/AnswerKeypad";
import { generateMultimeterQuestion, parseMultimeterAnswer, MultimeterQuestion } from "@/lib/multimeter";
import {
  digits, multipliers, tolerances,
  calculate4Band, calculate5Band,
  parseTextAnswer,
  isReverseBandAnswerCorrect,
  generateResistorChoices,
} from "@/lib/resistor";
import { generateMultimeterChoices } from "@/lib/multimeter";
import { generateSeededQuestions } from "@/lib/seededQuestions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { submitQuizAction } from "@/app/actions/classroom";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  ShieldAlert, Maximize, AlertTriangle, Clock, ArrowRight, Loader2, CheckCircle2, Bell
} from "lucide-react";

interface Question {
  id?: string;
  text?: string;
  type?: "CHOICE" | "TEXT";
  options?: string[];
  correctAnswer?: string;
  bands?: 4 | 5;
  colors?: string[];
  resistance?: number;
  formatted: string;
  tolerance?: number;
  multimeterData?: MultimeterQuestion;
  choices?: string[];
}

interface UserAttempt {
  question: Question;
  userAnswer: string;
  isCorrect: boolean;
  isTimeout: boolean;
}

interface ExamQuizProps {
  assignment: {
    id: string;
    classroomId: string;
    title: string;
    description: string | null;
    bandType: string;
    assignmentType?: string;
    questionCount: number;
    allowMobile?: boolean;
    dueDate?: Date | string | null;
    questionMode?: string;
    multimeterMode?: string;
  };
  userId: string;
}


export default function ExamQuiz({ assignment, userId }: ExamQuizProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [isMobileDevice, setIsMobileDevice] = useState(false);
  useEffect(() => {
    const checkMobile = () => {
      const userAgent = navigator.userAgent || navigator.vendor || (window as any).opera;
      const mobileRegex = /android|webos|iphone|ipad|ipod|blackberry|iemobile|operamini/i;
      const isScreenSmall = window.innerWidth < 768;
      return mobileRegex.test(userAgent) || isScreenSmall;
    };
    setIsMobileDevice(checkMobile());
  }, []);

  const [gameState, setGameState] = useState<"intro" | "playing" | "submitting" | "violationAlert">("intro");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState("");
  const [selectedBands, setSelectedBands] = useState<string[]>(
    Array(assignment.bandType === "5" ? 5 : 4).fill("")
  );
  const [attempts, setAttempts] = useState<UserAttempt[]>([]);
  
  const [overallTimeLeft, setOverallTimeLeft] = useState<number | null>(null);
  const [examStartTime, setExamStartTime] = useState<number | null>(null);

  // Initialize timer based on dueDate
  useEffect(() => {
    if (assignment.dueDate) {
      const updateTimer = () => {
        const dueTime = new Date(assignment.dueDate!).getTime();
        const now = Date.now();
        const diffSeconds = Math.max(0, Math.floor((dueTime - now) / 1000));
        setOverallTimeLeft(diffSeconds);
      };
      updateTimer();
    }
  }, [assignment.dueDate]);
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Anti-cheat state
  const [violations, setViolations] = useState(0);
  const [isAutoSubmitted, setIsAutoSubmitted] = useState(false);
  const maxViolations = 3;
  const [warningCountdown, setWarningCountdown] = useState(15);
  const shownWarningIdsRef = useRef<Set<string>>(new Set());
  const [activeTeacherWarning, setActiveTeacherWarning] = useState<{ id: string; message: string } | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const processingRef = useRef(false);
  const isMobileViewport = useIsMobileViewport();
  const [useNativeKeyboard, setUseNativeKeyboard] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Generate questions
  const generateQuestions = useCallback(() => {
    return generateSeededQuestions(
      userId,
      assignment.id,
      assignment.assignmentType || "RESISTOR",
      assignment.questionCount,
      assignment.questionMode || "INPUT",
      assignment.bandType,
      assignment.multimeterMode || "ALL"
    );
  }, [assignment, userId]);

  const reportViolationToServer = async (type: string, details?: string) => {
    try {
      await fetch("/api/exam/violation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assignmentId: assignment.id, type, details }),
      });
    } catch (e) {
      console.error("Failed to report violation", e);
    }
  };
  const submitExam = useCallback((finalAttempts: UserAttempt[], autoSub: boolean, currentVio: number) => {
    // Clear localStorage on submit
    localStorage.removeItem(`exam_started_${assignment.id}`);
    localStorage.removeItem(`exam_violations_${assignment.id}`);
    localStorage.removeItem(`exam_attempts_${assignment.id}`);
    localStorage.removeItem(`exam_start_time_${assignment.id}`);

    setGameState("submitting");
    const finalScore = finalAttempts.filter((a) => a.isCorrect).length;

    startTransition(async () => {
      const res = await submitQuizAction(
        assignment.id,
        finalScore,
        finalAttempts,
        currentVio,
        autoSub
      );
      if (res.success) {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
        router.push(`/classroom/${assignment.classroomId}/assignment/${assignment.id}/submission/${res.data.id}`);
        router.refresh();
      } else {
        setError(res.error || "เกิดข้อผิดพลาดในการส่งคำตอบ");
        setGameState("playing");
      }
    });
  }, [assignment, router]);

  // Recover exam session after reload/refresh
  useEffect(() => {
    if (typeof window === "undefined") return;

    const hasStarted = localStorage.getItem(`exam_started_${assignment.id}`) === "true";
    if (hasStarted) {
      const savedViolations = parseInt(localStorage.getItem(`exam_violations_${assignment.id}`) || "0", 10);
      let savedAttempts: UserAttempt[] = [];
      try {
        savedAttempts = JSON.parse(localStorage.getItem(`exam_attempts_${assignment.id}`) || "[]");
      } catch (e) {
        console.error("Failed to parse saved attempts", e);
      }

      const savedStartTime = parseInt(localStorage.getItem(`exam_start_time_${assignment.id}`) || "0", 10);
      if (savedStartTime > 0) {
        setExamStartTime(savedStartTime);
      }

      const q = generateQuestions();
      setQuestions(q);
      setCurrentIndex(savedAttempts.length);
      setAttempts(savedAttempts);

      const currentViolations = savedViolations + 1;
      setViolations(currentViolations);
      localStorage.setItem(`exam_violations_${assignment.id}`, String(currentViolations));

      // Report reload violation
      reportViolationToServer("PAGE_RELOAD", `ผู้สอบทุจริตด้วยการรีโหลดหน้าเว็บ (ความผิดครั้งที่ ${currentViolations})`);

      if (currentViolations >= maxViolations) {
        setIsAutoSubmitted(true);
        submitExam(savedAttempts, true, currentViolations);
      } else {
        setGameState("violationAlert");
      }
    }
  }, [assignment.id, generateQuestions, submitExam]);

  const handleViolation = useCallback((type: string) => {
    if (gameState !== "playing" || isTransitioning) return;

    // Calculate elapsed seconds since exam started
    const elapsedSeconds = examStartTime ? Math.max(0, Math.floor((Date.now() - examStartTime) / 1000)) : 0;
    const formatElapsed = (sec: number) => {
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
    };
    const timeText = `ผ่านไป ${formatElapsed(elapsedSeconds)} นาที`;

    let desc = "";
    if (type === "TAB_SWITCH") desc = "สลับหน้าจอ (พับหน้าจอ / เปิดแท็บอื่น)";
    else if (type === "FULLSCREEN_EXIT") desc = "ออกจากโหมดเต็มจอ";
    else if (type === "COPY_PASTE") desc = "พยายามคัดลอก หรือ วางข้อความ";
    else if (type === "CONTEXT_MENU") desc = "พยายามคลิกขวาเปิดคอนเท็กซ์เมนู";
    else if (type === "BACK_BUTTON_EXIT") desc = "พยายามกดย้อนกลับ หรือปัดหน้าจอเพื่อออกจากห้องสอบ";

    const details = `${timeText} - ${desc}`;
    reportViolationToServer(type, details);
    
    setViolations(prev => {
       const current = prev + 1;
       localStorage.setItem(`exam_violations_${assignment.id}`, String(current));
       if (current >= maxViolations) {
         setIsAutoSubmitted(true);
         submitExam(attempts, true, current);
       }
       return current;
    });

    setGameState("violationAlert");
  }, [gameState, attempts, submitExam, examStartTime, isTransitioning]);

  // Anti-Cheat Listeners
  useEffect(() => {
    if (gameState !== "playing" && gameState !== "violationAlert") return;

    // Push dummy state to capture browser back clicks
    window.history.pushState(null, "", window.location.href);

    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        handleViolation("TAB_SWITCH");
      }
    };
    
    const handleBlur = () => {
      handleViolation("TAB_SWITCH");
    };

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        handleViolation("FULLSCREEN_EXIT");
      }
    };

    const blockDefault = (e: Event) => {
      e.preventDefault();
      handleViolation("CONTEXT_MENU");
    };

    const blockCopy = (e: Event) => {
      e.preventDefault();
      handleViolation("COPY_PASTE");
    };

    const handlePopState = (e: PopStateEvent) => {
      // Re-push history state to prevent navigation
      window.history.pushState(null, "", window.location.href);
      handleViolation("BACK_BUTTON_EXIT");
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "คุณแน่ใจหรือไม่ว่าต้องการออกจากหน้าสอบ? การปิดหน้าต่างนี้จะถูกบันทึกเป็นการละเมิดกฎ";
      return e.returnValue;
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", handleBlur);
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("contextmenu", blockDefault);
    document.addEventListener("copy", blockCopy);
    document.addEventListener("paste", blockCopy);
    window.addEventListener("popstate", handlePopState);
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleBlur);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("contextmenu", blockDefault);
      document.removeEventListener("copy", blockCopy);
      document.removeEventListener("paste", blockCopy);
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [gameState, handleViolation]);


  // Timer countdown
  useEffect(() => {
    if (gameState !== "playing" || overallTimeLeft === null) return;

    const timer = setInterval(() => {
      setOverallTimeLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          clearInterval(timer);
          submitExam(attempts, true, violations);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [gameState, overallTimeLeft, submitExam, attempts, violations]);

  // Countdown during violation alert (Auto-Submit if ignored/inactive)
  useEffect(() => {
    if (gameState !== "violationAlert") {
      setWarningCountdown(15);
      return;
    }

    const timer = setInterval(() => {
      setWarningCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setIsAutoSubmitted(true);
          submitExam(attempts, true, violations);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [gameState, attempts, submitExam, violations]);

  // Listen for teacher warnings in real time via Supabase Realtime
  useEffect(() => {
    if (gameState !== "playing" && gameState !== "violationAlert") return;

    const checkWarnings = async () => {
      try {
        const res = await fetch(`/api/exam/violation?assignmentId=${assignment.id}`);
        const data = await res.json();
        if (data.success && data.warnings) {
          const newWarning = data.warnings.find((w: any) => !shownWarningIdsRef.current.has(w.id));
          if (newWarning) {
            setActiveTeacherWarning({ id: newWarning.id, message: newWarning.details || "กรุณาตั้งใจทำข้อสอบ" });
            setGameState("violationAlert");
          }
        }
      } catch (e) {
        console.error("Failed to fetch teacher warnings:", e);
      }
    };

    checkWarnings();

    const supabase = createSupabaseBrowserClient();
    const channel = supabase
      .channel(`exam-warnings-${assignment.id}-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "exam_violations",
          filter: `assignment_id=eq.${assignment.id}`,
        },
        (payload) => {
          const row = payload.new as any;
          if (
            row &&
            row.student_id === userId &&
            row.type === "TEACHER_WARNING" &&
            !shownWarningIdsRef.current.has(row.id)
          ) {
            setActiveTeacherWarning({
              id: row.id,
              message: row.details || "กรุณาตั้งใจทำข้อสอบ",
            });
            setGameState("violationAlert");
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [gameState, assignment.id, userId]);

  const resumeExam = () => {
    setIsTransitioning(true);
    
    if (containerRef.current && containerRef.current.requestFullscreen && !document.fullscreenElement) {
      containerRef.current.requestFullscreen()
        .then(() => {
          setGameState("playing");
          setTimeout(() => setIsTransitioning(false), 2000);
        })
        .catch((err) => {
          console.error("Fullscreen failed:", err);
          setGameState("playing");
          setTimeout(() => setIsTransitioning(false), 2000);
        });
    } else {
      setGameState("playing");
      setTimeout(() => setIsTransitioning(false), 2000);
    }
  };

  const acknowledgeTeacherWarning = () => {
    if (activeTeacherWarning) {
      shownWarningIdsRef.current.add(activeTeacherWarning.id);
      setActiveTeacherWarning(null);
    }
    
    // Resume game & re-enter fullscreen
    resumeExam();
  };


  const startExamState = () => {
    const nowTime = Date.now();
    setQuestions(generateQuestions());
    setCurrentIndex(0);
    setUserAnswer("");
    setAttempts([]);
    setGameState("playing");
    setIsImageLoaded(false);
    setExamStartTime(nowTime); // Record starting timestamp

    localStorage.setItem(`exam_started_${assignment.id}`, "true");
    localStorage.setItem(`exam_violations_${assignment.id}`, "0");
    localStorage.setItem(`exam_attempts_${assignment.id}`, JSON.stringify([]));
    localStorage.setItem(`exam_start_time_${assignment.id}`, String(nowTime));
  };

  const enterFullscreenAndStart = () => {
    if (containerRef.current && containerRef.current.requestFullscreen) {
      containerRef.current.requestFullscreen().then(() => {
        startExamState();
      }).catch((err) => {
        // Fallback for browsers that block it or fail (e.g. mobile permissions)
        console.warn("Fullscreen failed or not supported, starting anyway.", err);
        startExamState();
      });
    } else {
      // Fallback for iOS Safari which doesn't support requestFullscreen on elements
      console.warn("Fullscreen API not supported on this browser/device, starting anyway.");
      startExamState();
    }
  };

  const saveAttemptAndProceed = useCallback((answer: string) => {
    if (gameState !== "playing") return;
    if (processingRef.current) return;

    const currentQuestion = questions[currentIndex];
    if (!currentQuestion) return;

    processingRef.current = true;
    const cleanAnswer = answer.trim();

    let isCorrect = false;
    if (cleanAnswer) {
      if (assignment.assignmentType === "MULTIMETER" && currentQuestion.multimeterData) {
        const parsed = parseMultimeterAnswer(cleanAnswer, currentQuestion.multimeterData.range.type as "DCV" | "ACV" | "OHM" | "DCmA");
        if (parsed !== null) {
          const diff = Math.abs(parsed - currentQuestion.multimeterData.value);
          isCorrect = diff <= 0.001; 
        }
      } else if (assignment.assignmentType === "RESISTOR_REVERSE") {
        if (currentQuestion.resistance !== undefined) {
          isCorrect = isReverseBandAnswerCorrect(
            cleanAnswer,
            currentQuestion.resistance,
            currentQuestion.tolerance ?? 5,
            (currentQuestion.bands || 4) as 4 | 5
          );
        }
      } else {
        const parsed = parseTextAnswer(cleanAnswer);
        if (parsed !== null && currentQuestion.resistance !== undefined) {
          const diff = Math.abs(parsed - currentQuestion.resistance);
          const limit = 0.01 * currentQuestion.resistance;
          isCorrect = diff <= limit;
        }
      }
    }

    const newAttempt: UserAttempt = {
      question: currentQuestion,
      userAnswer: cleanAnswer || "ข้าม",
      isCorrect,
      isTimeout: false,
    };

    const nextAttempts = [...attempts, newAttempt];
    setAttempts(nextAttempts);
    localStorage.setItem(`exam_attempts_${assignment.id}`, JSON.stringify(nextAttempts));

    if (nextAttempts.length === assignment.questionCount) {
      submitExam(nextAttempts, false, violations);
    } else {
      setCurrentIndex((prev) => prev + 1);
      setUserAnswer("");
      setSelectedBands(Array(assignment.bandType === "5" ? 5 : 4).fill(""));
      setIsImageLoaded(false);
    }
    
    // Give react time to render before resetting ref
    setTimeout(() => {
      processingRef.current = false;
      if (typeof window !== "undefined" && window.innerWidth >= 1024) {
        inputRef.current?.focus();
      }
    }, 50);
  }, [questions, currentIndex, gameState, attempts, assignment, submitExam, violations]);

  const handleNext = () => {
    saveAttemptAndProceed(userAnswer);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleNext();
    }
  };

  const currentQuestion = questions[currentIndex];

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) {
      return `${h}:${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
    }
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div ref={containerRef} className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-zinc-900 via-zinc-950 to-black text-zinc-900 dark:text-zinc-100 flex items-center justify-center p-4">
      <div className={`w-full space-y-6 ${gameState === "playing" ? "max-w-5xl" : "max-w-2xl"}`}>
        
        {/* INTRO STATE */}
        {gameState === "intro" && (
          assignment.allowMobile === false && isMobileDevice ? (
            <Card className="bg-white dark:bg-zinc-900 border-red-500/50 shadow-[0_0_40px_rgba(239,68,68,0.2)] rounded-2xl overflow-hidden border border-red-900/40 py-0 gap-0">
              <CardHeader className="text-center pb-6 pt-6 px-6 sm:px-8 border-b border-zinc-850 bg-red-500/5">
                <div className="mx-auto p-4 rounded-full bg-red-500/10 border border-red-500/20 w-fit mb-3 text-red-500">
                  <ShieldAlert className="size-8 animate-bounce" />
                </div>
                <CardTitle className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-100 mb-2 font-heading tracking-tight">
                  ปฏิเสธการเข้าสอบผ่านอุปกรณ์มือถือ
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm text-red-400 font-medium">
                  ข้อสอบนี้กำหนดให้ทำผ่านเครื่องคอมพิวเตอร์เท่านั้น
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6 sm:p-8 space-y-5 text-center">
                <p className="text-xs sm:text-sm text-zinc-355 leading-relaxed">
                  เนื่องจากข้อสอบนี้มีการตั้งค่าความปลอดภัยขั้นสูงและ <strong className="text-red-400">ไม่อนุญาตให้เข้าทำข้อสอบผ่านโทรศัพท์มือถือหรือแท็บเล็ต</strong> เพื่อความเสถียรและความโปร่งใสในการตรวจสอบพฤติกรรม
                </p>
                <p className="text-[11px] sm:text-xs text-zinc-500 leading-relaxed bg-zinc-50/60 dark:bg-zinc-950/60 p-4 rounded-xl border border-zinc-850/80">
                  กรุณาเปิดเบราว์เซอร์บนเครื่องคอมพิวเตอร์ตั้งโต๊ะ (Desktop PC) หรือโน้ตบุ๊ก (Laptop) เพื่อทำข้อสอบนี้
                </p>
                <div className="pt-2">
                  <Button
                    onClick={() => router.push(`/classroom/${assignment.classroomId}`)}
                    className="w-full h-11 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 font-bold rounded-xl border border-zinc-300 dark:border-zinc-700 cursor-pointer text-xs sm:text-sm"
                  >
                    กลับสู่หน้าห้องเรียน
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-white/60 dark:bg-zinc-900/60 border-zinc-850 shadow-2xl rounded-2xl overflow-hidden border border-red-500/20 py-0 gap-0">
              <CardHeader className="text-center pb-6 pt-6 px-6 sm:px-8 border-b border-zinc-850 bg-red-500/5">
                <div className="mx-auto p-4 rounded-full bg-red-500/10 border border-red-500/20 w-fit mb-3 text-red-400">
                  <ShieldAlert className="size-8" />
                </div>
                <CardTitle className="text-2xl font-black text-zinc-900 dark:text-zinc-100 mb-2 font-heading tracking-tight">
                  โหมดสอบ: {assignment.title}
                </CardTitle>
                <CardDescription className="text-sm text-zinc-500 dark:text-zinc-400 font-medium">
                  การทดสอบนี้มีการจับตาดูพฤติกรรมการทุจริตอย่างเข้มงวด
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6 sm:p-8 space-y-6">
                
                <div className="space-y-4">
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-zinc-50/60 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800">
                    <Maximize className="size-5 text-indigo-400 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-sm font-bold text-zinc-800 dark:text-zinc-200">บังคับแสดงผลเต็มจอ</h4>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">คุณต้องอยู่ในโหมดเต็มจอตลอดการสอบ หากออกจากโหมดเต็มจอจะถือว่าทุจริต {isMobileDevice ? "(อุปกรณ์พกพาของท่านได้รับความยินยอมโดยระบบ)" : "(หากอุปกรณ์ไม่รองรับ เช่น มือถือระบบ iOS ระบบจะอนุโลมให้ทำข้อสอบได้ตามปกติ)"}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-zinc-50/60 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800">
                    <AlertTriangle className="size-5 text-orange-400 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-sm font-bold text-zinc-800 dark:text-zinc-200">ห้ามสลับแท็บหรือเปิดหน้าต่างอื่น</h4>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">ระบบจะบันทึกการละเมิดกฎ หากทำผิดครบ {maxViolations} ครั้ง ระบบจะบังคับส่งข้อสอบทันที</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-zinc-50/60 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800">
                    <Clock className="size-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-sm font-bold text-zinc-800 dark:text-zinc-200">เวลาในการทำข้อสอบ</h4>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {assignment.dueDate 
                          ? `ต้องส่งก่อนเวลา ${new Date(assignment.dueDate).toLocaleString("th-TH")} น. (เวลาที่เหลือ: ${overallTimeLeft !== null ? formatTime(overallTimeLeft) : "คำนวณ..."})` 
                          : "ไม่จำกัดเวลา"} (มีทั้งหมด {assignment.questionCount} ข้อ)
                      </p>
                    </div>
                  </div>
                </div>

                {error && <div className="text-red-400 text-sm text-center font-bold bg-red-500/10 p-3 rounded-xl">{error}</div>}

                <Button 
                  onClick={enterFullscreenAndStart}
                  className="w-full h-12 bg-red-600 hover:bg-red-700 text-zinc-900 dark:text-white font-bold text-lg rounded-xl shadow-[0_0_20px_rgba(220,38,38,0.3)] hover:shadow-[0_0_30px_rgba(220,38,38,0.5)] transition-all cursor-pointer"
                >
                  ยอมรับเงื่อนไขและเริ่มทำข้อสอบ
                </Button>
              </CardContent>
            </Card>
          )
        )}

        {/* VIOLATION ALERT */}
        {gameState === "violationAlert" && (
          <Card className="bg-white dark:bg-zinc-900 border-red-500 shadow-[0_0_50px_rgba(220,38,38,0.3)] rounded-2xl overflow-hidden py-0 gap-0">
            <CardContent className="p-10 flex flex-col items-center text-center space-y-6">
              {activeTeacherWarning ? (
                <>
                  <div className="relative">
                    <Bell className="size-20 text-amber-550 animate-bounce" />
                    <span className="absolute -top-1 -right-1 flex h-4 w-4">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-4 w-4 bg-red-500"></span>
                    </span>
                  </div>
                  <div className="space-y-3">
                    <h2 className="text-2xl font-black text-amber-400">คำเตือนจากอาจารย์ผู้สอน!</h2>
                    <div className="bg-zinc-50/80 dark:bg-zinc-950/80 border border-zinc-200 dark:border-zinc-800 p-5 rounded-xl max-w-md mx-auto my-2 text-zinc-800 dark:text-zinc-200 font-bold text-sm italic">
                      "{activeTeacherWarning.message}"
                    </div>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      กรุณากดปุ่มรับทราบด้านล่างเพื่อยืนยันการรับทราบคำเตือน
                    </p>
                    <p className="text-red-400 font-bold text-xs animate-pulse">
                      กรุณาตอบกลับภายใน {warningCountdown} วินาที (มิฉะนั้นระบบจะส่งข้อสอบทันที)
                    </p>
                  </div>
                  <Button 
                    onClick={acknowledgeTeacherWarning}
                    className="bg-amber-500 text-black hover:bg-amber-600 font-bold px-8 h-12 rounded-xl shadow-lg shadow-amber-500/10 cursor-pointer animate-pulse"
                  >
                    รับทราบและทำข้อสอบต่อ
                  </Button>
                </>
              ) : (
                <>
                  <AlertTriangle className="size-20 text-red-500 animate-pulse" />
                  <div className="space-y-2">
                    <h2 className="text-2xl font-black text-zinc-900 dark:text-white">ตรวจพบพฤติกรรมน่าสงสัย!</h2>
                    <p className="text-zinc-500 dark:text-zinc-400">คุณได้ออกจากโหมดเต็มจอ หรือเปิดหน้าต่างอื่น</p>
                    <p className="text-red-400 font-bold text-lg">
                      คำเตือนครั้งที่ {violations} / {maxViolations}
                    </p>
                    <p className="text-red-400 font-bold text-xs animate-pulse">
                      กรุณากลับเข้าสู่การสอบภายใน {warningCountdown} วินาที (มิฉะนั้นระบบจะส่งข้อสอบทันที)
                    </p>
                  </div>
                  <Button 
                    onClick={resumeExam}
                    className="bg-white text-black hover:bg-zinc-200 font-bold px-8 h-12 rounded-xl cursor-pointer"
                  >
                    กลับเข้าสู่การสอบ
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        )}

        {/* PLAYING STATE */}
        {gameState === "playing" && currentQuestion && (
          <div className="space-y-4">
            
            {/* Exam Header */}
            <div className="flex items-center justify-between p-4 bg-white/80 dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 rounded-2xl backdrop-blur-md">
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="border-red-500/30 text-red-400 bg-red-500/10 font-bold px-3 py-1">
                  โหมดสอบ
                </Badge>
                <span className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                  ข้อที่ {currentIndex + 1} / {assignment.questionCount}
                </span>
              </div>
              
              {overallTimeLeft !== null && (
                <div className={`flex items-center gap-2 font-mono font-bold text-lg px-4 py-1.5 rounded-lg border ${
                  overallTimeLeft < 60 ? "bg-red-500/20 text-red-400 border-red-500/30 animate-pulse" : "bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200"
                }`}>
                  <Clock className="size-5" />
                  {formatTime(overallTimeLeft)}
                </div>
              )}
            </div>

            <Card className="bg-white/60 dark:bg-zinc-900/60 border-zinc-850 shadow-2xl rounded-2xl overflow-hidden relative">
              <CardContent className="p-5 sm:p-8">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
                  {/* Visual Preview (Left on Desktop) */}
                  <div className="lg:col-span-7 w-full flex flex-col justify-center relative py-2 min-h-[180px] items-center gap-3">
                    <div className="absolute inset-0 bg-indigo-500/10 blur-3xl rounded-full scale-150 -z-10" />
                    {assignment.assignmentType === "RESISTOR_REVERSE" && (
                      <div className="w-full rounded-2xl border border-rose-500/25 bg-rose-500/[0.06] px-4 py-3 text-center space-y-1">
                        <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 block">
                          จงเลือกแถบสีของตัวต้านทาน ({currentQuestion.bands || 4} แถบสี) ให้ตรงกับค่า
                        </span>
                        <div className="text-2xl sm:text-3xl font-black font-mono tracking-tight text-zinc-950 dark:text-zinc-50">
                          {currentQuestion.formatted}{" "}
                          <span className="text-base sm:text-lg font-bold text-amber-600 dark:text-amber-400">
                            ±{currentQuestion.tolerance ?? 5}%
                          </span>
                        </div>
                      </div>
                    )}
                    {assignment.assignmentType === "MULTIMETER" && currentQuestion.multimeterData ? (
                      <MultimeterPreview 
                        range={currentQuestion.multimeterData.range} 
                        pointerValue={currentQuestion.multimeterData.pointerValue} 
                        onLoad={() => setIsImageLoaded(true)} 
                      />
                    ) : (
                      <ResistorPreview 
                        colors={
                          assignment.assignmentType === "RESISTOR_REVERSE"
                            ? selectedBands
                            : currentQuestion.colors || []
                        }
                        onLoad={() => setIsImageLoaded(true)}
                        showBandLabels
                      />
                    )}
                  </div>

                  {/* Answer Controls (Right on Desktop) */}
                  <div className="lg:col-span-5 w-full max-w-md mx-auto lg:max-w-none space-y-4 transition-all duration-500">
                    {assignment.assignmentType === "RESISTOR_REVERSE" ? (
                      <ResistorBandPicker
                        bandCount={(currentQuestion.bands || 4) as 4 | 5}
                        selectedBands={selectedBands}
                        onChange={(next) => {
                          setSelectedBands(next);
                          setUserAnswer(next.some(Boolean) ? next.join(",") : "");
                        }}
                        questionKey={currentIndex}
                      />
                    ) : (
                    <div className="space-y-1.5">
                      <Label className="text-sm font-bold text-zinc-700 dark:text-zinc-300 flex items-center justify-between">
                        คำตอบของคุณ
                        <span className="text-xs font-normal text-zinc-500">
                          {assignment.assignmentType === "MULTIMETER" 
                            ? (currentQuestion.multimeterData?.range.type === "OHM" ? "เลือกคำตอบหน่วย: โอห์ม (Ω)" : "เลือกคำตอบหน่วย: โวลต์ (V)") 
                            : "เลือกคำตอบที่ถูกต้อง"}
                        </span>
                      </Label>
                      
                      {assignment.questionMode === "CHOICE" && currentQuestion.choices ? (
                        <div className="grid grid-cols-2 gap-3 pt-2">
                          {(currentQuestion.choices || currentQuestion.options || []).map((choice, idx) => {
                            const isSelected = userAnswer === choice;
                            const choiceLetter = String.fromCharCode(65 + idx);
                            return (
                              <button
                                key={choice}
                                type="button"
                                onClick={() => setUserAnswer(choice)}
                                disabled={!isImageLoaded}
                                aria-pressed={isSelected}
                                className={`relative min-h-14 px-3.5 py-2.5 text-sm font-mono font-bold rounded-xl border-2 transition-all duration-150 cursor-pointer flex items-center justify-between gap-2 text-left disabled:opacity-50 ${
                                  isSelected
                                    ? "bg-indigo-600 border-indigo-400 text-white ring-2 ring-indigo-500/40 shadow-lg shadow-indigo-500/25 scale-[1.01]"
                                    : "bg-zinc-50 dark:bg-zinc-900/80 border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 hover:border-indigo-400/60 hover:bg-indigo-500/5"
                                }`}
                              >
                                <span
                                  className={`size-6 rounded-lg text-[11px] font-sans font-extrabold flex items-center justify-center shrink-0 ${
                                    isSelected
                                      ? "bg-white/20 text-white"
                                      : "bg-zinc-200/80 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400"
                                  }`}
                                >
                                  {choiceLetter}
                                </span>
                                <span className="flex-1 text-center text-wrap">{choice}</span>
                                <span className="size-4 shrink-0 flex items-center justify-center">
                                  {isSelected && <CheckCircle2 className="size-4 text-white" />}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          <div className="relative group">
                            <Input
                              ref={inputRef}
                              id="answer"
                              value={userAnswer}
                              inputMode={!isMobileViewport || useNativeKeyboard ? "text" : "none"}
                              readOnly={isMobileViewport && !useNativeKeyboard}
                              onChange={(e) => setUserAnswer(e.target.value)}
                              onKeyDown={handleKeyDown}
                              disabled={!isImageLoaded}
                              placeholder="กดตัวเลขด้านล่าง..."
                              className="h-12 sm:h-14 bg-zinc-50 dark:bg-zinc-950 border-2 border-zinc-200 dark:border-zinc-800 text-lg sm:text-xl font-mono font-bold px-4 pr-10 transition-all group-hover:border-zinc-300 dark:group-hover:hover:border-zinc-700 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20 text-zinc-900 dark:text-zinc-100 placeholder:font-normal placeholder:text-zinc-500 rounded-xl disabled:opacity-50 select-none"
                              autoComplete="off"
                            />
                            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5 font-bold text-zinc-500 text-lg">
                                <span className="font-serif italic">
                                  {assignment.assignmentType === "MULTIMETER" 
                                    ? (currentQuestion.multimeterData?.range.type === "OHM" ? "Ω" : "V") 
                                    : "Ω"}
                                </span>
                            </div>
                          </div>
                          <AnswerKeypad
                            value={userAnswer}
                            onChange={setUserAnswer}
                            disabled={!isImageLoaded}
                            useNativeKeyboard={useNativeKeyboard}
                            onToggleNativeKeyboard={() => setUseNativeKeyboard((v) => !v)}
                          />
                        </div>
                      )}
                    </div>
                    )}

                    <Button 
                      onClick={handleNext}
                      disabled={!isImageLoaded || processingRef.current || (assignment.questionMode === "CHOICE" && !userAnswer)}
                      className="w-full h-12 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm transition-all shadow-[0_0_20px_rgba(79,70,229,0.3)] hover:shadow-[0_0_30px_rgba(79,70,229,0.5)] active:scale-[0.98] cursor-pointer"
                    >
                      {currentIndex === assignment.questionCount - 1 ? (
                        <span className="flex items-center gap-2">
                          <CheckCircle2 className="size-4" /> ส่งข้อสอบ
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          ข้อต่อไป <ArrowRight className="size-4" />
                        </span>
                      )}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* SUBMITTING STATE */}
        {gameState === "submitting" && (
          <Card className="bg-white/60 dark:bg-zinc-900/60 border-zinc-850 shadow-2xl rounded-2xl overflow-hidden p-12 flex flex-col items-center justify-center space-y-6 min-h-[400px]">
            <div className="relative flex items-center justify-center">
              <div className="absolute inset-0 size-24 bg-indigo-500/20 rounded-full blur-xl animate-pulse" />
              <Loader2 className="size-12 text-indigo-500 animate-spin relative z-10" />
            </div>
            <div className="text-center space-y-2">
              <h2 className="text-xl font-bold text-zinc-900 dark:text-white tracking-tight">กำลังส่งคำตอบและประมวลผลคะแนน</h2>
              <p className="text-zinc-500 text-sm">กรุณารอสักครู่...</p>
            </div>
          </Card>
        )}

      </div>
    </div>
  );
}
