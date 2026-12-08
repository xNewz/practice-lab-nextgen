export type BadgeRarity = "common" | "rare" | "epic" | "legendary";
export type BadgeCategory =
  | "starter"
  | "accuracy"
  | "mastery"
  | "exam"
  | "dedication"
  | "supporter";

export interface BadgeConfig {
  name: string;
  nameTh: string;
  icon: string;
  image: string;
  rarity: BadgeRarity;
  category: BadgeCategory;
  colorClass: string;
  glowClass: string;
  description: string;
}

export const BADGE_RARITY_META: Record<
  BadgeRarity,
  { label: string; pillClass: string; borderClass: string }
> = {
  common: {
    label: "Common",
    pillClass:
      "bg-zinc-200/80 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border-zinc-300 dark:border-zinc-700",
    borderClass: "border-zinc-300/80 dark:border-zinc-700/80",
  },
  rare: {
    label: "Rare",
    pillClass:
      "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
    borderClass: "border-sky-500/40",
  },
  epic: {
    label: "Epic",
    pillClass:
      "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30",
    borderClass: "border-violet-500/45",
  },
  legendary: {
    label: "Legendary",
    pillClass:
      "bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/40",
    borderClass: "border-amber-500/50",
  },
};

export const BADGE_CATEGORY_LABELS: Record<BadgeCategory, string> = {
  starter: "เริ่มต้น",
  accuracy: "ความแม่นยำ",
  mastery: "ความเชี่ยวชาญ",
  exam: "โหมดสอบ",
  dedication: "ความขยัน",
  supporter: "ผู้สนับสนุน",
};

