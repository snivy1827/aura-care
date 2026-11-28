# Video plan — target 5:20, maximum 6:00

English interface, readable desktop size. Reset synthetic examples first. Show working interactions rather than slides. Use fictional data only.

## 0:00–0:35 — The person

**Show:** Home, Qingchuan, Shift nurse.

> Hospital employees care for everyone else. When they need support themselves, knowing where to start is not always easy. Imagine a nurse after several night shifts: sleep is poor, energy is low, and support services are scattered across different channels.
>
> AURA Care connects a short private reflection with a practical next step at that employee's own hospital.

## 0:35–1:25 — Notice

**Show:** Daily check-in → Night-shift example → storage acknowledgment → save → refresh.

> These five questions are custom reflection, not a diagnostic scale. I notice my mood, sleep, energy, room to recover, and support. These are fictional demo answers.
>
> Saving updates today's record. It stays in this browser. The trend compares with my past; initial history is explicitly synthetic. The average is not a depression probability or clinical threshold.

## 1:25–2:45 — Choose and reach

**Show:** Find support → type `I cannot sleep after night shifts` → search → service details → simulated booking → Home → switch hospital.

> I don't have to know the program's name. I describe a need. A small on-device classifier routes it to a resource topic and retrieves from this hospital's directory.
>
> I can see text clues, source, hours and access conditions. The model does not invent a treatment. I can save a simulated booking: no hospital receives the request.
>
> Switching hospitals changes the service directory and demo records. This demonstrates an integration shape; I have not connected real hospital databases.

## 2:45–3:35 — AI with boundaries

**Show:** Search `xyzqv 928372`; open Need immediate support.

> This is a multinomial Naive Bayes model, trained on 120 synthetic bilingual examples. It learns token likelihoods for five resource topics. It is not an LLM or therapist.
>
> Unfamiliar inputs keep all options open. Explicit safety-language rules take priority, and immediate support is accessible without the classifier. There is no live monitoring, and keyword rules do not replace human safety assessment.

## 3:35–4:20 — Workplace conditions

**Show:** Hospital insights → Administration + Night shift.

> Supporting staff also means considering working conditions. This view uses separate synthetic aggregates, not the private entries I typed.
>
> Small groups are hidden. This is a visible prototype rule, not production anonymity. Real deployment needs governance and protection against repeated-query inference.

## 4:20–4:55 — Control and verification

**Show:** Data & privacy controls; language toggle.

> Users can export or clear their local records. The app works in Chinese and English, on desktop and mobile, without an API key or ChatGPT login.
>
> Tests cover routing, uncertainty, explicit safety language, scoped records, daily updates and small groups. Thirty synthetic development cases produced 26 correct routes and four abstentions. This is not independent validation.

## 4:55–5:20 — Learning and attribution

**Show:** Project & methods → Home.

> This is my solo adaptation of our team's MIT-licensed NASA AURA-Space project. I retained the web foundation and rebuilt the employee workflows. I used OpenAI Codex for coding assistance, reviewed the logic, and tested the result.
>
> My main lesson: a convincing health interface is not evidence of a valid health claim. Next come staff interviews, independent usability testing and reviewed hospital integration. AURA Care helps a caregiver notice a need, choose support, and take one small next step.

## 錄製提醒

- 用自己的話，慢慢講，預留剪輯時間，總長約 5:00–5:40。
- 不加入未做的訪談、引言、節省時間或健康成效。
- 畫面要能讀清楚來源與題目，不拍私人分頁／真實健康資料。
- 原團隊保留致謝，這次只列真正參賽者。
- 完成影片後上傳公開／不公開連結 YouTube 或 Vimeo，將真實網址放入 Devpost。
