// لعبة العباقرة 33.34.0 — «حملة الدبابات»: مراحل اللعب الفردي.
// Each stage is one round on a fixed map: you against a team of enemy tanks (kinds and skill in core.js).
// Stars come from the health you finish with. Progress stays on this phone.
import { TANK_KINDS } from './core.js?v=33.59.41-armada1';

export const CHAPTERS = Object.freeze([
  { id: 'camp', name: 'معسكر التدريب', about: 'أول خطوات القائد: حركة، تصويب، وغطاء' },
  { id: 'valley', name: 'الوادي الحار', about: 'ممرات وحصون، والأعداء صاروا اثنين' },
  { id: 'maze', name: 'المتاهة', about: 'صواريخ موجّهة وبراميل تنفجر' },
  { id: 'kings', name: 'معركة القادة', about: 'المدرّعات والقائد الأخير' },
  { id: 'eclipse', name: 'عملية الكسوف', about: 'هجوم متزامن وكتائب صواريخ ومواجهة قائدين' },
]);

const S = (map, enemies, name) => ({ map, enemies: enemies.map(([kind, skill]) => ({ kind, skill })), name });
export const STAGES = Object.freeze([
  // معسكر التدريب
  S(0, [['scout', 0]], 'أول طلقة'),
  S(1, [['trooper', 0]], 'غطاء الحجر'),
  S(2, [['scout', 0], ['scout', 0]], 'اثنين على واحد'),
  S(0, [['trooper', 1]], 'جندي حقيقي'),
  S(3, [['gunner', 1]], 'الرشّاش'),
  S(4, [['heavy', 0]], 'المدرّعة'),
  // الوادي الحار
  S(3, [['trooper', 1], ['scout', 1]], 'الممرات'),
  S(5, [['rocket', 1]], 'صاروخ موجّه'),
  S(4, [['gunner', 1], ['trooper', 0]], 'حصار الحصن'),
  S(6, [['scout', 1], ['scout', 1], ['scout', 0]], 'سرب الكشّافة'),
  S(3, [['heavy', 1]], 'الدرع الثقيل'),
  S(4, [['heavy', 1], ['gunner', 1]], 'حامية الحصن'),
  // المتاهة
  S(3, [['rocket', 1], ['trooper', 0]], 'نار من بعيد'),
  S(6, [['gunner', 2]], 'رشّاش النخبة'),
  S(5, [['trooper', 1], ['trooper', 0], ['scout', 0]], 'كمين المتاهة'),
  S(4, [['heavy', 2]], 'المدرّعة الذكية'),
  S(1, [['rocket', 2], ['scout', 1]], 'صياد الصواريخ'),
  S(4, [['boss', 1]], 'القائد الأول'),
  // معركة القادة
  S(3, [['gunner', 1], ['gunner', 1]], 'مطر الرصاص'),
  S(4, [['heavy', 1], ['rocket', 1]], 'الدرع والصاروخ'),
  S(4, [['trooper', 2], ['trooper', 2], ['scout', 2]], 'فرقة النخبة'),
  S(6, [['rocket', 2], ['gunner', 1]], 'حقل النار'),
  S(5, [['heavy', 2], ['heavy', 1], ['scout', 1]], 'جدار الحديد'),
  S(4, [['boss', 2]], 'القائد الأخير'),
  S(3, [['scout', 3], ['gunner', 2]], 'اختراق الخطوط'),
  S(2, [['heavy', 1], ['rocket', 2], ['trooper', 1]], 'حماية القافلة'),
  S(6, [['rocket', 1], ['rocket', 1], ['scout', 2]], 'سماء مشتعلة'),
  S(5, [['gunner', 3], ['heavy', 2]], 'تحت الحصار'),
  S(1, [['boss', 2], ['scout', 1], ['gunner', 1]], 'حرس القائد'),
  S(4, [['boss', 1], ['boss', 1]], 'قائدا الكسوف'),
]);
export const PER_CHAPTER = 6;
export const chapterOf = (i) => Math.floor(i / PER_CHAPTER);
export const stageLabel = (i) => STAGES[i]?.name || '';
export const enemyNames = (stage) => stage.enemies.map((e) => TANK_KINDS[e.kind]?.name || e.kind);

/** Your tank in a stage: a commander's tank, tougher the more enemies there are, with harder-hitting shells. */
export const heroFor = (stage) => ({ kind: 'trooper', hp: 220 + 95 * (stage.enemies.length - 1), dmg: 1.25 });
/** Stars for a win: by the health you finish with. */
export function starsFor(hp, maxHp = 170) { const f = Math.max(0, hp) / maxHp; return f >= 0.6 ? 3 : f >= 0.3 ? 2 : 1; }

const KEY = 'bs-tanks-campaign-v1';
export function loadProgress() {
  try { const d = JSON.parse(localStorage.getItem(KEY) || '{}'); const stars = Array.isArray(d.stars) ? d.stars.slice(0, STAGES.length).map((n) => Math.max(0, Math.min(3, n | 0))) : []; return { stars }; } catch { return { stars: [] }; }
}
export function saveResult(i, stars) {
  const p = loadProgress(); const before = p.stars[i] || 0; p.stars[i] = Math.max(before, stars);
  try { localStorage.setItem(KEY, JSON.stringify({ v: 1, stars: p.stars })); } catch {}
  return { best: p.stars[i], improved: p.stars[i] > before, first: !before };
}
/** A stage opens when the one before it is won; a chapter's first stage also needs half the stars of the chapter before. */
export function unlocked(i, p = loadProgress()) {
  if (i <= 0) return true;
  if (!(p.stars[i - 1] > 0)) return false;
  if (i % PER_CHAPTER === 0) { const from = i - PER_CHAPTER, got = p.stars.slice(from, i).reduce((a, b) => a + (b || 0), 0); return got >= PER_CHAPTER * 3 / 2; }
  return true;
}
export const totalStars = (p = loadProgress()) => p.stars.reduce((a, b) => a + (b || 0), 0);
