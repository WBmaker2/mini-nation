type Language = "ko" | "en";

interface CompiledPattern {
  regex: RegExp;
  order: string[];
  english: string;
  weight: number;
}

const EXACT: Record<string, string> = {};
const PATTERNS: CompiledPattern[] = [];

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function compilePattern(korean: string, english: string): CompiledPattern | null {
  const parts = korean.split(/⟦(\d+)⟧/);
  if (parts.length < 3) return null;
  const order: string[] = [];
  let source = "^";
  let weight = 0;
  for (let index = 0; index < parts.length; index += 1) {
    const part = parts[index];
    if (index % 2 === 0) {
      source += escapeRegex(part);
      weight += part.length;
    } else {
      if (!order.includes(part)) order.push(part);
      source += "(.+?)";
    }
  }
  source += "$";
  try {
    return { regex: new RegExp(source), order, english, weight };
  } catch {
    return null;
  }
}

let dictionaryLoaded = false;
let dictionaryLoading: Promise<void> | null = null;

function buildDictionary(entries: Record<string, string>): void {
  for (const key of Object.keys(EXACT)) delete EXACT[key];
  PATTERNS.length = 0;
  for (const [korean, english] of Object.entries(entries)) {
    if (!/[가-힣]/.test(korean)) continue;
    if (korean.includes("⟦")) {
      const compiled = compilePattern(korean, english);
      if (compiled) PATTERNS.push(compiled);
    } else {
      EXACT[korean] = english;
    }
  }
  // 더 구체적인(고정 글자가 많은) 템플릿을 먼저 적용한다.
  PATTERNS.sort((a, b) => b.weight - a.weight);
  dictionaryLoaded = true;
}

/** 영어 사전을 지연 로딩한다. 한국어만 쓰는 방문자는 이 청크를 받지 않는다. */
export function loadEnglishDictionary(): Promise<void> {
  if (dictionaryLoaded) return Promise.resolve();
  if (!dictionaryLoading) {
    dictionaryLoading = import("./en.json").then((module) => {
      const data = module.default as unknown as { entries: Record<string, string> };
      buildDictionary(data.entries);
    });
  }
  return dictionaryLoading;
}

const KOREAN = /[가-힣]/;