export const BADGES: Record<string, BadgeConfig> = {
  FIRST_STEP: {
    name: "First Spark",
    nameTh: "จุดประกายแรก",
    icon: "⚡",
    image: "/badges/FIRST_STEP.png",
    rarity: "common",
    category: "starter",
    colorClass:
      "bg-yellow-100 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-300 border-yellow-300 dark:border-yellow-500/35",
    glowClass: "from-yellow-500/20 to-amber-500/5",
    description: "ส่งแบบฝึกหัดครั้งแรกในห้องเรียน",
  },
  SHARP_EYE: {
    name: "Sharp Eye",
    nameTh: "ตาเหยี่ยว",
    icon: "👁️",
    image: "/badges/SHARP_EYE.png",
    rarity: "common",
    category: "accuracy",
    colorClass:
      "bg-cyan-100 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-300 border-cyan-300 dark:border-cyan-500/35",
    glowClass: "from-cyan-500/20 to-sky-500/5",
    description: "ทำคะแนนได้ 80% ขึ้นไปในแบบฝึกหัด",
  },
  HARD_WORKER: {
    name: "Hard Worker",
    nameTh: "นักฝึกหัดขยัน",
    icon: "🔥",
    image: "/badges/HARD_WORKER.png",
    rarity: "common",
    category: "dedication",
    colorClass:
      "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-400 border-orange-200 dark:border-orange-500/30",
    glowClass: "from-orange-500/20 to-red-500/5",
    description: "ส่งแบบฝึกหัดครบ 3 ชุดขึ้นไป",
  },
  PUNCTUAL_PRO: {
    name: "Always On Time",
    nameTh: "ส่งตรงเวลาเป๊ะ",
    icon: "⏱️",
    image: "/badges/PUNCTUAL_PRO.png",
    rarity: "common",
    category: "dedication",
    colorClass:
      "bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300 border-teal-300 dark:border-teal-500/35",
    glowClass: "from-teal-500/20 to-emerald-500/5",
    description: "ส่งงานที่มีกำหนดส่งทันเวลาครบ 3 ชุดขึ้นไป",
  },
  FIRST_PERFECT: {
    name: "Perfect Score",
    nameTh: "คะแนนเต็มครั้งแรก",
    icon: "⭐",
    image: "/badges/FIRST_PERFECT.png",
    rarity: "rare",
    category: "accuracy",
    colorClass:
      "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400 border-amber-200 dark:border-amber-500/30",
    glowClass: "from-amber-500/25 to-yellow-500/5",
    description: "ได้คะแนนเต็ม 100% เป็นครั้งแรก",
  },
  EXAM_PASSER: {
    name: "Exam Passer",
    nameTh: "ผ่านด่านสอบ",
    icon: "🎯",
    image: "/badges/EXAM_PASSER.png",
    rarity: "rare",
    category: "exam",
    colorClass:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30",
    glowClass: "from-emerald-500/20 to-teal-500/5",
    description: "สอบผ่านในโหมดสอบ (80% ขึ้นไป)",
  },
  CLEAN_EXAM: {
    name: "Fair Play",
    nameTh: "สอบใสสะอาด",
    icon: "🛡️",
    image: "/badges/CLEAN_EXAM.png",
    rarity: "rare",
    category: "exam",
    colorClass:
      "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300 border-blue-300 dark:border-blue-500/35",
    glowClass: "from-blue-500/20 to-indigo-500/5",
    description: "สอบผ่านในโหมดสอบโดยไม่ละเมิดกฎเลย (0 ครั้ง)",
  },
  RESISTOR_4_PRO: {
    name: "4-Band Pro",
    nameTh: "เซียน 4 แถบสี",
    icon: "🎨",
    image: "/badges/RESISTOR_4_PRO.png",
    rarity: "rare",
    category: "mastery",
    colorClass:
      "bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300 border-sky-300 dark:border-sky-500/35",
    glowClass: "from-sky-500/20 to-blue-500/5",
    description: "ทำแบบฝึกหัดตัวต้านทาน 4 แถบสีได้ 90% ขึ้นไป",
  },
  DEDICATED_5: {
    name: "Lab Regular",
    nameTh: "ขาประจำห้องแลป",
    icon: "🛠️",
    image: "/badges/DEDICATED_5.png",
    rarity: "rare",
    category: "dedication",
    colorClass:
      "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300 border-indigo-300 dark:border-indigo-500/35",
    glowClass: "from-indigo-500/20 to-violet-500/5",
    description: "ส่งแบบฝึกหัดครบ 5 ชุดขึ้นไป",
  },
  RESISTOR_5_PRO: {
    name: "5-Band Specialist",
    nameTh: "เทพ 5 แถบสี",
    icon: "🌈",
    image: "/badges/RESISTOR_5_PRO.png",
    rarity: "epic",
    category: "mastery",
    colorClass:
      "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300 border-violet-300 dark:border-violet-500/35",
    glowClass: "from-violet-500/25 to-purple-500/5",
    description: "ทำแบบฝึกหัดตัวต้านทาน 5 แถบสีได้ 90% ขึ้นไป",
  },
  MULTIMETER_ACE: {
    name: "Multimeter Ace",
    nameTh: "จ้าวแห่งมิเตอร์",
    icon: "🧭",
    image: "/badges/MULTIMETER_ACE.png",
    rarity: "epic",
    category: "mastery",
    colorClass:
      "bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-500/20 dark:text-fuchsia-300 border-fuchsia-300 dark:border-fuchsia-500/35",
    glowClass: "from-fuchsia-500/25 to-pink-500/5",
    description: "ทำแบบฝึกหัดมัลติมิเตอร์แบบเข็มได้ 90% ขึ้นไป",
  },
  PERFECT_STREAK_3: {
    name: "Hat-Trick",
    nameTh: "แม่นยำไร้ที่ติ",
    icon: "💎",
    image: "/badges/PERFECT_STREAK_3.png",
    rarity: "epic",
    category: "accuracy",
    colorClass:
      "bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300 border-purple-300 dark:border-purple-500/35",
    glowClass: "from-purple-500/25 to-indigo-500/5",
    description: "ได้คะแนนเต็ม 100% สะสมครบ 3 ชุด",
  },
  VETERAN_10: {
    name: "Circuit Veteran",
    nameTh: "จอมยุทธ์วงจร",
    icon: "🏅",
    image: "/badges/VETERAN_10.png",
    rarity: "epic",
    category: "dedication",
    colorClass:
      "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300 border-rose-300 dark:border-rose-500/35",
    glowClass: "from-rose-500/25 to-orange-500/5",
    description: "ส่งแบบฝึกหัดครบ 10 ชุดขึ้นไป",
  },
  EXAM_ACE: {
    name: "Exam Ace",
    nameTh: "ท็อปห้องสอบ",
    icon: "🏆",
    image: "/badges/EXAM_ACE.png",
    rarity: "legendary",
    category: "exam",
    colorClass:
      "bg-amber-100 text-amber-800 dark:bg-amber-500/25 dark:text-amber-300 border-amber-400 dark:border-amber-400/50",
    glowClass: "from-amber-400/30 to-orange-500/10",
    description: "ได้คะแนนเต็ม 100% ในโหมดสอบ",
  },
  PERFECT_MASTER_5: {
    name: "Ohm Legend",
    nameTh: "ตำนานแห่งโอห์ม",
    icon: "👑",
    image: "/badges/PERFECT_MASTER_5.png",
    rarity: "legendary",
    category: "accuracy",
    colorClass:
      "bg-amber-100 text-amber-800 dark:bg-amber-500/25 dark:text-amber-200 border-amber-400 dark:border-amber-400/50",
    glowClass: "from-amber-400/30 to-yellow-500/10",
    description: "ได้คะแนนเต็ม 100% สะสมครบ 5 ชุด",
  },
  SUPPORTER: {
    name: "Lab Supporter",
    nameTh: "ผู้สนับสนุนแลป",
    icon: "☕",
    image: "/badges/SUPPORTER.png",
    rarity: "rare",
    category: "supporter",
    colorClass:
      "bg-pink-100 text-pink-700 dark:bg-pink-500/20 dark:text-pink-300 border-pink-300 dark:border-pink-500/40",
    glowClass: "from-pink-500/25 to-rose-500/5",
    description: "ร่วมโดเนทสนับสนุนค่าเซิร์ฟเวอร์และพัฒนา Practice-Lab",
  },
  PATRON_LEGEND: {
    name: "Lab Patron",
    nameTh: "ผู้สนับสนุนระดับตำนาน",
    icon: "💖",
    image: "/badges/PATRON_LEGEND.png",
    rarity: "legendary",
    category: "supporter",
    colorClass:
      "bg-rose-100 text-rose-800 dark:bg-rose-500/25 dark:text-rose-200 border-rose-400 dark:border-rose-400/50",
    glowClass: "from-rose-500/30 to-amber-500/10",
    description: "ร่วมสนับสนุนพัฒนา Practice-Lab ยอดตั้งแต่ 199 บาทขึ้นไป",
  },
};
