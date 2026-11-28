import type { Topic } from "./types";

// Synthetic examples train a real multinomial Naive Bayes text classifier.
// It predicts a resource topic, NEVER a condition, urgency or clinical risk.
export const TRAINING: Record<Exclude<Topic, "general">, string[]> = {
  sleep: [
    "夜班後一直睡不著",
    "輪班作息很亂",
    "白天睡覺容易醒",
    "連上大夜睡眠不足",
    "下班躺著腦袋還很清醒",
    "想找輪班睡眠諮詢",
    "睡不好很疲倦",
    "晚上失眠白天很睏",
    "上夜班要怎麼休息",
    "休假還是睡不飽",
    "半夜醒來睡不回去",
    "生理時鐘亂掉",
    "I cannot sleep after night shifts",
    "My rotating shifts disrupt my sleep",
    "I wake up often when sleeping during the day",
    "Insomnia keeps me awake at night",
    "I need sleep support for shift work",
    "My sleep schedule is irregular",
    "I feel sleepy after a bad night",
    "I struggle to fall asleep",
    "Night duty affects my body clock",
    "Rest after a night shift is difficult",
    "I am not sleeping well",
    "I need help with insomnia",
  ],
  workload: [
    "工作量太大沒時間休息",
    "人力不足一直加班",
    "每天忙到沒空吃飯",
    "想討論工作調整",
    "排班太密沒有喘息空間",
    "工作快把精力耗盡",
    "下班還一直處理工作",
    "連續值班沒有休息",
    "想要協商減少工作負荷",
    "工作壓力大到快撐不住",
    "事情做不完一直被追加任務",
    "復工需要調整工時",
    "My workload is overwhelming",
    "Too much overtime and no breaks",
    "We are understaffed and exhausted",
    "I want to discuss workplace adjustments",
    "I cannot take a break at work",
    "Back to back shifts leave no recovery time",
    "I need support with excessive work demands",
    "I work through lunch every day",
    "Work tasks never end",
    "I need a return to work plan",
    "Work pressure is draining my energy",
    "I need protected rest breaks",
  ],
  relationships: [
    "同事一直排擠我",
    "主管講話讓我很不舒服",
    "遇到職場霸凌不知道找誰",
    "跟同事發生衝突",
    "跨單位溝通很困難",
    "被同事羞辱不敢說",
    "想了解職場申訴流程",
    "團隊溝通出問題",
    "上司一直責罵我",
    "同事對我不友善",
    "工作場合受到不公平對待",
    "想找人談團隊人際問題",
    "I am being bullied at work",
    "Conflict with my colleague makes work hard",
    "My manager humiliates me",
    "I need help with workplace communication",
    "My team excludes me",
    "I want to understand the complaint process",
    "I feel mistreated by a supervisor",
    "Team relationships have become difficult",
    "I need support after harassment",
    "My coworker speaks disrespectfully",
    "I am afraid to speak up in my team",
    "We have communication problems",
  ],
  emotions: [
    "最近心情很低落",
    "一直焦慮擔心做錯事",
    "想找心理師聊聊",
    "看到病人離世後一直難過",
    "每天都想哭",
    "心裡很悶不知道找誰說",
    "最近什麼都提不起興趣",
    "想預約心理諮商",
    "一直自責放不下",
    "感覺很孤單需要有人陪我談",
    "工作事件後情緒很受影響",
    "擔心被別人知道我去諮商",
    "I feel anxious all the time",
    "My mood has been very low",
    "I would like to talk to a counsellor",
    "I keep crying after a difficult patient event",
    "I need emotional support",
    "I feel lonely and would like someone to talk to",
    "I worry constantly about mistakes",
    "I want a confidential counselling appointment",
    "I feel guilty after losing a patient",
    "I have lost interest in things I used to enjoy",
    "I feel sad and overwhelmed emotionally",
    "Can I speak with a mental health professional",
  ],
  practical: [
    "家人需要照顧壓力很大",
    "經濟壓力讓我很煩惱",
    "想詢問員工福利補助",
    "照顧小孩和上班很難兼顧",
    "家人生病需要長照資源",
    "房租繳不出來想找資源",
    "需要照顧父母不知道怎麼安排",
    "家庭壓力影響工作",
    "想找財務與生活支持",
    "需要托育資源",
    "家裡發生事情需要幫忙",
    "想了解照顧者協助方案",
    "I am struggling with family caregiving",
    "Financial pressure is affecting my life",
    "I need help finding childcare resources",
    "My parent is ill and needs care",
    "I need information about employee benefits",
    "I cannot balance family responsibilities and work",
    "I am worried about paying rent",
    "I need support with elder care",
    "Can someone help with practical life resources",
    "I need financial and family support",
    "I am looking after a sick relative",
    "Childcare and caregiving are difficult",
  ],
};