/** 자주 쓰이는 고정 어구/토큰은 사전 생성 결과와 별개로 항상 정확히 번역한다. */
const JIT: Record<string, string> = {
  "공유받은 나라": "Shared nation",
  "지금 본 결과": "Current result",
  "지금 결과": "Current result",
  "미리내 나라": "Mirinae",
  "작은 나라": "Small nation",
  "30일 결과": "30-Day Results",
  "30일 시뮬레이션": "30-Day Simulation",
  "30일 결과 요약": "30-Day Result Summary",
  "마이크로 국가 헌법 놀이터": "Mini Nation",
  "제5조 이웃 돕기": "Article 5 · Helping neighbors",
  "제5조 세금 내기": "Article 5 · Paying taxes",
  "제4조 예산": "Article 4 · Budget",
  "제3조 다수결": "Article 3 · Majority vote",
  "제3조 숙의 합의": "Article 3 · Deliberative consensus",
  "제3조 추첨 시민회의": "Article 3 · Citizens' assembly by lottery",
  "제3조 시민 투표+대표자 위임": "Article 3 · Vote + delegate to representatives",
  "왜 골랐나요?": "Why did we choose it?",
  "이번 5일의 사건": "The event for these five days",
  "다음 5일로": "Next 5 days",
  "30일 결과 보기": "View 30-day results",
  "다음 30일로": "Next 5 days",
  "같음": "Same",
  "다름": "Different",
  "이번 장면": "This scene",
  "한국어": "한국어",
  "필요": "needs",
  "생계": "Livelihood", "안전": "Safety", "존중": "Respect", "건강": "Health", "학습": "Learning", "문화": "Culture", "표현": "Expression",
  "자유": "Freedom", "평등": "Equality", "안정": "Security", "참여": "Participation",
  "생활 기반": "Living basics", "교육·문화": "Education & culture", "안전·환경": "Safety & environment",
  "모둠 토론용 인쇄 자료": "Printable material for group discussion",
  "A4 조항 카드 인쇄": "Print A4 clause cards",
  "A4 회의 기록 카드 인쇄": "Print A4 meeting card",
  "권리 카드": "Right card", "의사결정 카드": "Decision card", "책임·의무 카드": "Responsibility card",
  "인쇄 대화상자에서 용지를 A4, 배율 100%, 머리글·바닥글 끄기를 권해요.": "In the print dialog, choose A4, 100% scale, and turn off headers and footers.",
  "가상의 나라를 설계하는 수업 자료": "Classroom material for designing an imaginary country",
  "기본 16장(권리 8·의사결정 3·책임 5)과 확장 5장(권리 4·의사결정 1)을 A4 한 장에 8장씩(2열 × 4행), 모두 3장으로 인쇄해요. 카드마다 기대와 부담이 함께 적혀 있어요.": "Print 16 core cards (8 rights, 3 decision rules, 5 responsibilities) and 5 expansion cards (4 rights, 1 decision rule), 8 per A4 sheet in a 2×4 grid—3 pages total. Each card shows both hope and burden.",
  "6명의 가상 시민이 사는 작은 나라의 헌법을 카드 5조로 만들어 보세요. 30일 동안 여섯 가지 사건을 겪으며 시민의 삶이 어떻게 달라지는지 비교합니다.": "Build a constitution for a small country of six virtual citizens using five cards. Over 30 days, follow six events and see how their lives change—then compare.",
  "이름·하는 일·필요 3개·걱정은 고정되어 있고, 초기 상태와 기질은 시드에 따라 달라져요.": "Names, roles, three needs, and worries are fixed. Initial levels and sensitivities change with the seed.",
  "같은 시드로 다른 헌법을 만들면 시민 6명과 사건은 그대로, 헌법에 따른 결과만 달라져요.": "A new constitution with the same seed keeps the same six citizens and events; only the outcomes change.",
  "공유받은 헌법으로 새 나라를 시작했어요. 같은 시드·같은 헌법이면 같은 결과가 나와요.": "Started a new nation from the shared constitution. The same seed and constitution always give the same results.",
  "비교 헌법과 같은 시드·시나리오로 내 헌법을 다시 실행했어요.": "Re-ran your constitution with the other constitution's seed and scenario.",
  "세 번째 헌법은 두 번째 헌법을 넣은 뒤 함께 표로 보여 줘요.": "Add the second constitution first; the third will then appear in the comparison table.",
  "아직 헌법 5조가 모두 정해지지 않았어요.": "Not all five articles are set yet.",
  "말과 선택의 기본은 지켜졌고, 더 넓힐 여지가 남았어요.": "The basics of speech and choice were protected, with room to grow.",
  "표현과 선택의 폭이 좁아 답답함을 느낀 시민이 있었어요.": "Some citizens felt boxed in because expression and choice were narrow.",
  "스스로 말하고 선택할 수 있는 폭이 넓게 열려 있었어요.": "There was wide room to speak and choose for oneself.",
  "여러 시민의 필요가 비교적 고르게 채워졌어요.": "Citizens' needs were met fairly evenly.",
  "어느 정도 균형을 이뤘지만 시민마다 온도 차이가 있었어요.": "There was some balance, but citizens experienced it differently.",
  "일부 시민의 필요가 뒤처져 격차가 남았어요.": "Some citizens' needs fell behind, leaving a gap.",
  "예측할 수 있고 안전한 일상을 보내는 데 힘이 실렸어요.": "Daily life felt predictable and safe.",
  "큰 흔들림은 없었지만 작은 불안이 남았어요.": "There was no major disruption, but some unease remained.",
  "안전과 생활의 기반이 흔들려 불안한 시민이 있었어요.": "The foundations of safety and livelihood shook for some citizens.",
  "시민들이 결정 과정에 목소리를 내고 참여할 기회가 넓었어요.": "Citizens had broad chances to speak up and take part in decisions.",
  "참여의 길은 열려 있었지만 더 채울 부분이 있었어요.": "There were ways to participate, but room to do more.",
  "결정 과정에서 내 목소리가 멀다고 느낀 시민이 있었어요.": "Some citizens felt their voice was far from the decisions.",
};

