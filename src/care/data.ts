import type { Hospital, Localized, Topic } from "./types";
export const TOPICS: Record<Topic, Localized> = {
  sleep: { zh: "睡眠與輪班", en: "Sleep & shifts" },
  workload: { zh: "工作負荷", en: "Workload & recovery" },
  relationships: { zh: "人際與職場溝通", en: "Relationships at work" },
  emotions: { zh: "情緒與心理支持", en: "Emotional support" },
  practical: { zh: "生活與照顧壓力", en: "Life & caregiving" },
  general: { zh: "一般支持", en: "Getting support" },
};
export const DIMENSIONS: {
  key: string;
  label: Localized;
  question: Localized;
  low: Localized;
  high: Localized;
}[] = [
  {
    key: "mood",
    label: { zh: "心情", en: "Mood" },
    question: { zh: "此刻的心情如何？", en: "How are you feeling right now?" },
    low: { zh: "很低落", en: "Very low" },
    high: { zh: "很安定", en: "At ease" },
  },
  {
    key: "sleep",
    label: { zh: "睡眠", en: "Sleep" },
    question: {
      zh: "最近一次睡眠有讓你恢復嗎？",
      en: "Did your most recent sleep feel restorative?",
    },
    low: { zh: "完全沒有", en: "Not at all" },
    high: { zh: "充分恢復", en: "Well restored" },
  },
  {
    key: "energy",
    label: { zh: "精力", en: "Energy" },
    question: {
      zh: "今天的精力足夠嗎？",
      en: "How much energy do you have today?",
    },
    low: { zh: "快耗盡了", en: "Running on empty" },
    high: { zh: "很充足", en: "Plenty" },
  },
  {
    key: "recovery",
    label: { zh: "休息空間", en: "Room to recover" },
    question: {
      zh: "工作之間，有時間喘口氣嗎？",
      en: "Is there room to pause between your work demands?",
    },
    low: { zh: "沒有空間", en: "No room" },
    high: { zh: "能好好休息", en: "Enough space" },
  },
  {
    key: "support",
    label: { zh: "支持感", en: "Feeling supported" },
    question: {
      zh: "需要時，你覺得有人可以支持你嗎？",
      en: "When you need support, does someone feel within reach?",
    },
    low: { zh: "很孤單", en: "On my own" },
    high: { zh: "有人接住我", en: "Well supported" },
  },
];
export const HOSPITALS: Hospital[] = [
  {
    id: "qingchuan",
    name: { zh: "晴川醫療中心", en: "Qingchuan Medical Center" },
    short: { zh: "晴川", en: "Qingchuan" },
    accent: "#6c5ce7",
    resources: [
      {
        id: "qc-sleep",
        topic: "sleep",
        title: { zh: "輪班睡眠支持門診", en: "Shift-work sleep support" },
        description: {
          zh: "與職業健康團隊討論夜班後的休息、輪班適應與可行調整。",
          en: "Discuss rest after night shifts, shift transitions and practical adjustments with the occupational health team.",
        },
        format: { zh: "個別諮詢 · 30 分鐘", en: "Individual · 30 min" },
        hours: { zh: "週二、四 14:00–17:00", en: "Tue & Thu, 14:00–17:00" },
        access: {
          zh: "員工可自行提出，不需主管核准",
          en: "Self-referral; no manager approval",
        },
        nextSlot: {
          zh: "下一個示範時段：週二 14:30",
          en: "Demo slot: Tuesday, 14:30",
        },
        source: {
          zh: "模擬院內資料 / 職業健康中心",
          en: "Simulated directory / Occupational Health",
        },
        updated: "2026-11-28",
      },
      {
        id: "qc-workload",
        topic: "workload",
        title: {
          zh: "工作負荷與復原諮詢",
          en: "Workload & recovery consultation",
        },
        description: {
          zh: "一起釐清工作負荷、休息安排與可協商的工作調整。",
          en: "Map workload, protected breaks and possible workplace adjustments with a trained coordinator.",
        },
        format: { zh: "保密諮詢 · 25 分鐘", en: "Confidential · 25 min" },
        hours: { zh: "週一至五 09:00–17:00", en: "Mon–Fri, 09:00–17:00" },
        access: {
          zh: "可先匿名詢問服務流程",
          en: "Ask about the process anonymously first",
        },
        nextSlot: {
          zh: "下一個示範時段：週一 10:00",
          en: "Demo slot: Monday, 10:00",
        },
        source: {
          zh: "模擬院內資料 / 員工支持中心",
          en: "Simulated directory / Staff Support",
        },
        updated: "2026-11-28",
      },
      {
        id: "qc-emotions",
        topic: "emotions",
        title: { zh: "員工安心談 EAP", en: "A safe conversation · EAP" },
        description: {
          zh: "由心理專業人員提供保密支持，陪你整理低落、焦慮或難以放下的工作經驗。",
          en: "Confidential support from a mental health professional for low mood, worry or difficult experiences at work.",
        },
        format: {
          zh: "線上／實體 · 50 分鐘",
          en: "Online / in person · 50 min",
        },
        hours: {
          zh: "週一至五，含週三晚間",
          en: "Mon–Fri; Wednesday evenings available",
        },
        access: {
          zh: "個人諮詢內容不提供主管",
          en: "Session content is not shared with managers",
        },
        nextSlot: {
          zh: "下一個示範時段：週三 18:30",
          en: "Demo slot: Wednesday, 18:30",
        },
        source: {
          zh: "模擬院內資料 / EAP 服務手冊",
          en: "Simulated directory / EAP handbook",
        },
        updated: "2026-11-28",
      },
      {
        id: "qc-relations",
        topic: "relationships",
        title: {
          zh: "職場溝通與友善工作窗口",
          en: "Respectful workplace support",
        },
        description: {
          zh: "在不舒服的溝通、衝突或不友善對待後，先了解選項與保密界線。",
          en: "Explore options and confidentiality boundaries after conflict, difficult communication or mistreatment.",
        },
        format: { zh: "個別相談 · 30 分鐘", en: "Individual · 30 min" },
        hours: {
          zh: "週一、三、五 10:00–16:00",
          en: "Mon, Wed & Fri, 10:00–16:00",
        },
        access: {
          zh: "詢問不等於正式申訴",
          en: "An inquiry does not start a formal complaint",
        },
        nextSlot: {
          zh: "下一個示範時段：週一 11:00",
          en: "Demo slot: Monday, 11:00",
        },
        source: {
          zh: "模擬院內資料 / 友善職場窗口",
          en: "Simulated directory / Respectful Workplace",
        },
        updated: "2026-11-28",
      },
      {
        id: "qc-life",
        topic: "practical",
        title: { zh: "照顧者與生活資源相談", en: "Caregiving & life support" },
        description: {
          zh: "整理家人照顧、經濟壓力與生活資源需求，找到下一個可以採取的小步驟。",
          en: "Explore resources for caregiving, financial strain and life outside work.",
        },
        format: {
          zh: "資源導航 · 30 分鐘",
          en: "Resource navigation · 30 min",
        },
        hours: { zh: "週二、四 09:00–16:00", en: "Tue & Thu, 09:00–16:00" },
        access: {
          zh: "先談需求，再由你決定是否轉介",
          en: "Discuss needs; choose whether to accept a referral",
        },
        nextSlot: {
          zh: "下一個示範時段：週四 10:30",
          en: "Demo slot: Thursday, 10:30",
        },
        source: {
          zh: "模擬院內資料 / 社會工作室",
          en: "Simulated directory / Social Work",
        },
        updated: "2026-11-28",
      },
    ],
  },
  {
    id: "harbor",
    name: { zh: "港灣綜合醫院", en: "Harbor General Hospital" },
    short: { zh: "港灣", en: "Harbor" },
    accent: "#167d82",
    resources: [
      {
        id: "hb-sleep",
        topic: "sleep",
        title: { zh: "夜班復原小站", en: "Night-shift recovery clinic" },
        description: {
          zh: "針對輪班作息與下班後恢復，安排職業健康諮詢。",
          en: "Occupational health support focused on shift routines and recovery after work.",
        },
        format: { zh: "線上 · 20 分鐘", en: "Online · 20 min" },
        hours: { zh: "週一、五 08:00–11:00", en: "Mon & Fri, 08:00–11:00" },
        access: {
          zh: "早班時段友善夜班員工",
          en: "Morning slots designed for night-shift staff",
        },
        nextSlot: {
          zh: "下一個示範時段：週一 08:30",
          en: "Demo slot: Monday, 08:30",
        },
        source: {
          zh: "模擬院內資料 / 職業醫學科",
          en: "Simulated directory / Occupational Medicine",
        },
        updated: "2026-11-28",
      },
      {
        id: "hb-work",
        topic: "workload",
        title: { zh: "工作調適支持室", en: "Work adjustment support" },
        description: {
          zh: "討論負荷、休息與復工的實際安排，協助提出可行的工作調整。",
          en: "Explore workload, protected rest and return-to-work adjustments.",
        },
        format: { zh: "實體 · 30 分鐘", en: "In person · 30 min" },
        hours: { zh: "週二至四 13:00–17:00", en: "Tue–Thu, 13:00–17:00" },
        access: {
          zh: "由員工決定是否邀請主管加入",
          en: "You choose whether to involve your manager",
        },
        nextSlot: {
          zh: "下一個示範時段：週二 15:00",
          en: "Demo slot: Tuesday, 15:00",
        },
        source: {
          zh: "模擬院內資料 / 員工健康室",
          en: "Simulated directory / Staff Health",
        },
        updated: "2026-11-28",
      },
      {
        id: "hb-emotion",
        topic: "emotions",
        title: { zh: "港灣心理支持預約", en: "Harbor counselling service" },
        description: {
          zh: "提供低落、焦慮與工作事件後的心理支持，先由專業人員了解需要。",
          en: "Professional support for low mood, anxiety and the impact of difficult work events.",
        },
        format: {
          zh: "視訊／實體 · 50 分鐘",
          en: "Video / in person · 50 min",
        },
        hours: { zh: "週一至六，採預約制", en: "Mon–Sat, by appointment" },
        access: {
          zh: "可選院外合作心理師",
          en: "An external partner counsellor is available",
        },
        nextSlot: {
          zh: "下一個示範時段：週六 10:00",
          en: "Demo slot: Saturday, 10:00",
        },
        source: {
          zh: "模擬院內資料 / 心理支持方案",
          en: "Simulated directory / Counselling program",
        },
        updated: "2026-11-28",
      },
      {
        id: "hb-relations",
        topic: "relationships",
        title: { zh: "同儕支持與職場相談", en: "Peer & workplace support" },
        description: {
          zh: "提供職場衝突、團隊互動與不友善事件的保密相談。",
          en: "A confidential first conversation about team conflict, communication or mistreatment.",
        },
        format: {
          zh: "電話／實體 · 25 分鐘",
          en: "Phone / in person · 25 min",
        },
        hours: { zh: "週一至五 10:00–18:00", en: "Mon–Fri, 10:00–18:00" },
        access: {
          zh: "可不具名詢問",
          en: "Anonymous process inquiries are welcome",
        },
        nextSlot: {
          zh: "下一個示範時段：週三 16:00",
          en: "Demo slot: Wednesday, 16:00",
        },
        source: {
          zh: "模擬院內資料 / 同儕支持站",
          en: "Simulated directory / Peer Support",
        },
        updated: "2026-11-28",
      },
      {
        id: "hb-life",
        topic: "practical",
        title: { zh: "員工生活支持導航", en: "Staff life resource navigation" },
        description: {
          zh: "連結照顧、家庭、財務與福利資源，由你決定下一步。",
          en: "Connect with caregiving, family, financial and benefits resources at your own pace.",
        },
        format: { zh: "線上 · 30 分鐘", en: "Online · 30 min" },
        hours: { zh: "週一、四 09:00–17:00", en: "Mon & Thu, 09:00–17:00" },
        access: {
          zh: "資源詢問不影響考核",
          en: "Resource inquiries are separate from evaluation",
        },
        nextSlot: {
          zh: "下一個示範時段：週四 14:00",
          en: "Demo slot: Thursday, 14:00",
        },
        source: {
          zh: "模擬院內資料 / 員工福利服務",
          en: "Simulated directory / Staff Benefits",
        },
        updated: "2026-11-28",
      },
    ],
  },
];
export const PERSONAS = [
  {
    id: "nurse",
    name: { zh: "輪班護理師", en: "Shift nurse" },
    initial: "N",
    shift: { zh: "輪班中 · 示範角色", en: "Rotating shifts · demo persona" },
  },
  {
    id: "admin",
    name: { zh: "行政同仁", en: "Administrative colleague" },
    initial: "A",
    shift: { zh: "日班 · 示範角色", en: "Day shift · demo persona" },
  },
];
