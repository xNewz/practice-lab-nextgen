"use client";

import React, { useState, useEffect, useCallback, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import ResistorPreview from "@/components/ResistorPreview";
import ResistorBandPicker from "@/components/ResistorBandPicker";
import MultimeterPreview from "@/components/MultimeterPreview";
import AnswerKeypad, { useIsMobileViewport } from "@/components/AnswerKeypad";
import { generateMultimeterQuestion, parseMultimeterAnswer, MultimeterQuestion } from "@/lib/multimeter";
import {
  digits,
  multipliers,
  tolerances,
  calculate4Band,
  calculate5Band,
  formatValue,
  parseTextAnswer,
  isReverseBandAnswerCorrect,
  generateResistorChoices,
} from "@/lib/resistor";
import { generateMultimeterChoices } from "@/lib/multimeter";
import { generateSeededQuestions } from "@/lib/seededQuestions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { submitQuizAction } from "@/app/actions/classroom";
import {
  Timer,
  CheckCircle2,
  Clock,
  ArrowRight,
  ShieldAlert,
  Loader2,
  GraduationCap,
  Play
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
  formatted?: string;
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

interface AssignmentQuizProps {
  classroomId: string;
  userId: string;
  assignment: {
    id: string;
    title: string;
    description: string | null;
    bandType: string; // "4" or "5"
    assignmentType?: string;
    questionCount: number;
    questionMode?: string;
    isExam?: boolean;
    multimeterMode?: string;
  };
}


export default function AssignmentQuiz({ classroomId, userId, assignment }: AssignmentQuizProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [gameState, setGameState] = useState<"idle" | "playing" | "submitting">("idle");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState("");
  const [selectedBands, setSelectedBands] = useState<string[]>(
    Array(assignment.bandType === "5" ? 5 : 4).fill("")
  );
  const [attempts, setAttempts] = useState<UserAttempt[]>([]);
  const [timeLeft, setTimeLeft] = useState(30);
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const handleImageLoad = useCallback(() => {
    setIsImageLoaded(true);
  }, []);

  const [error, setError] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const processingRef = useRef(false);

  // Generate questions list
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
  }, [userId, assignment]);

  const isMobileViewport = useIsMobileViewport();
  const [useNativeKeyboard, setUseNativeKeyboard] = useState(false);

  // Autofocus input only on desktop so mobile OS keyboard doesn't pop up
  useEffect(() => {
    if (gameState === "playing" && !isMobileViewport && inputRef.current) {
      inputRef.current.focus();
    }
  }, [gameState, currentIndex, isMobileViewport]);

  const currentQuestion = questions[currentIndex];

  useEffect(() => {
    setIsImageLoaded(false);
  }, [currentIndex]);

  // Reset processing ref on index/state transitions
  useEffect(() => {
    processingRef.current = false;
  }, [currentIndex, gameState]);

  // Save student's answer and proceed
  const saveAttemptAndProceed = useCallback(
    (answer: string, isTimeoutState = false) => {
      if (gameState !== "playing") return;
      if (processingRef.current) return;

      const currentQuestion = questions[currentIndex];
      if (!currentQuestion) return;

      processingRef.current = true;
      const cleanAnswer = answer.trim();

      let isCorrect = false;
      if (cleanAnswer && !isTimeoutState) {
        if (assignment.assignmentType === "MULTIMETER" && currentQuestion.multimeterData) {
          const parsed = parseMultimeterAnswer(cleanAnswer, currentQuestion.multimeterData.range.type);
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
        userAnswer: isTimeoutState ? "หมดเวลา" : cleanAnswer || "ข้าม",
        isCorrect,
        isTimeout: isTimeoutState,
      };

      const nextAttempts = [...attempts, newAttempt];
      setAttempts(nextAttempts);

      if (nextAttempts.length === assignment.questionCount) {
        // Complete the quiz, submit scores
        setGameState("submitting");
        const finalScore = nextAttempts.filter((a) => a.isCorrect).length;

        startTransition(async () => {
          const res = await submitQuizAction(assignment.id, finalScore, nextAttempts);
          if (res.success) {
            // Redirect to review page
            router.push(`/classroom/${classroomId}/assignment/${assignment.id}/submission/${res.data.id}`);
            router.refresh();
          } else {
            setError(res.error || "เกิดข้อผิดพลาดในการส่งคำตอบ");
            setGameState("playing"); // Let them retry submitting
            processingRef.current = false;
          }
        });
      } else {
        setCurrentIndex((prev) => prev + 1);
        setUserAnswer("");
        setSelectedBands(Array(assignment.bandType === "5" ? 5 : 4).fill(""));
        setTimeLeft(30);
      }
    },
    [questions, currentIndex, gameState, attempts, assignment, classroomId, router]
  );

  // Timer countdown
  useEffect(() => {
    if (gameState !== "playing" || (!isImageLoaded && assignment.assignmentType !== "MULTIMETER")) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          saveAttemptAndProceed("", true);
          return 30;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [gameState, currentIndex, saveAttemptAndProceed, isImageLoaded]);

  const startQuiz = () => {
    setQuestions(generateQuestions());
    setCurrentIndex(0);
    setUserAnswer("");
    setAttempts([]);
    setTimeLeft(30);
    setError(null);
    setIsImageLoaded(false);
    processingRef.current = false;
    setGameState("playing");
  };

  const handleNext = () => {
    if (assignment.assignmentType === "RESISTOR_REVERSE") {
      const hasAny = selectedBands.some(Boolean);
      saveAttemptAndProceed(hasAny ? selectedBands.join(",") : "", false);
      return;
    }
    saveAttemptAndProceed(userAnswer, false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleNext();
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-zinc-900 via-zinc-950 to-black text-zinc-900 dark:text-zinc-100 flex items-center justify-center p-4">
      <div className={`w-full space-y-6 ${gameState === "playing" ? "max-w-5xl" : "max-w-2xl"}`}>

        {/* IDLE STATE */}
        {gameState === "idle" && (
          <Card className="bg-white/60 dark:bg-zinc-900/60 border-zinc-850 shadow-2xl rounded-2xl overflow-hidden">
            <CardHeader className="text-center pb-6 border-b border-zinc-850">
              <div className="mx-auto p-3.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 w-fit mb-3 text-indigo-400">
                <GraduationCap className="size-10" />
              </div>
              <CardTitle className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                {assignment.title}
              </CardTitle>
              <CardDescription className="text-zinc-500 dark:text-zinc-400 text-xs mt-1.5">
                {assignment.description || "คำนวณค่าตัวต้านทานจากรหัสสีเพื่อสะสมคะแนน"}
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6 space-y-6 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-zinc-50/50 dark:bg-zinc-950/50 border border-zinc-850 p-4 rounded-xl text-center">
                  <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">ประเภทแบบฝึกหัด</span>
                  <span className="text-sm font-bold text-zinc-800 dark:text-zinc-200 mt-1">
                    {assignment.assignmentType === "MULTIMETER"
                        ? "มัลติมิเตอร์"
                        : `ตัวต้านทาน ${assignment.bandType} แถบสี`}
                  </span>
                </div>
                <div className="bg-zinc-50/50 dark:bg-zinc-950/50 border border-zinc-850 p-4 rounded-xl text-center">
                  <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">จำนวนข้อสอบ</span>
                  <span className="text-sm font-bold text-zinc-800 dark:text-zinc-200 mt-1">{assignment.questionCount} ข้อ</span>
                </div>
              </div>

              <div className="bg-indigo-500/5 border border-indigo-500/10 p-4 rounded-xl space-y-2 text-zinc-500 dark:text-zinc-400">
                <h4 className="font-semibold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5 text-xs">
                  <Timer className="size-4 text-indigo-400" />
                  คำชี้แจงกติกาแบบฝึกหัด:
                </h4>
                <ul className="list-disc pl-5 space-y-1.5">
                  {assignment.assignmentType === "MULTIMETER" ? (
                    <>
                      <li>อ่านค่าจากหน้าปัดมัลติมิเตอร์แบบเข็ม ตามย่านวัดที่กำหนด</li>
                      <li>มีเวลานับถอยหลังในตอบข้อละ 30 วินาที</li>
                      <li>สามารถกรอกหน่วยย่อได้ เช่น 1k, 1M เป็นต้น (ไม่ต้องใส่ V หรือ Ω)</li>
                    </>
                  ) : (
                    <>
                      <li>คำถามจะสุ่มตามแถบสีที่ผู้สอนมอบหมาย ({assignment.bandType} แถบสี)</li>
                      <li>มีเวลานับถอยหลังในตอบข้อละ 30 วินาที</li>
                      <li>สามารถกรอกหน่วยย่อได้ เช่น 100, 1k (1000 โอห์ม), 1.5M (1.5 เมกะโอห์ม)</li>
                    </>
                  )}
                  <li>หากเวลาหมด ระบบจะข้ามข้อโดยอัตโนมัติและถือเป็นคำตอบที่ผิด</li>
                  <li>เมื่อตอบครบทุกข้อ คะแนนจะถูกบันทึกเข้าระบบห้องเรียนเพื่อให้ผู้สอนตรวจ</li>
                </ul>
              </div>

              <Button
                onClick={startQuiz}
                size="lg"
                className="w-full h-11 bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-xs cursor-pointer shadow-md rounded-xl flex items-center justify-center gap-1.5"
              >
                <Play className="size-3.5 fill-primary-foreground text-primary-foreground" />
                <span>เริ่มทำแบบฝึกหัด</span>
              </Button>
            </CardContent>
          </Card>
        )}

        {/* PLAYING STATE */}
        {gameState === "playing" && currentQuestion && (
          <div className="space-y-6">

            {/* Header progress & timer */}
            <div className="flex flex-col sm:flex-row justify-between items-center gap-3">
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                  คำถามข้อที่ {currentIndex + 1}/{assignment.questionCount}
                </span>
                <div className="h-2 w-32 bg-white dark:bg-zinc-900 border border-zinc-850 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-400 to-violet-550 transition-all duration-300"
                    style={{ width: `${((currentIndex + 1) / assignment.questionCount) * 100}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-1.5 bg-white dark:bg-zinc-900 border border-zinc-850 py-1.5 px-3 rounded-xl ml-auto">
                <Clock className={`size-4 ${timeLeft <= 10 ? "text-red-400 animate-pulse" : "text-indigo-400"}`} />
                <span className={`font-mono text-xs font-bold ${timeLeft <= 10 ? "text-red-400" : "text-zinc-800 dark:text-zinc-200"}`}>
                  {timeLeft} วินาที
                </span>
              </div>
            </div>

            {/* Quiz Box */}
            <Card className="bg-white/60 dark:bg-zinc-900/60 border-zinc-850 shadow-2xl rounded-2xl overflow-visible">
              <CardContent className="p-5 sm:p-7">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
                  {/* Visual Preview (Left on Desktop) */}
                  <div className="lg:col-span-7 py-2 min-h-[180px] flex flex-col justify-center relative space-y-3">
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
                    <div className={isImageLoaded ? "block" : "hidden"}>
                      {assignment.assignmentType === "MULTIMETER" && currentQuestion.multimeterData ? (
                        <MultimeterPreview range={currentQuestion.multimeterData.range} pointerValue={currentQuestion.multimeterData.pointerValue} onLoad={handleImageLoad} />
                      ) : (
                        <ResistorPreview
                          colors={
                            assignment.assignmentType === "RESISTOR_REVERSE"
                              ? selectedBands
                              : currentQuestion.colors || []
                          }
                          onLoad={handleImageLoad}
                          showBandLabels
                        />
                      )}
                    </div>
                    {!isImageLoaded && (
                      <div className="flex flex-col items-center justify-center space-y-3">
                        <Loader2 className="size-8 text-indigo-400 animate-spin" />
                        <div className="text-center text-xs text-zinc-500 animate-pulse">กำลังโหลดรูปภาพ...</div>
                      </div>
                    )}
                  </div>

                  {/* Input form or Choices Grid (Right on Desktop) */}
                  <div className="lg:col-span-5 w-full max-w-md mx-auto lg:max-w-none space-y-4">
                    {assignment.assignmentType === "RESISTOR_REVERSE" ? (
                      <ResistorBandPicker
                        bandCount={(currentQuestion.bands || 4) as 4 | 5}
                        selectedBands={selectedBands}
                        onChange={setSelectedBands}
                        questionKey={currentIndex}
                      />
                    ) : (
                    <div className="space-y-2">
                      <Label htmlFor="answer-input" className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block text-center lg:text-left">
                        {assignment.assignmentType === "MULTIMETER"
                            ? (currentQuestion.multimeterData?.range.type === "OHM" ? "เลือกคำตอบจากเข็ม (หน่วย: โอห์ม Ω)" : "เลือกคำตอบจากเข็ม (หน่วย: โวลต์ V)")
                            : "เลือกค่าความต้านทานที่ถูกต้อง (หน่วย: โอห์ม Ω)"}
                      </Label>

                      {assignment.questionMode === "CHOICE" && currentQuestion.choices ? (
                        <div className="grid grid-cols-2 gap-3 pt-2">
                          {(currentQuestion.choices || []).map((choice: string, idx: number) => {
                            const isSelected = userAnswer === choice;
                            const choiceLetter = String.fromCharCode(65 + idx);
                            return (
                              <button
                                key={choice}
                                type="button"
                                onClick={() => setUserAnswer(choice)}
                                disabled={isPending}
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
                          <Input
                            id="answer-input"
                            ref={inputRef}
                            type="text"
                            inputMode={!isMobileViewport || useNativeKeyboard ? "text" : "none"}
                            readOnly={isMobileViewport && !useNativeKeyboard}
                            placeholder="กรอกคำตอบที่นี่..."
                            value={userAnswer}
                            onChange={(e) => setUserAnswer(e.target.value)}
                            onKeyDown={handleKeyDown}
                            className="h-12 bg-zinc-50/70 dark:bg-zinc-950/70 border-zinc-200 dark:border-zinc-800 focus:ring-zinc-750/50 text-center font-mono text-lg font-bold text-zinc-900 dark:text-zinc-100 rounded-xl"
                            disabled={isPending}
                            autoComplete="off"
                          />
                          <AnswerKeypad
                            value={userAnswer}
                            onChange={setUserAnswer}
                            disabled={isPending}
                            useNativeKeyboard={useNativeKeyboard}
                            onToggleNativeKeyboard={() => setUseNativeKeyboard((v) => !v)}
                          />
                        </div>
                      )}
                    </div>
                    )}

                    <div className="flex gap-2.5 pt-2">
                      <Button
                        onClick={() => saveAttemptAndProceed("ข้าม")}
                        variant="ghost"
                        className="flex-1 h-11 text-xs text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100/80 dark:hover:bg-zinc-800/80 hover:text-zinc-800 dark:hover:text-zinc-200 rounded-xl cursor-pointer"
                        disabled={isPending}
                      >
                        ข้ามข้อนี้
                      </Button>
                      <Button
                        onClick={handleNext}
                        disabled={
                          isPending ||
                          (assignment.assignmentType !== "RESISTOR_REVERSE" &&
                            assignment.questionMode === "CHOICE" &&
                            !userAnswer)
                        }
                        className="flex-1 h-11 bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-xs rounded-xl gap-1.5 cursor-pointer shadow-md"
                      >
                        <span>ส่งคำตอบ</span>
                        <ArrowRight className="size-4 text-primary-foreground" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* SUBMITTING STATE */}
        {gameState === "submitting" && (
          <Card className="bg-white/60 dark:bg-zinc-900/60 border-zinc-850 p-12 text-center rounded-2xl shadow-2xl">
            <Loader2 className="size-10 text-indigo-400 animate-spin mx-auto mb-4" />
            <h3 className="font-bold text-base text-zinc-800 dark:text-zinc-200">กำลังส่งและบันทึกคะแนน...</h3>
            <p className="text-xs text-zinc-500 mt-1">กรุณารอสักครู่ ระบบกำลังจัดเก็บข้อมูลส่งอาจารย์ผู้สอน</p>
            {error && (
              <div className="mt-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2 max-w-sm mx-auto">
                <ShieldAlert className="size-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </Card>
        )}

      </div>
    </div>
  );
}