const PROCESS_NARRATIVES: Record<string, string> = {
  "다수결 덕분에 빠르게 방향을 정하고 실행할 수 있었어요.": "Majority vote allowed a quick decision and fast action.",
  "다수결로 빠르게 정했지만, 소수 의견을 낸 시민은 충분히 들리지 않았다고 느꼈어요.": "It was fast, but citizens in the minority felt their voices were not heard enough.",
  "함께 의논해 많은 시민이 납득할 결정을 만들었어요.": "Discussion produced a decision many citizens could accept.",
  "토론으로 서로의 사정을 들으며 소수 의견도 결정에 담았어요.": "Deliberation let citizens hear each other and include minority views.",
  "충분히 토론하느라 결정이 늦어져 급한 대응이 조금 힘들었어요.": "Thorough discussion slowed the response in an urgent situation.",
  "추첨으로 뽑힌 시민회의가 누구나 참여할 수 있는 기회를 만들었어요.": "The randomly selected assembly gave everyone a chance to take part.",
  "추첨으로 공정하게 맡겼지만, 경험과 일관성이 조금 부족했어요.": "The lottery was fair, but experience and consistency were lacking.",
  "시민 투표로 방향을 정하고 대표가 세부 내용을 맡아 처리했어요.": "Citizens voted on the direction and representatives handled the details.",
  "시민이 큰 방향을 투표로 정하고 대표가 빠르게 실행했어요.": "Citizens voted on the big direction and representatives acted quickly.",
  "대표에게 맡긴 전문가의 판단으로 꼼꼼하게 처리했어요.": "Delegated experts handled the issue carefully.",
  "시민 투표로 맡겼지만 대표에게 넘긴 결정이 시민의 뜻과 조금 멀어졌어요.": "The vote set the direction, but the delegates' decision drifted from citizens' wishes.",
};

const RIGHT_PHRASES: Record<string, string> = {
  "생각과 불만을 말로 드러낼 수 있게 했어요.": "Let people put thoughts and complaints into words.",
  "배우고 익힐 기회를 받쳐 주었어요.": "Supported opportunities to learn and practice.",
  "아플 때 돌볼 수 있는 바탕이 되었어요.": "Gave a foundation for care when people are sick.",
  "잠시 쉬어 갈 여지를 만들었어요.": "Made room for a short rest.",
  "깨끗한 생활 환경을 바라는 목소리를 담았어요.": "Carried voices asking for a clean living environment.",
  "문화를 즐길 기회를 넓혔어요.": "Widened chances to enjoy culture.",
  "혼자만의 시간과 공간을 지켜 주었어요.": "Protected private time and space.",
  "어려울 때 도움을 요청할 길을 열었어요.": "Opened a way to ask for help in hard times.",
  "배움과 소식을 주고받을 길을 열었어요.": "Opened a path to share learning and news.",
  "지난 기록이 함부로 퍼지지 않게 지켜 주었어요.": "Protected past records from spreading without consent.",
  "동물과 자연이 함께 살아갈 자리를 마련했어요.": "Made room for animals and nature to thrive together.",
  "다음 세대의 삶을 미리 살피게 했어요.": "Encouraged looking ahead to the next generation.",
};

