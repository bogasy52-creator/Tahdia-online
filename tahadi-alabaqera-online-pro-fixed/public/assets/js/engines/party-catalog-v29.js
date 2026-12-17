import {quickRoomSeats} from './quick-room-options-v33-14-1.js';
import {partyMode} from './party-modes.js?v=33.19.0';
// 33.9.1: five seconds before the first game, the same as between games
export const PARTY_CAPACITY=20,PARTY_COUNTDOWN_MS=5000,PARTY_BREAK_MS=10000;
// 33.10.6: a list holds every game of the room (there are more than twenty now)
export const PLAYLIST_MAX=30;
export const PARTY_GAMES=Object.freeze([
// 33.10.6: in the order people look for them: questions, quick wits, table games, duels and
// arenas, then the puzzles
 {id:'quiz',name:'تحدي العباقرة',kind:'quiz',real:true,image:'assets/brand/home-v34/quiz.webp',hint:'نفس الأسئلة والوقت للجميع، مع الصور والصوت والذاكرة.'},
// 33.12.0: the two new games, each player on the same rounds
 {id:'ten',name:'عشر ثواني',kind:'reaction',maxPlayers:8,real:true,linkOnly:true,image:'assets/brand/home-v34/ten.webp',hint:'وقّف على عشر ثواني بالضبط بدون عدّاد؛ الأبعد يطلع كل جولة.'},
 {id:'logic',name:'المنطق',kind:'quiz',real:true,image:'assets/brand/home-v34/logic.webp',hint:'أنماط وحساب واستنتاج، بنفس الأسئلة والوقت للجميع.'},
 {id:'wordbomb',name:'صيد الكلمات',kind:'reaction',real:true,image:'assets/brand/home-v34/wordbomb.webp',hint:'شبكة حروف وكلمات مخفية؛ أول من يلقى الكلمة ياخذ نقاطها، حتى 20 لاعبًا.'},
 {id:'focus',name:'مواجهة التركيز',kind:'reaction',real:true,image:'assets/brand/home-v34/reaction.webp',hint:'20 لاعبًا و14 تحدي تركيز متبدّل.'},
 {id:'cipher',name:'ساحة الشفرات',kind:'puzzle',real:true,image:'assets/brand/home-v34/cipher.webp',hint:'اختر أي خصم واكشف شفرته لإقصائه؛ الفوز لآخر لاعب.'},
 {id:'ludo',name:'لودو',kind:'board',maxPlayers:6,real:true,linkOnly:true,image:'assets/brand/home-v34/ludo.webp',hint:'نفس قواعد لودو؛ اختر أربعة أو ستة لاعبين، ولكل لاعب لونه وبيته.'},
 {id:'jackaroo',name:'جاكارو',kind:'board',maxPlayers:6,real:true,image:'assets/brand/home-v34/jackaroo.webp',hint:'فريقان على الطاولة نفسها لأربعة أو ستة، وتكتمل المقاعد تلقائيًا.'},
 {id:'chaos',name:'أونو',kind:'board',maxPlayers:8,real:true,image:'assets/brand/home-v34/uno.webp',hint:'طابق اللون والرقم، اعكس الدور، ونادِ أونو. طاولات حتى 8 لاعبين.'},
 {id:'snakes',name:'الثعابين والسلالم',kind:'board',maxPlayers:10,real:true,image:'assets/brand/home-v34/snakes.webp',hint:'اللوحة الكبيرة نفسها بثعابينها وسلالمها، عشرة في كل طاولة.'},
 {id:'dice',name:'تحدي النرد',kind:'board',real:true,maxPlayers:10,image:'assets/brand/home-v34/dice.webp',hint:'ارمِ أو ثبّت رصيدك؛ الحظ والخطة يصنعان الفارق.'},
 {id:'pegs',name:'سر الألوان',kind:'board',maxPlayers:6,real:true,linkOnly:true,image:'assets/brand/home-v34/pegs.webp',hint:'احفظ الألوان واقلب القطعة الصح، حتى ستة في كل طاولة.'},
 {id:'billiards',name:'بلياردو',kind:'board',maxPlayers:2,real:true,linkOnly:true,image:'assets/brand/home-v34/billiards.webp',hint:'كرات 8 بين اثنين؛ الغرفة تنقسم طاولات، اثنين في كل طاولة.'},
 {id:'carrom',name:'كيرم',kind:'board',maxPlayers:2,real:true,linkOnly:true,image:'assets/brand/home-v34/carrom.webp',hint:'دخّل أقراصك والملكة قبل خصمك، اثنين في كل طاولة.'},
 {id:'hockey',name:'هوكي الهواء',kind:'arena',maxPlayers:2,real:true,linkOnly:true,image:'assets/brand/home-v34/hockey.webp',hint:'مواجهة اثنين على طاولة الهوكي، أول من يسجل 5 أهداف يفوز.'},
 {id:'tanks',name:'معركة الدبابات',kind:'arena',maxPlayers:4,real:true,linkOnly:true,image:'assets/brand/home-v34/tanks.webp',hint:'آخر دبابة في الساحة تفوز، أربعة في كل ساحة، والمقاعد الفاضية تكملها دبابات منافسة.'},
 {id:'tower',name:'برج التحديات',kind:'arena',maxPlayers:8,real:true,linkOnly:true,image:'assets/brand/home-v34/tower.webp',hint:'سباق عقبات ثلاثي الأبعاد: أول واحد يوصل القمة يفوز، وتقدرون تتدافعون في الطريق.'},
 {id:'serpent',name:'حلبة الثعابين',kind:'arena',real:true,image:'assets/brand/home-v34/serpent.webp',hint:'الجميع في الحلبة نفسها، بقواعد الرأس والذيل والقدرات.'},
 {id:'jewels',name:'ماستر الجواهر',kind:'puzzle',maxPlayers:2,real:true,linkOnly:true,image:'assets/brand/home-v34/jewels.webp',hint:'بدّل الجواهر واصنع السلاسل؛ يتساوى الجميع في البداية والحركات.'},
 {id:'sudoku',name:'سودوكو',kind:'puzzle',real:true,image:'assets/brand/home-v34/sudoku.webp',hint:'نفس اللوحة للجميع، وخمس محاولات خطأ لكل لاعب.'},
 {id:'memory',name:'الذاكرة',kind:'puzzle',real:true,image:'assets/brand/home-v34/memory.webp',hint:'نفس الأزواج للجميع، ولا تُكشف إلا البطاقات التي تقلبها.'},
 {id:'picture',name:'سباق الصور',kind:'puzzle',real:true,image:'assets/brand/home-v34/picture.webp',hint:'ركّب الصورة قطعة قطعة قبل أصحابك.'},
 {id:'paths-online',name:'توصيل الأرقام',kind:'puzzle',real:true,image:'assets/brand/home-v34/paths-online.webp',hint:'صِل الأرقام المتطابقة على نفس اللوحة قبل أصحابك.'},
 {id:'puzzle',name:'ترتيب الأرقام',kind:'puzzle',real:true,image:'assets/brand/home-v34/puzzle.webp',hint:'حرّك الأرقام إلى الفراغ حتى تكتمل اللوحة.'},
]);
// 33.10.6: الزهرة made way for لودو; an old list that still names it plays لودو
const ALIAS={paths:'paths-online',reaction:'focus',zahra:'ludo'};
export const partyGame=id=>PARTY_GAMES.find(game=>game.id===(ALIAS[id]||id))||null;
// 32.1.0: every game has its own seat limit; turn games stay small enough to play.
// 33.0.0: every game takes the whole room (20). A table game seats `maxPlayers` per
// table, so a bigger room plays it on several tables at once.
export const tableSize=id=>partyGame(id)?.maxPlayers||PARTY_CAPACITY;
export const gameCapacity=()=>PARTY_CAPACITY;
/** How many tables (and how many on each) a game needs for this many players. */
export function tablesFor(id,players){const size=tableSize(id),count=Math.max(1,Math.ceil(Math.max(1,players)/size));return Array.from({length:count},(_,i)=>Math.floor(players/count)+(i<players%count?1:0));}
export function playersLabel(n){n=Number(n)||0;return n===1?'لاعب واحد':n===2?'لاعبان':n<=10?n+' لاعبين':n+' لاعبًا';}
export function limitingGame(){return null;}
export function capacityMessage(rows){const id=limitingGame(rows);return id?`«${partyGame(id).name}» حدها ${playersLabel(gameCapacity(id))}؛ عدد الغرفة الحالي أكبر`:'الغرفة ممتلئة';}
export function normalizePlaylist(value){
 if(!Array.isArray(value)||value.length<1||value.length>PLAYLIST_MAX)throw Error('اختر من لعبة إلى '+PLAYLIST_MAX+' لعبة في القائمة');
 return value.map(row=>{const requested=typeof row==='string'?row:row?.game,game=ALIAS[requested]||requested;if(!partyGame(game))throw Error('لعبة غير معروفة');const difficulty=row?.difficulty??2,duration=row?.duration??180;if(!Number.isInteger(difficulty)||difficulty<1||difficulty>5||!Number.isInteger(duration)||duration<60||duration>900)throw Error('اختر صعوبة من 1 إلى 5 ومدة من دقيقة إلى 15 دقيقة');const worldId=row?.worldId??'classic';if(!['classic','neon','forest','crystals','volcano','ruins','storm'].includes(worldId))throw Error('خريطة غير معروفة');const extra={};if(row?.seats!==undefined){const options=quickRoomSeats(game,partyMode(game,row),partyGame(game).maxPlayers||20);if(!Number.isInteger(row.seats)||!options.includes(row.seats))throw Error('عدد اللاعبين غير متاح لهذا الطور');extra.seats=row.seats;}if(row?.mode!==undefined){extra.mode=partyMode(game,requested==='zahra'?{...row,mode:row.mode==='quick'?'ludo-quick':row.mode==='classic'?'ludo':row.mode}:row);if(game==='memory')extra.memoryMode=extra.mode;}if(game==='quiz'&&row?.quizStyle!==undefined){if(!['board','auto'].includes(row.quizStyle))throw Error('طريقة الأسئلة غير معروفة');extra.quizStyle=row.quizStyle;}if(game==='quiz'&&row?.categories!==undefined){const ids=row.categories;if(!Array.isArray(ids)||ids.length>40||ids.some(id=>typeof id!=='string'||!/^[A-Za-z][A-Za-z0-9_-]{1,31}$/.test(id)))throw Error('أقسام الأسئلة غير صحيحة');const unique=[...new Set(ids)];if(unique.length)extra.categories=unique;}if(game==='memory'){if(row.memoryTheme!==undefined){if(!['classic','wildlife','space','vehicles','ocean','heritage'].includes(row.memoryTheme))throw Error('مجموعة صور غير معروفة');extra.memoryTheme=row.memoryTheme;}if(row.memoryMode!==undefined){if(!['pairs','sequence'].includes(row.memoryMode))throw Error('نمط ذاكرة غير معروف');extra.memoryMode=extra.mode??row.memoryMode;}}return{game,difficulty,duration,worldId,...extra};});
}

export const playlistCapacity=()=>PARTY_CAPACITY;