export function tokenize(text: string): string[] {
  const normalized = text.toLowerCase().normalize("NFKC");
  const englishTokens: string[] = normalized.match(/[a-z]+/g) ?? [];
  const english = englishTokens.filter((w) => w.length > 2);
  const chinese: string[] = [];
  for (const chunk of normalized.match(/[\u3400-\u9fff]+/g) ?? []) {
    for (let i = 0; i < chunk.length; i++) {
      chinese.push(chunk[i]);
      if (i + 1 < chunk.length) chinese.push(chunk.slice(i, i + 2));
    }
  }
  return [...new Set([...english, ...chinese])];
}
export function trainModel(training = TRAINING) {
  const labels = Object.keys(training) as Exclude<Topic, "general">[];
  const vocab = new Set<string>();
  const counts = {} as Record<(typeof labels)[number], Map<string, number>>;
  const totals = {} as Record<(typeof labels)[number], number>;
  for (const label of labels) {
    const count = new Map<string, number>();
    let total = 0;
    for (const phrase of training[label])
      for (const token of tokenize(phrase)) {
        vocab.add(token);
        count.set(token, (count.get(token) ?? 0) + 1);
        total++;
      }
    counts[label] = count;
    totals[label] = total;
  }
  return { labels, vocab, counts, totals };
}
const MODEL = trainModel();
export interface Routing {
  topic: Topic;
  evidence: string[];
  uncertain: boolean;
  candidates: { topic: Topic; score: number }[];
}
export function classify(query: string): Routing {
  const tokens = tokenize(query).filter((t) => MODEL.vocab.has(t));
  if (!tokens.length)
    return { topic: "general", evidence: [], uncertain: true, candidates: [] };
  const candidates = MODEL.labels
    .map((topic) => ({
      topic,
      score: tokens.reduce(
        (sum, token) =>
          sum +
          Math.log(
            ((MODEL.counts[topic].get(token) ?? 0) + 0.6) /
              (MODEL.totals[topic] + 0.6 * MODEL.vocab.size),
          ),
        0,
      ),
    }))
    .sort((a, b) => b.score - a.score);
  const top = candidates[0];
  const margin = top.score - candidates[1].score;
  const evidence = tokens
    .filter((t) => (MODEL.counts[top.topic].get(t) ?? 0) >= 2)
    .sort(
      (a, b) =>
        b.length - a.length ||
        (MODEL.counts[top.topic].get(b) ?? 0) -
          (MODEL.counts[top.topic].get(a) ?? 0),
    )
    .filter(
      (t, i, list) => !list.slice(0, i).some((other) => other.includes(t)),
    )
    .slice(0, 4);
  const uncertain = tokens.length < 2 || margin < 0.7 || evidence.length === 0;
  return {
    topic: uncertain ? "general" : top.topic,
    evidence,
    uncertain,
    candidates,
  };
}
// Conservative, explicit safety routing precedes ML. This is not a reliable crisis detector.
export function hasSafetyLanguage(query: string): boolean {
  return /自殺|自殘|自傷|不想活|想死|結束生命|傷害自己|傷害別人|傷害他人|suicid|self[ -]?harm|kill myself|hurt myself|harm myself|want to die|end(?:ing)? my life|hurt someone/i.test(
    query,
  );
}