const DUTY_PHRASES: Record<string, string> = {
  "공공 서비스의 재원을 함께 마련했어요.": "Pooled resources for public services.",
  "이웃이 서로를 살피게 했어요.": "Encouraged neighbors to look out for one another.",
  "마을 환경을 함께 돌보게 했어요.": "Encouraged everyone to care for the village environment.",
  "정한 절차와 약속을 지키게 했어요.": "Encouraged keeping agreed rules and procedures.",
  "강제 대신 시민의 자율에 맡겼어요.": "Left matters to citizens' own choices instead of mandates.",
};

const CONTEXT_EN: Record<string, string> = {
  "일상적인 결정": "a routine decision",
  "빠른 결정이 필요한 상황": "an urgent situation",
  "소수 의견이 갈리는 상황": "a situation split by minority views",
  "전문성과 일관성이 필요한 상황": "a situation needing expertise and consistency",
};

const FIT_EN: Record<string, string> = {
  "넉넉하게 쓸 수 있었어요.": "Plenty of budget was available.",
  "쓸 수 있었어요.": "Enough budget was available.",
  "많이 부족했어요.": "The budget fell far short.",
};

const BUDGET_EN: Record<string, string> = {
  "생활 기반": "Living basics",
  "교육·문화": "Education & culture",
  "안전·환경": "Safety & environment",
  "생활": "Living",
};

const METRIC_EN: Record<string, string> = { 자유: "Freedom", 평등: "Equality", 안정: "Security", 참여: "Participation" };

function token(raw: string, depth: number): string {
  const value = raw.trim();
  if (!value || !KOREAN.test(value)) return value;
  if (JIT[value] !== undefined) return JIT[value];
  return translateCore(value.replace(/\s+/g, " "), depth + 1);
}

function specialRule(core: string, depth: number): string | null {
  // 페이지 제목: "X · 마이크로 국가 헌법 놀이터"
  const brand = /^(.+) · 마이크로 국가 헌법 놀이터$/.exec(core);
  if (brand) {
    const prefix = brand[1].trim();
    for (const key of Object.keys(JIT)) {
      if (prefix === key) return `${JIT[key]} · Mini Nation`;
    }
    const translated = translateCore(prefix, depth + 1);
    if (!KOREAN.test(translated) || !KOREAN.test(prefix)) return `${translated} · Mini Nation`;
  }
  // 제3조 결정: "제3조 다수결: 상황이라 과정 만족은 74점이에요. 설명"
  const decision = /^제(\d+)조 (.+?): (.+?)이라 과정 만족은 (\d+)점이에요\. (.+)$/.exec(core);
  if (decision) {
    const [, article, title, context, score, narrative] = decision;
    const contextEn = CONTEXT_EN[context] ?? token(context, depth);
    const titleEn = token(title, depth);
    const narrativeEn = PROCESS_NARRATIVES[narrative.trim()] ?? token(narrative, depth);
    return `Article ${article} · ${titleEn}: ${contextEn}. Process satisfaction: ${score}/100. ${narrativeEn}`;
  }
  // 제4조 예산: ...
  const budget = /^제(\d+)조 예산: 이 사건에 쓸 수 있는 예산은 (.+?)으로 12칸의 (\d+)%예요\. (.+)$/.exec(core);
  if (budget) {
    const [, article, list, percent, fit] = budget;
    const parts = list.split(" · ").map((part) => {
      const item = /^(.+?) (\d+)칸$/.exec(part.trim());
      if (!item) return token(part, depth);
      const name = BUDGET_EN[item[1].trim()] ?? token(item[1], depth);
      const count = Number(item[2]);
      return `${name} ${count} ${count === 1 ? "block" : "blocks"}`;
    });
    const fitEn = FIT_EN[fit.trim()] ?? token(fit, depth);
    return `Article ${article} · Budget: This event can draw on ${parts.join(" + ")} — ${percent}% of the 12 blocks. ${fitEn}`;
  }
  // 조항 설명: "제1조 표현의 자유: … 제5조 이웃 돕기: …"
  const clause = /^제(\d+)조 (.+?): (.+?) 제(\d+)조 (.+?): (.+)$/.exec(core);
  if (clause) {
    const [, a1, t1, p1, a2, t2, p2] = clause;
    const phrase1 = RIGHT_PHRASES[p1.trim()] ?? DUTY_PHRASES[p1.trim()] ?? token(p1, depth);
    const phrase2 = RIGHT_PHRASES[p2.trim()] ?? DUTY_PHRASES[p2.trim()] ?? token(p2, depth);
    return `Article ${a1} · ${token(t1, depth)}: ${phrase1} Article ${a2} · ${token(t2, depth)}: ${phrase2}`;
  }
  // 회의 카드: "세금 내기 — 왜 골랐나요?"
  if (core.endsWith(" — 왜 골랐나요?")) {
    const left = core.slice(0, -" — 왜 골랐나요?".length);
    return `${token(left, depth)} — Why did we choose it?`;
  }
  if (core.startsWith("조항을 보면, ")) {
    const rest = core.slice("조항을 보면, ".length);
    const bits = rest.split(/(?<=\.)\s+/);
    const translated = bits.map((bit) => {
      const decisionVs = /^의사결정은 (.+?) 대 (.+?)로 갈렸어요\.?$/.exec(bit.trim());
      if (decisionVs) return `Decision rules: ${token(decisionVs[1], depth)} vs ${token(decisionVs[2], depth)}.`;
      const dutyVs = /^책임은 (.+?) 대 (.+?)로 달라요\.?$/.exec(bit.trim());
      if (dutyVs) return `Responsibilities: ${token(dutyVs[1], depth)} vs ${token(dutyVs[2], depth)}.`;
      const rightsDiff = /^권리 (\d+)조의 구성도 달라요\.?$/.exec(bit.trim());
      if (rightsDiff) return "The rights articles also differ.";
      const budgetDiff = /^예산은 (.+?)에서 (\d+)칸과 (\d+)칸으로 가장 크게 갈렸어요\.?$/.exec(bit.trim());
      if (budgetDiff) return `The biggest budget gap is ${token(budgetDiff[1], depth)}: ${budgetDiff[2]} vs ${budgetDiff[3]} blocks.`;
      return token(bit, depth);
    });
    return `Looking at the clauses: ${translated.join(" ")}`;
  }
  const gap = /^가장 큰 지표 차이는 (.+?)이에요\. (내 헌법|친구 헌법)이 (\d+)점 높게 나왔어요\.$/.exec(core);
  if (gap) {
    const metric = METRIC_EN[gap[1]] ?? token(gap[1], depth);
    const who = gap[2] === "내 헌법" ? "My constitution" : "The other constitution";
    return `The biggest gap is in ${metric.toLowerCase()}: ${who} is ahead by ${gap[3]} points.`;
  }
  const budgetLabel = /^예산\((.+?)\)$/.exec(core);
  if (budgetLabel) return `Budget (${BUDGET_EN[budgetLabel[1]] ?? token(budgetLabel[1], depth)})`;
  const support = /^이 조항들이 (.+?)에 힘이 된다고 봐요\.$/.exec(core);
  if (support) {
    const needMap: Record<string, string> = { 생계: "livelihood", 안전: "safety", 존중: "respect", 건강: "health", 학습: "learning", 문화: "culture", 표현: "expression" };
    return `These clauses support ${needMap[support[1]] ?? token(support[1], depth)}.`;
  }
  const cardsPage = /^조항 카드 (\d+)쪽$/.exec(core);
  if (cardsPage) return `Clause cards page ${cardsPage[1]}`;
  const cardAria = /^(권리|의사결정|책임·의무) 카드: (.+)$/.exec(core);
  if (cardAria) {
    const kindMap: Record<string, string> = { 권리: "Right card", 의사결정: "Decision card", "책임·의무": "Responsibility card" };
    return `${kindMap[cardAria[1]]}: ${token(cardAria[2], depth)}`;
  }
  const deleteHint = /^이 기기에 저장된 진행 중인 나라, 완료한 나라 기록 (\d+)개, 헌법 초안, 설정을 모두 지워요\. 서버에는 아무것도 저장되지 않으므로 어디에서도 복구할 수 없어요\.$/.exec(core);
  if (deleteHint) return `Deletes the nation in progress, ${deleteHint[1]} completed records, the constitution draft, and settings stored on this device. Nothing is stored on a server, so it cannot be recovered.`;
  const printNeed = /^(.+?) (\d+)→(\d+) \(([+-]?\d+)\)$/.exec(core);
  if (printNeed) {
    const needMap: Record<string, string> = { 생계: "Livelihood", 안전: "Safety", 존중: "Respect", 건강: "Health", 학습: "Learning", 문화: "Culture", 표현: "Expression" };
    return `${needMap[printNeed[1]] ?? token(printNeed[1], depth)} ${printNeed[2]} → ${printNeed[3]} (${printNeed[4]})`;
  }
  const cardsFoot = /^조항 카드 (\d+)\/(\d+)$/.exec(core);
  if (cardsFoot) return `Clause cards ${cardsFoot[1]}/${cardsFoot[2]}`;
  // 짧은 조항 표기: "제5조 세금 내기", "제2조 권리 · …"
  const shortArticle = /^제(\d+)조 (?!·)(.+)$/.exec(core);
  if (shortArticle) {
    const inner = shortArticle[2].trim();
    const innerEn = token(inner, depth);
    return `Article ${shortArticle[1]} · ${innerEn}`;
  }
  return null;
}

function compositeRule(core: string, depth: number): string | null {
  if (core.includes(" — ")) {
    const parts = core.split(" — ");
    const translated = parts.map((part) => token(part, depth));
    if (translated.some((part, index) => part !== parts[index])) return translated.join(" — ");
  }
  if (core.includes(" · ")) {
    const parts = core.split(" · ");
    const translated = parts.map((part) => {
      const value = part.trim();
      if (JIT[value] !== undefined) return JIT[value];
      return translateCore(value, depth + 1);
    });
    const changed = translated.some((part, index) => part !== parts[index].trim());
    const noKorean = translated.every((part) => !KOREAN.test(part));
    if (changed || noKorean) return translated.join(" · ");
  }
  const paren = /^(.+?) \((.+)\)$/.exec(core);
  if (paren) {
    const outer = translateCore(paren[1].trim(), depth + 1);
    const inner = translateCore(paren[2].trim(), depth + 1);
    if (outer !== paren[1].trim() || inner !== paren[2].trim()) return `${outer} (${inner})`;
  }
  const sentences = core.split(/(?<=[.!?])\s+/);
  if (sentences.length > 1) {
    const translated = sentences.map((sentence) => token(sentence, depth));
    if (translated.some((part, index) => part !== sentences[index])) return translated.join(" ");
  }
  return null;
}

const MAX_DEPTH = 5;

function translateCore(core: string, depth: number): string {
  const exact = EXACT[core];
  if (exact !== undefined) return exact;
  if (JIT[core] !== undefined) return JIT[core];
  if (depth >= MAX_DEPTH) return core;
  const special = specialRule(core, depth);
  if (special !== null) return special;
  for (const pattern of PATTERNS) {
    const match = pattern.regex.exec(core);
    if (!match) continue;
    let output = pattern.english;
    for (let index = 0; index < pattern.order.length; index += 1) {
      const rawValue = (match[index + 1] ?? "").trim();
      const value = KOREAN.test(rawValue) ? translateCore(rawValue.replace(/\s+/g, " "), depth + 1) : rawValue;
      output = output.split(`⟦${pattern.order[index]}⟧`).join(value);
    }
    return output;
  }
  const composite = compositeRule(core, depth);
  if (composite !== null) return composite;
  return core;
}

/** 한국어 문장을 현재 사전(영어)로 번역한다. 사전에 없으면 원문을 그대로 돌려준다. */
export function translateString(raw: string): string {
  if (!raw || !KOREAN.test(raw)) return raw;
  const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(raw);
  if (!match) return raw;
  const lead = match[1];
  const body = match[2];
  const trail = match[3];
  const core = body.replace(/\s+/g, " ").trim();
  if (!core || core.length > 420) return raw;
  const translated = translateCore(core, 0);
  if (translated === core) return raw;
  // 자리표시자가 남아 있으면 잘못된 번역이므로 원문을 유지한다.
  if (translated.includes("⟦") || translated.includes("⟧")) return raw;
  return `${lead}${translated}${trail}`;
}

const ATTRS = ["aria-label", "placeholder", "title", "alt"] as const;
const TEXT_SKIP = "script, style, noscript, textarea, code, [data-i18n-skip]";

function translateTextNode(node: Text): void {
  const parent = node.parentElement;
  if (!parent || parent.closest(TEXT_SKIP)) return;
  const value = node.nodeValue ?? "";
  if (!KOREAN.test(value)) return;
  const next = translateString(value);
  if (next !== value) node.nodeValue = next;
}

function translateAttributes(element: Element): void {
  if (element.closest("[data-i18n-skip]")) return;
  for (const attr of ATTRS) {
    const value = element.getAttribute(attr);
    if (!value || !KOREAN.test(value)) continue;
    const next = translateString(value);
    if (next !== value) element.setAttribute(attr, next);
  }
}

function translateTree(root: Node): void {
  if (root.nodeType === Node.TEXT_NODE) {
    translateTextNode(root as Text);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return;
  const element = root as Element;
  if (element.nodeType === Node.ELEMENT_NODE) {
    if (element.matches("script, style, noscript")) return;
    translateAttributes(element);
  }
  const children = root.childNodes;
  for (let index = 0; index < children.length; index += 1) {
    translateTree(children[index]);
  }
}

let observer: MutationObserver | null = null;
let translatorEnabled = false;

function startTranslator(): void {
  if (observer) return;
  translateTree(document.documentElement);
  observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === "childList") {
        mutation.addedNodes.forEach((node) => translateTree(node));
        if (mutation.target.nodeType === Node.TEXT_NODE) translateTextNode(mutation.target as Text);
      } else if (mutation.type === "characterData") {
        translateTextNode(mutation.target as Text);
      } else if (mutation.type === "attributes" && mutation.target.nodeType === Node.ELEMENT_NODE) {
        translateAttributes(mutation.target as Element);
      }
    }
  });
  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["aria-label", "placeholder", "title", "alt"],
  });
}

/**
 * 영어 모드일 때 문서 전체와 앞으로 추가되는 DOM(재렌더링·모달·토스트·인쇄 시트)을
 * 사전으로 번역한다. 사전은 동적 import로 불러오고 한국어 모드에서는 아무 일도 하지 않는다.
 */
export function applyLanguage(language: Language): void {
  if (typeof document === "undefined") return;
  document.documentElement.lang = language === "en" ? "en" : "ko";
  if (language !== "en") {
    translatorEnabled = false;
    observer?.disconnect();
    observer = null;
    return;
  }
  translatorEnabled = true;
  if (dictionaryLoaded) {
    startTranslator();
    return;
  }
  void loadEnglishDictionary().then(() => {
    if (translatorEnabled) startTranslator();
  });
}

/**
 * 새 화면에서 한국어/영어 문구를 바로 고를 때 쓰는 도우미.
 * 영어 모드에서도 사전 로딩을 기다리지 않고 새 기능 화면이 즉시 영어로 보인다.
 */
export function L(korean: string, english: string): string {
  return typeof document !== "undefined" && document.documentElement.lang === "en" ? english : korean;
}
