/* لعبة العباقرة 33.12.0 / 33.13.0 — a game opens straight into play, after one quick choice.
   A plain visit (nothing in the address) shows a small sheet with the game's own modes (the
   opponent, the level, the number of players…), the last choice already picked, and one big
   «العب». It presses the page's own controls for you, so every rule and every room stays the
   page's. Games with nothing to choose start at once. Playing with friends happens outside the
   game, in «الغرف» (/party?game=…). Old menu links return to the shared lobby.
   Direct room links are kept behind the connection card until a real room is visible.
   Loaded in <head>: the menu stays hidden while the sheet is up. */
(function (root) {
  'use strict';
  if (root.BS_INSTANT) return;
  const doc = root.document, loc = root.location;
  const page = (loc.pathname.replace(/\.html$/, '').replace(/\/+$/, '') || '/').slice(1);
  // a choice: [label, control, extra]. control: a selector to press, or '=#select=value'.
  // extra.text: the pressed control must also say this (several share one data-v); extra.start:
  // the button that starts the game for this choice.
  const OPPONENT = (ai, two, start) => ['الخصم', [['ضد منافس', ai, { start: start[0] }], ['مع خويّك على جوال واحد', two, { start: start[1] }]]];
  const LEVEL = (sel, names = ['سهل', 'متوسط', 'صعب'], values = ['easy', 'medium', 'hard']) => ['المستوى', values.map((v, i) => [names[i], `${sel}[data-v="${v}"]`])];
  const GAMES = Object.freeze({
    // 33.43.0: احتكار opens in the shared lobby too; its rooms (?play=room) stay its own
    monopoly: { own: true, online: true, groups: [['الخصم', [['ضد منافسين', '[data-mp-opp="ai"]'], ['على جوال واحد', '[data-mp-opp="pass"]']]], ['اللاعبين', [['2', '[data-mp-count="2"]'], ['3', '[data-mp-count="3"]'], ['4', '[data-mp-count="4"]']]], ['الطور', [['سريعة ⚡', '[data-mp-length="20"]'], ['كلاسيك', '[data-mp-length="0"]']]]], start: '#mpPlay', running: 'body.mp-playing' },
    // pages with their own practice table
    hockey: { groups: [OPPONENT('[data-v="ai"]', '[data-v="two"]', ['#startBtn', '#startBtn']), LEVEL('', ['سهل', 'متوسط', 'صعب'], ['easy', 'mid', 'hard']), ['الأهداف', [['3', '[data-v="3"]'], ['5', '[data-v="5"]'], ['7', '[data-v="7"]']]]], running: 'body.hockey-running' },
    billiards: { groups: [OPPONENT('[data-mode="ai"]', '[data-mode="two"]', ['#biStartAi', '#biStartTwo']), LEVEL('', ['سهل', 'متوسط', 'محترف']), ['لون الطاولة', [['أخضر ملكي', '#biCloth [data-v="green"]', { live: true }], ['أحمر فاخر', '#biCloth [data-v="red"]', { live: true }]]]], running: 'body.bi-playing' }, // 33.36.0: the table colour
    carrom: { groups: [OPPONENT('[data-mode="ai"]', '[data-mode="hotseat"]', ['[data-start="ai"]', '[data-start="hotseat"]']), LEVEL('', ['سهل', 'متوسط', 'محترف'], ['easy', 'normal', 'expert'])], running: 'body.carrom-running' },
    race: { alias: 'carrom' },
    pegs: { prep: ['?#pegsTourSkip'], groups: [OPPONENT('[data-mode="ai"]', '[data-mode="hotseat"]', ['[data-start="ai"]', '[data-start="hotseat"]']),
      ['الطور', [['الكلاسيكي', '=#pegsFormat=classic'], ['الطاولة الكبيرة', '=#pegsFormat=large'], ['الفرق', '=#pegsFormat=teams'], ['سباق الذاكرة', '=#pegsFormat=race'], ['السباق الكبير', '=#pegsFormat=race-large']]],
      LEVEL('#pegsLevel '), ['وقت الحفظ', [['4 ث', '[data-v="4"]', { text: 'ث' }], ['7 ث', '[data-v="7"]', { text: 'ث' }], ['12 ث', '[data-v="12"]', { text: 'ث' }]]]], running: 'body.pegs-running' },
    tanks: { prep: ['#tkPracticeTab'], groups: [['الطور', [['كل دبابة لنفسها', '=#tkPracticeMode=ffa'], ['فريقان', '=#tkPracticeMode=teams']]], ['الدبابات', [['2', '=#tkPracticeCount=2'], ['4', '=#tkPracticeCount=4']]], ['المستوى', [['سهل', '=#tkPracticeLevel=0'], ['متوسط', '=#tkPracticeLevel=1'], ['صعب', '=#tkPracticeLevel=2']]]], start: '#tkPractice', stages: '?mode=campaign', running: 'body.game-running' },
    jewels: { groups: [OPPONENT('[data-mode="ai"]', '[data-mode="two"]', ['#jwStartAi', '#jwStartTwo']), LEVEL('', ['هادئ', 'منافس', 'محترف'])], running: 'body.game-running' },
    'paths-online': { prep: ['#pathModeSolo'], groups: [['الصعوبة', [['سهل', '=#pathDifficulty=1'], ['متوسط', '=#pathDifficulty=2'], ['صعب', '=#pathDifficulty=3'], ['خبير', '=#pathDifficulty=4'], ['ماستر', '=#pathDifficulty=5']]]], start: '#pathSoloStart', focus: '#pathMatch' },
    ludo: { groups: [['الخصم', [['ضد منافسين', '=#practiceMode=ai'], ['مع أصحابك على جوال واحد', '=#practiceMode=pass']]], ['اللاعبين', [['2', '=#practiceCount=2'], ['3', '=#practiceCount=3'], ['4', '=#practiceCount=4'], ['6', '=#practiceCount=6']]], ['الطور', [['الكلاسيك', '=#practiceSpeed=classic'], ['سريع ⚡', '=#practiceSpeed=quick'], ['الفوضى', '=#practiceSpeed=chaos']]], ['المنافسة', [['فردي', '=#practiceTeams=solo'], ['فرق ثنائية', '=#practiceTeams=teams']]]], start: '#practiceStart', running: 'body.game-running', online: true },
    picture: { groups: [['الصورة', [['9 قطع', '=#practiceSize=3'], ['16 قطعة', '=#practiceSize=4'], ['25 قطعة', '=#practiceSize=5']]]], start: '#practice', running: 'body.picture-playing' },
    memory: { groups: [['الصور', [['من ديرتنا', '=#memoryTheme=heritage'], ['الحياة البرية', '=#memoryTheme=wildlife'], ['الفضاء', '=#memoryTheme=space'], ['المركبات', '=#memoryTheme=vehicles'], ['البحر', '=#memoryTheme=ocean'], ['المقتنيات', '=#memoryTheme=classic']]], ['الطريقة', [['سباق الأزواج', '=#memoryMode=pairs'], ['بدون مؤقت', '=#memoryMode=calm'], ['تذكّر الترتيب', '=#memoryMode=sequence']]], ['المستوى', [['مريح', '=#arcadeLevel=casual'], ['متوازن', '=#arcadeLevel=standard'], ['محترف', '=#arcadeLevel=expert']]]], start: '#start', running: 'body.memory-playing' },
    logic: { groups: [['المستوى', [['مريح', '=#arcadeLevel=casual'], ['متوازن', '=#arcadeLevel=standard'], ['محترف', '=#arcadeLevel=expert']]]], start: '#start', focus: '#arena' },
    puzzle: { groups: [['اللوحة', [['متجددة', '=#puzzleMode=random'], ['لغز اليوم', '=#puzzleMode=daily']]], ['المستوى', [['مريح', '=#arcadeLevel=casual'], ['متوازن', '=#arcadeLevel=standard'], ['محترف', '=#arcadeLevel=expert']]]], start: '#start', focus: '#arena' },
    reaction: { steps: ['#chPractice'], running: 'body.ch-in-match' },
    focus: { steps: ['#chPractice'], running: 'body.ch-in-match' },
    cipher: { steps: ['#chPractice'], running: 'body.ch-in-match' },
    wordbomb: { steps: ['#chPractice'], running: 'body.ch-in-match' },
    uno: { groups: [['الطور', [['كلاسيكي', '=#unoMode=classic'], ['سحب متراكم', '=#unoMode=stack'], ['جولة سريعة', '=#unoMode=quick']]], ['اللاعبين', [['2', '=#unoPracticePlayers=2'], ['3', '=#unoPracticePlayers=3'], ['4', '=#unoPracticePlayers=4'], ['6', '=#unoPracticePlayers=6'], ['8', '=#unoPracticePlayers=8']]]], start: '#chPractice', running: 'body.ch-in-match', online: true },
    chaos: { alias: 'uno' },
    sudoku: { steps: ['#sudokuContinue'], running: 'body.sudoku-playing' },
    // 33.46.0: «دومينو» took «جسر الألوان»'s place
    domino: { groups: [['الطور', [['سحب', '[data-dm-mode="draw"]'], ['بلوك', '[data-dm-mode="block"]']]], ['اللاعبين', [['2', '[data-dm-players="2"]'], ['3', '[data-dm-players="3"]'], ['4', '[data-dm-players="4"]']]], ['الهدف', [['51', '[data-dm-target="51"]'], ['101', '[data-dm-target="101"]']]], ['المستوى', [['سهل', '[data-dm-level="easy"]'], ['متوسط', '[data-dm-level="mid"]'], ['صعب', '[data-dm-level="hard"]']]]], start: '#dmPlay', running: 'body.dm-running', own: true, online: true },
    blocks: { groups: [['الطور', [['كلاسيك', '[data-bk-mode="classic"]'], ['دقيقتين ⏱', '[data-bk-mode="timed"]']]], ['المستوى', [['سهل', '[data-bk-level="casual"]'], ['متوسط', '[data-bk-level="standard"]'], ['صعب', '[data-bk-level="expert"]']]]], start: '#bkPlay', running: 'body.bk-running' },
    ten: { groups: [['المنافسين', [['سهل', '[data-ts-level="casual"]'], ['متوسط', '[data-ts-level="standard"]'], ['صعب', '[data-ts-level="expert"]']]]], start: '#tsPlay', running: 'body.ts-running', online: true },
    // «زحمة الجيلي»: the level map or a duel with the computer; friends play in its own live room
    jelly: { groups: [['الطور', [['المراحل', '=#jlMode=map'], ['ضد منافس', '=#jlMode=bot']]], ['المستوى', [['سهل', '=#jlLevel=0'], ['متوسط', '=#jlLevel=1'], ['صعب', '=#jlLevel=2']]]], start: '#jlPlay', running: 'body.jelly-running, body.jelly-map' },
    // games that are played online only: the quick table, completed by the computer
    snakes: { quick: true, groups: [['الطور', [['عادي', '.gm33-mode[data-mode="classic"]'], ['الصدام', '.gm33-mode[data-mode="clash"]'], ['الكنوز', '.gm33-mode[data-mode="adventure"]']]], ['اللاعبين', [['2', '.gm33-seat[data-seats="2"]'], ['3', '.gm33-seat[data-seats="3"]'], ['4', '.gm33-seat[data-seats="4"]']]]] },
    jackaroo: { quick: true, groups: [['الطور', [['الكلاسيك', '.gm33-mode[data-mode="classic"]'], ['سريع ⚡', '.gm33-mode[data-mode="quick"]']]], ['اللاعبين', [['4', '.gm33-seat[data-seats="4"]'], ['6', '.gm33-seat[data-seats="6"]']]]] },
    baloot: { quick: true, running: 'body.bl-playing', groups: [['القانون', [['مفتوح', '.gm33-mode[data-mode="open"]'], ['مقيّد', '.gm33-mode[data-mode="strict"]']]]] },
    dice: { quick: true, groups: [['المنافسين', [['طاولة سريعة', '=.gm33-match-choice select=mixed'], ['لاعبون حقيقيون', '=.gm33-match-choice select=human']]]] }, serpent: { quick: true }, online: { quick: true },
    // the questions: the quick online round is the game itself; the group lineup lives in ?play=menu
    quiz: { go: '/online' },
  });
  // the name and picture each game's sheet shows
  const EMBLEMS = ['monopoly', 'ludo', 'baloot', 'jackaroo', 'pegs', 'uno', 'carrom', 'billiards', 'snakes', 'dice', 'tanks', 'ten', 'hockey', 'memory', 'logic', 'puzzle', 'paths-online', 'picture', 'jewels', 'cipher', 'wordbomb', 'reaction', 'sudoku', 'quiz', 'tower', 'serpent', 'party'];
  const EMBLEM_OF = { chaos: 'uno', race: 'carrom', focus: 'reaction', online: 'quiz' };
  // Approved 33.44.0 mobile lobby: reuse the original, already titled 588×240 home art.
  const WIDE_COVERS = Object.freeze(['jelly','domino','monopoly','ludo','baloot','jackaroo','pegs','uno','carrom','billiards','snakes','dice','tanks','ten','hockey','memory','logic','puzzle','paths-online','picture','jewels','cipher','wordbomb','reaction','sudoku','quiz','tower','serpent','party']);
  const WIDE_TITLES = Object.freeze({online:'تحدي الأسئلة',reaction:'مواجهة التركيز',focus:'مواجهة التركيز',dice:'تحدي النرد',cipher:'ساحة الشفرات',wordbomb:'صيد الكلمات',sudoku:'سودوكو',serpent:'حلبة الثعابين'});
  const ART = Object.freeze({ jelly: ['زحمة الجيلي', 'brand/home-v34/jelly.webp'], ludo: ['لودو', 'brand/home-v34/ludo.webp'], monopoly: ['احتكار', 'brand/home-v34/monopoly.webp'], domino: ['دومينو', 'brand/home-v34/domino.webp'], ten: ['عشر ثواني', 'brand/home-v34/ten.webp'], jackaroo: ['جاكارو', 'brand/home-v34/jackaroo.webp'], baloot: ['بلوت', 'brand/home-v34/baloot.webp'], uno: ['أونو', 'brand/home-v34/uno.webp'], pegs: ['سر الألوان', 'brand/home-v34/pegs.webp'], snakes: ['الثعابين والسلالم', 'brand/home-v34/snakes.webp'], billiards: ['بلياردو', 'brand/home-v34/billiards.webp'], carrom: ['كيرم', 'brand/home-v34/carrom.webp'], hockey: ['هوكي الهواء', 'brand/home-v34/hockey.webp'], memory: ['الذاكرة', 'brand/home-v34/memory.webp'], logic: ['المنطق', 'brand/home-v34/logic.webp'], puzzle: ['ترتيب الأرقام', 'brand/home-v34/puzzle.webp'], 'paths-online': ['توصيل الأرقام', 'brand/home-v34/paths-online.webp'], picture: ['سباق الصور', 'brand/home-v34/picture.webp'], jewels: ['ماستر الجواهر', 'brand/home-v34/jewels.webp'], tanks: ['معركة الدبابات', 'brand/home-v34/tanks.webp'] });
  // one line under each game's name, saying what it is
  const ABOUT = Object.freeze({
    ludo: 'لوحة ملكية من لاعبين لين ستة: ارمِ النرد ووصّل أحجارك الأربعة للوسط.',
    baloot: 'صن وحكم ومشاريع، مع منافسين على نفس مستواك.',
    billiards: 'بلياردو 8 كور: خطّط ضربتك ودخّل كورك قبل خصمك.',
    carrom: 'طاولة كيرم خشب: صوّب المضرب ودخّل حباتك في الجيوب.',
    snakes: 'سابقهم إلى 100 أو جرّب جزر الكنوز.',
    jackaroo: 'حرّك أحجارك بالأوراق ووصّلها البيت قبل الكل.',
    pegs: 'احفظ ألوان القطع، ارمِ النرد واقلب اللون الصح قبل خصمك.',
    uno: 'نزّل ورقة بنفس اللون أو الرقم، وخلّص أوراقك أول واحد.',
    blocks: 'حط القطع على اللوحة، كمّل الصفوف وكسّرها، واجمع أكبر كومبو.',
    tanks: 'باتل رويال · آخر دبابة تصمد تفوز.',
    jelly: 'طلّع كل جيلي من بابه، وعطّل خصمك بالثلج والضباب.',
    hockey: 'سدّد على مرمى خصمك ودافع عن مرماك.',
    memory: 'طابق كل صورتين أو احفظ تسلسل الإضاءة.',
    logic: 'ألغاز منطق تتصعّب شوي شوي.',
    puzzle: 'حرّك القطع من ١ إلى ٨ واترك الفراغ أسفل اليمين.',
    'paths-online': 'وصّل الأرقام بالترتيب وعبّي كل المربعات.',
    jewels: 'بدّل الجواهر وكوّن صفوف قبل ما يخلص الوقت.',
    ten: 'وقّف العداد على 10 بالضبط، والصوت معك أول 3 ثواني بس.',
  });
  // 33.42.0: «شرح اللعبة» — a few lines on how to play, shown in a pop-up from the first screen
  const HOW = Object.freeze({
    jelly: ['اسحب الجيلي لين يطلع من الباب اللي بلونه.', 'في المواجهة: كل جيلي يطلع يعطيك طاقة. ❄️ تجمّد خصمك، 🌫️ تخفي عنه الألوان، 🔨 تكسر قطعة عندك.', 'إذا وصلك هجوم، طلّع جيلي بسرعة عشان تصدّه.', 'اللعب مع صديقك: «ادعُ صديق» أو «غرفة مع أصحابك» من «الأوضاع والأونلاين».'],
    monopoly: ['ارمِ النردين وامشِ. توقف على مدينة ما لها مالك؟ اشترها أو تدخل المزاد.', 'كمّل مدن اللون كلها: إيجارها يتضاعف وتقدر تبني بيوت ثم فندق.', 'كروت «حظ» و«صندوق الخير»، المطارات والشركات، السجن، والرهن وقت الضيق.', 'اللي يفلس يطلع. يفوز آخر واحد يبقى، أو الأغنى إذا خلصت الجولات.'],
    ludo: ['ارمِ النرد وحرّك أحجارك على المسار.', 'الستة تطلّع الحجر من البيت وتعطيك رمية زيادة.', 'إذا وقفت على مربع خصمك تاكل حجره وترجّعه لبيته، والمربعات بالنجمة ومربعات البداية آمنة.', 'الكلاسيك: دخّل أحجارك الأربعة للوسط. السريع: أول حجر يوصل بعد أكل خصم.','الفوضى: كل دورتين تتغير الفعالية: حماية من الأكل، خطوة إضافية على المسار، أو خروج بالخمسة والستة.','الفرق: 4 لاعبين = فريقان، 6 لاعبين = ثلاثة فرق من شريكين متقابلين. لا أكل بين الشركاء، ويفوز الفريق بإكمال الشريكين هدف الطور.'],
    baloot: ['أربعة لاعبين فريقين، وكل لاعب تجيه خمس أوراق وفيه ورقة مكشوفة للشراء.', 'الشراء «حكم» على شكل الورقة المكشوفة، أو «صن» بلا حكم، والصن يغلب الحكم.', 'التزم بالشكل اللي نزل، وأعلى ورقة تاخذ الأكلة.', 'اجمع النقاط والمشاريع مع شريكك، والفريق الأعلى يفوز.'],
    jackaroo: ['كل لاعب عنده أربعة أحجار، والهدف توصّلها كلها لخانات الأمان.', 'اختر ورقة واضغط حجرك يتحرك بقيمتها؛ الإكة 1 أو 11، والسبعة تتقسم على حجرين.', 'الحجر الواقف في بيته يقفل الطريق: ما أحد يمر عليه ولا يوقف مكانه.', 'ما تحرق ورقة إذا عندك ورقة تنلعب.'],
    pegs: ['أول الجولة القطع تنقلب وتوريك ألوانها ثواني.. احفظها.', 'ارمِ النرد يحدد لك اللون اللي تدوّر عليه، واختر قطعة.', 'صح؟ تاخذها وتكمل. غلط؟ القطعة ترجع مكانها والدور يروح.', 'اللي يجمع قطع أكثر يفوز.'],
    uno: ['طابق الورقة اللي فوق باللون أو الرقم أو الرمز.', 'أوراق الحركة: تخطي، عكس، +2، وتغيير اللون.', 'ما عندك ورقة تنلعب؟ اسحب من الكومة.', 'لما تبقى معك ورقة وحدة نادِ «أونو»، وأول واحد يخلّص أوراقه يفوز.'],
    billiards: ['واحد يلعب بالكور السادة والثاني بالمخططة.', 'صوّب بإصبعك على الطاولة، واسحب شريط القوة وأفلته تضرب.', 'دخّل كورك كلها وبعدها الكرة 8 وتفوز.', 'إذا دخلت البيضاء أو ضربت كرة غير كورك أول، الكرة البيضاء تروح لخصمك.'],
    carrom: ['حرّك الدافع على خطه من الشريط اللي تحت اللوحة.', 'حط إصبعك على اللوحة تصوّب، والخط يوريك أول حجر بيضربه.', 'اسحب شريط القوة لورا وأفلته تضرب.', 'دخّل حباتك في الجيوب قبل خصمك.'],
    snakes: ['في العادي تحتاج 6 للدخول. في الصدام والكنوز تبدأ فورًا.', 'السلم يرفعك والثعبان ينزلك. لازم توصل 100 بالضبط.', 'في الكنوز تسابق على جزيرة من ثلاث. اجمع مفاتيح 20 و50 و80 مرة لكل محطة.', 'اختر درعًا أو نردين بمفتاح قبل الرمية. الخانات 12 و46 و82 تعطيك نرد مكافآت.'],
    tanks: ['يسار الشاشة للحركة: المس وتطلع لك عصا تحت إصبعك.', 'يمين الشاشة للتصويب: اسحب وتطلق، ولمسة سريعة تصوّب على أقرب دبابة.', 'دمّر خصومك وخلك آخر دبابة صامدة.'],
    hockey: ['حرّك مضربك بإصبعك في نصّك من الطاولة.', 'سدّد القرص في مرمى خصمك ودافع عن مرماك.', 'أول واحد يوصل عدد الأهداف اللي اخترته يفوز.'],
    jewels: ['بدّل جوهرتين جنب بعض وكوّن صف من ثلاث أو أكثر بنفس اللون.', 'الصفوف الأطول تعطيك جواهر خاصة أقوى.', 'اختر أداتين مختلفتين قبل المباراة؛ تستخدم كل وحدة مرة واحدة مجانًا.', 'اجمع أعلى نتيجة قبل ما تخلص حركاتك.'],
    memory: ['اقلب بطاقتين: إذا نفس الصورة تبقى مكشوفة.', 'احفظ أماكن الصور عشان تطابق أسرع.', 'في «تذكّر الترتيب» احفظ تسلسل الإضاءة وكرّره.', 'كل ما خلّصت أسرع وبأخطاء أقل، صارت نتيجتك أعلى.'],
    logic: ['ألغاز من عشر فئات: أنماط وأشكال واتجاهات واستنتاج.', 'اختر الإجابة الصح قبل ما يخلص الوقت.', 'بعد كل لغز يطلع لك شرح الإجابة.', 'الصعوبة تزيد شوي شوي.'],
    puzzle: ['حرّك القطع اللي جنب الفراغ.', 'رتّب الأرقام من 1 إلى 8 واترك الفراغ تحت يمين.', 'كل لغز له حل، والتلميح موجود إذا علقت.'],
    'paths-online': ['وصّل كل رقم بنظيره.', 'غطِّ كل المربعات بدون ما تتقاطع الخطوط.', 'أسرع واحد يخلّص لوحته يفوز.'],
    picture: ['الصورة متقطعة، وكل قطعة لها مكان.', 'بدّل قطعتين عشان ترجّع كل وحدة مكانها.', 'اللي يكمّل الصورة أول يفوز.'],
    ten: ['الساعة تبدأ وتسمع تكتكتها أول 3 ثواني بس، وبعدها يختفي العدّاد. كمّل العد في قلبك.', 'اضغط «وقّف!» لما تحس إن عشر ثواني تمّت.', 'الأبعد عن العشرة يطلع كل جولة، وآخر واحد صامد يفوز.'],
    sudoku: ['املأ اللوحة بالأرقام من 1 إلى 9.', 'بدون تكرار في الصف أو العمود أو المربع الصغير.', 'استخدم الملاحظات للأرقام المحتملة، وانتبه لفرصك.'],
    quiz: ['أسئلة من ست فئات، وكل واحد يجاوب من جهازه.', 'لكل لاعب ثلاث مساعدات.', 'اللي يجمع نقاط أكثر يفوز.'],
    cipher: ['كل لاعب عنده شفرة سرية من أربعة أرقام.', 'اكتب أربعة أرقام واختبرها: الأخضر رقم صح في مكانه، والذهبي رقم صح في مكان ثاني.', 'فك شفرة خصمك قبل لا يفك شفرتك.'],
    wordbomb: ['شبكة حروف فيها كلمات مخفية، والكل يدوّر بنفس الوقت.', 'اسحب على الحروف تحدد الكلمة، وأول واحد يلقاها ياخذ نقاطها.', 'ثلاث جولات، والأعلى نقاط يفوز.'],
    reaction: ['تحديات انتباه سريعة بترتيب جديد كل مباراة.', 'اقرأ المطلوب واضغط الإجابة بسرعة وبثقة.', 'الإجابات الصح ورا بعض ترفع مكافأتك.'],
    domino: ['كل لاعب 7 قطع. ركّب قطعة رقمها يطابق أحد طرفين الطاولة.', 'في «سحب» إذا ما عندك قطعة تركب تسحب من الكوم، وفي «بلوك» تمرّر.', 'اللي يخلّص قطعه ياخذ نقاط قطع الباقين، وإذا تسكّرت يفوز صاحب أقل مجموع.', 'أول واحد يوصل الهدف (51 أو 101) يفوز بالمباراة.'],
    race: null,
    chaos: null,
    focus: null,
  });
  const key = GAMES[page]?.alias || page, game = GAMES[key];
  if (!game) return;
  const params = new URLSearchParams(loc.search), play = params.get('play') || '';
  // Only a game-specific action can bypass the lobby. Tracking and stale version
  // parameters sometimes survive a share or a bookmark.
  const embedded = Boolean(root.BS_PARTY_LINK || root.top !== root.self || params.has('party') || params.get('embedded') === '1');
  const direct = params.has('room');
  // Matchmaking has already handed this player a quiz seat. Do not open the
  // shared lobby over the authoritative game or restart a second quick search.
  const quizMatch = key === 'online' && Boolean(params.get('quickMatch') || params.get('match'));
  // A shop skin trial is local and must not sit behind the online quick-start sheet.
  const serpentPreview = key === 'serpent' && !direct && !play && /^snake-[a-z0-9-]+$/i.test(params.get('preview') || '');
  const own = embedded || direct || quizMatch || serpentPreview || params.has('daily') || params.has('level') ||
    ['stage','round','resume','journey','challenge'].some(name=>params.has(name)) ||
    (key === 'paths-online' && params.get('mode') === 'friends');
  const instant = Boolean(game) && !own && !['menu', 'online', 'room'].includes(play) && !root.BS_PARTY_LINK && root.top === root.self;
  const party = { carrom: 'carrom', uno: 'chaos', online: 'quiz', 'paths-online': 'paths-online' }[key] || key;
  // بلوت has no seat in the group room: its friends play in its own room
  // 33.21.0: «عشر ثواني» has its own live rooms now: its friends room opens on its own page
  const partyUrl = key === 'baloot' || key === 'ten' ? loc.pathname + '?play=room' : '/party?game=' + encodeURIComponent(party);
  // A private room can exist without a public matchmaking queue.
  const roomSetup = {
    'paths-online': ['#pathModeFriends', '#pathCreate'],
    sudoku: ['#sudokuOnlineLaunch', '#soCreate'],
    picture: [null, '#create'],
    jelly: [null, '#create'],
    cipher: [null, '#chCreate'], wordbomb: [null, '#chCreate'], focus: [null, '#chCreate'], reaction: [null, '#chCreate'],
  }[key];
  const hasOnline = Boolean(game.quick || game.online || game.groups?.some(([, list]) => list.some(([, sel]) => /online/.test(sel))) || ['hockey', 'billiards', 'carrom', 'pegs', 'jewels', 'tanks', 'cipher', 'wordbomb', 'focus', 'reaction'].includes(key));
  root.BS_INSTANT = Object.freeze({ page: key, instant, play, partyUrl, menuUrl: loc.pathname + '?play=menu', onlineUrl: loc.pathname + '?play=online' });
  const html = doc.documentElement;
  html.classList.add(instant ? 'ip-instant' : 'ip-menu');
  // Deferred game modules have bound their controls by DOMContentLoaded. A slow image,
  // video or font must not keep the Play button or the invitation dialog waiting.
  function ready(fn) {
    if (doc.readyState === 'complete') setTimeout(fn, 60);
    else domReady(() => setTimeout(fn, 60));
  }
  function domReady(fn) { if (doc.readyState !== 'loading') setTimeout(fn, 0); else doc.addEventListener('DOMContentLoaded', () => setTimeout(fn, 0), { once: true }); }
  const loaded = new Promise((resolve) => ready(resolve));
  // Native/advanced menus, live room gathering and returning from a match share the same art.
  // Never change a room URL, reparent its controls or touch the running game.
  const nativeArt = {race:'carrom',chaos:'uno',focus:'reaction',online:'quiz'}[key] || key;
  const nativeCovers = ['domino','monopoly','ludo','baloot','jackaroo','pegs','uno','carrom','billiards','dice','snakes','ten','quiz','hockey','cipher','wordbomb','memory','reaction','sudoku','logic','paths-online','puzzle','jewels','picture','tanks','serpent'];
  const nativeHosts = {domino:'#dmIntro',monopoly:'#mpIntro',ludo:'#setup',baloot:'#setup',jackaroo:'#setup',pegs:'#pegsMenu',uno:'#chSetup',carrom:'#carromMenu',billiards:'#menu',dice:'#setup',snakes:'#setup',ten:'#tsIntro',quiz:'.quiz-hub-hero',online:'.quizOnlineHero',hockey:'#menu',cipher:'#chSetup',wordbomb:'#chSetup',reaction:'#chSetup',focus:'#chSetup',sudoku:'#sudokuHub',tanks:'#menu',serpent:'#arenaMenu',picture:'.picture-intro','paths-online':'.paths-hero',jewels:'#menu'};
  function decorateNativeLobby() {
    if (instant || embedded) return;
    if (key === 'dice' || !nativeCovers.includes(nativeArt) || root.top !== root.self) return;
    if (doc.querySelector('[data-v34-cover]:not(.lb-connect-art)')) return;
    const host = doc.querySelector(nativeHosts[key] || '#setup, #menu, #arcadeMenu, .arcade-intro, .arcade-hero') || doc.querySelector('#gameMenu')?.parentElement;
    if (!host || host.querySelector('.lb-native-cover')) return;
    host.classList.add('lb-native-setup');
    const wrap = doc.createElement('div'); wrap.className = 'lb-native-cover';
    const pic = doc.createElement('img'); pic.src = '/assets/brand/home-v34/' + nativeArt + '.webp'; pic.alt = ''; pic.width = 588; pic.height = 240; pic.decoding = 'async';
    pic.setAttribute('data-v34-cover','');
    pic.addEventListener('error', () => { wrap.remove(); host.classList.remove('lb-native-setup'); }, {once:true});
    wrap.append(pic);
    // 33.46.0: this page is only a room or a match now; its way out is the one lobby
    const nav = doc.createElement('nav'); nav.className = 'lb-native-tabs is-back'; nav.setAttribute('aria-label','رجوع');
    const quick = doc.createElement('a'); quick.href = loc.pathname; quick.textContent = '‹ رجوع للوبي';
    nav.append(quick); wrap.append(nav); host.prepend(wrap);
  }
  domReady(decorateNativeLobby);
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  async function find(selector, tries, text) {
    for (let i = 0; i < tries; i++) {
      const list = [...doc.querySelectorAll(selector)].filter((el) => !el.disabled && (!text || (el.textContent || '').includes(text)));
      if (list.length) return list[0];
      await wait(120);
    }
    return null;
  }
  async function press(list, tries = 25) {
    for (const selector of list) { const el = await find(selector, tries); if (el) { el.click(); return true; } }
    return false;
  }
  /* ---------------------------------------------------------------- 33.46.0: one lobby, nothing behind it */
  // The page's own menu is never shown as a lobby any more. Online and rooms open from the lobby behind a
  // short «ندخلك…» card and show only the room or the match; when a match or a room ends and the page's
  // menu comes back, the player lands in the lobby. Invites (friends, the lounge, a link) work from the
  // lobby and from every room.
  const onScreen = (node) => { if (!node) return false; const r = node.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(node).display !== 'none'; };
  const hostOf = () => doc.querySelector(nativeHosts[key] || '#setup, #menu, #arcadeMenu') || null;
  const roomView = () => onScreen(doc.querySelector('.gm33-lobby:not([hidden])')) ||
    (key === 'baloot' && onScreen(doc.querySelector('#lobby.bl-lobby:not([hidden])'))) ||
    (key === 'jelly' && onScreen(doc.querySelector('#lobby:not([hidden])'))) ||
    ['chLobby','chPlay','tsLobby','hkRoom','arenaLobby','arenaPlay','tkLobby','pathMatch','pathRoom','soRoom','quickArena','room','roomEnded'].some((id) => onScreen(doc.getElementById(id)));
  const playing = () => Boolean(game.running && doc.querySelector(game.running)) ||
    (game.quick && onScreen(doc.getElementById('game')));
  const busyNow = () => Boolean(doc.querySelector('.ip-sheet, .lb-result, .lb-connect, .ip-how, .lb-invite') || playing() || roomView());
  const menuOn = () => onScreen(hostOf()) && !busyNow();
  const toLobby = (note) => { try { if (note) sessionStorage.setItem('bs-lb-note', note); } catch { /* private mode */ } loc.replace(loc.pathname); };
  const myName = () => { try { return root.BS_SOCIAL?.profile?.()?.displayName || root.BS_STAKE?.me?.()?.name || ''; } catch { return ''; } };
  function fillNames() {
    const name = myName(); if (!name || name === 'لاعب العباقرة') return;
    for (const input of doc.querySelectorAll('input[data-account-name], #chName, input[id$="Name"]:not([type="hidden"]), input[placeholder*="اسمك"]')) {
      if (input.readOnly || input.disabled || input.value.trim()) continue;
      input.value = name.slice(0, input.maxLength > 0 ? input.maxLength : 24);
      input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }
  // Present the actual native room, not the tall legacy menu surrounding it.
  // Preserve the existing room DOM and handlers, and restore every ancestor
  // on leaving or starting. A resize observer only runs while a room is open.
  let fittedRoom=null,fitParents=[],fitObserver=null,fitFrame=0,fitMutation=null,fitStateObserver=null;
  function roomFitTarget(){
    if(playing())return null;
    const shown=node=>node&&onScreen(node)&&!node.closest('[hidden],.hidden,[inert]');
    const gm=[...doc.querySelectorAll('.gm33-lobby:not([hidden])')].find(shown);
    if(gm)return gm;
    const id={cipher:'chLobby',wordbomb:'chLobby',reaction:'chLobby',focus:'chLobby',uno:'chLobby',hockey:'hkRoom',tanks:'tkLobby',ten:'tsLobby',sudoku:'soRoom','paths-online':'pathRoom',picture:'room',online:'room'}[key];
    if(!id)return null;
    const n=doc.getElementById(id);
    if(!shown(n))return null;
    // Puzzle/quiz room wrappers persist into matches; fit only their lobby.
    if(['sudoku','paths-online','picture','online'].includes(key)){
      const inner=doc.getElementById({sudoku:'soLobby','paths-online':'pathLobby',picture:'lobby',online:'lobby'}[key]);
      if(!shown(inner))return null;
    }
    return n;
  }
  function fitRoomSize(){
    if(!fittedRoom)return;
    if(fitFrame)return;
    fitFrame=root.requestAnimationFrame(()=>{
      fitFrame=0;
      const n=fittedRoom;if(!n||!n.isConnected)return;
      const h=root.innerHeight-12,w=root.innerWidth-12;
      // Reflow first; adapt the entire visible room only for the very
      // shortest screens, never the game board or the invite dialog.
      const scale=Math.min(1,h/Math.max(n.offsetHeight,1),w/Math.max(n.offsetWidth,1));
      const val=String(Math.max(.35,Math.floor(scale*1000)/1000));
      if(n.style.getPropertyValue('--lb-room-fit-scale')!==val)n.style.setProperty('--lb-room-fit-scale',val);
    });
  }
  function syncRoomFit(){
    const next=roomFitTarget();
    if(next&&key==='pegs'){const skip=doc.getElementById('pegsTourSkip');if(onScreen(skip))skip.click();}
    if(next===fittedRoom){if(next)fitRoomSize();return}
    if(fittedRoom){fittedRoom.classList.remove('lb-room-fit-stage');fittedRoom.style.removeProperty('--lb-room-fit-scale');}
    for(const n of fitParents)n.classList.remove('lb-room-fit-parent');
    fitParents=[];fitObserver?.disconnect();fitMutation?.disconnect();fitStateObserver?.disconnect();fittedRoom=next;
    doc.body.classList.toggle('lb-room-fit-active',Boolean(next));
    if(!next)return;
    for(let n=next.parentElement;n&&n!==doc.body;n=n.parentElement){n.classList.add('lb-room-fit-parent');fitParents.push(n)}
    next.classList.add('lb-room-fit-stage');
    if(typeof ResizeObserver==='function'){fitObserver=new ResizeObserver(fitRoomSize);fitObserver.observe(next)}
    if(typeof MutationObserver==='function'){fitMutation=new MutationObserver(fitRoomSize);fitMutation.observe(next,{childList:true,subtree:true,characterData:true})}
    // Some games transition by hiding their nested waiting panel without
    // changing the body's running class. Release before the next paint.
    if(typeof MutationObserver==='function'){
      fitStateObserver=new MutationObserver(()=>{if(fittedRoom&&roomFitTarget()!==fittedRoom)syncRoomFit()});
      fitStateObserver.observe(next,{attributes:true,attributeFilter:['class','hidden']});
      const inner=doc.getElementById({sudoku:'soLobby','paths-online':'pathLobby',picture:'lobby',online:'lobby'}[key]);
      if(inner&&next.contains(inner))fitStateObserver.observe(inner,{attributes:true,attributeFilter:['class','hidden']});
    }
    root.scrollTo?.(0,0);fitRoomSize();
  }
  // A match's first paint must never retain the fixed waiting-room wrapper.
  // Watch only the body's state class (not the animated board subtree).
  ready(()=>{
    if(doc.body&&typeof MutationObserver==='function')new MutationObserver(()=>{
      if(fittedRoom&&playing())syncRoomFit();
    }).observe(doc.body,{attributes:true,attributeFilter:['class']});
  });
  root.addEventListener('resize',fitRoomSize,{passive:true});
  // Hide an obsolete setup immediately when leaving a round, including BFCache restores.
  function watchMenu() {
    if (root.top !== root.self || params.has('party') || params.get('embedded') === '1' || game.go) return;
    let away = false, since = 0, announced = false;
    const inMatch = () => playing() ||
      ((key==='logic'||key==='puzzle') && doc.body.classList.contains('studio-playing')) ||
      (key==='serpent' && doc.body.classList.contains('serpent-active')) ||
      (key==='paths-online' && onScreen(doc.getElementById('pathMatch'))) ||
      (key==='online' && ['quizBoard','question'].some(id=>onScreen(doc.getElementById(id))));
    setInterval(() => {
      syncRoomFit();
      if (!announced && !doc.hidden && !doc.querySelector('.ip-sheet,.lb-connect') && inMatch()) {
        announced=true;root.dispatchEvent(new CustomEvent('bs-game-playing'));
      }
      if (busyNow()) { if (playing() || roomView()) away = true; html.classList.remove('lb-returning'); since = 0; return; }
      if (!onScreen(hostOf())) { if (!instant || shown) away = true; html.classList.remove('lb-returning'); since = 0; return; }
      // the page's menu is up and nothing else is going on: after a match or a room, that is the lobby's job
      if(key==='tanks'&&doc.querySelector('#tkCampaignPanel:not([hidden])'))return;
      if (!away) return;
      html.classList.add('lb-returning');
      since ||= Date.now();
      if (Date.now() - since > 700) toLobby();
    }, 350);
  }
  let nativeInviteContext;
  root.BS_LB_SET_ROOM = value => { nativeInviteContext = value; root.BS_INVITES?.set(value); };
  const inviteGame = ({'paths-online':'paths',online:'quiz',uno:'chaos',race:'carrom',ludo:'zahra',reaction:'focus'})[page] || page;
  const roomCodeNow = () => {
    const board=root.BS_BOARD_ROOM?.state;if(board)return board.status==='lobby'&&/^\d{6}$/.test(board.code||'')?board.code:'';
    if (nativeInviteContext !== undefined) return nativeInviteContext?.joinable && /^\d{6}$/.test(nativeInviteContext.code) ? nativeInviteContext.code : '';
    if (!roomView() || playing()) return '';
    for (const node of doc.querySelectorAll('.gm33-code, #chRoomCode, #tsCode, #hkRoomCode, #soCode, #pathRoomCode, #tkRoomCode, #code, #roomCode, #gameRoomCode, [data-room-code]')) {
      const text = (node.dataset?.roomCode || node.textContent || '').replace(/\D/g, '');
      if (/^\d{6}$/.test(text) && onScreen(node)) return text;
    }
    return '';
  };
  const INVITE_KEY = 'bs-lb-invite';
  // Solo brain games have a real competitive room in Party; an invite must
  // create that room, not just send a link to separate local games.
  const PARTY_DIRECT_GAMES = new Set(['memory','logic','puzzle']);
  function openPartyInvite(chosen) {
    const config={game:key,at:Date.now(),seats:2,mode:'classic',difficulty:2};
    if(key==='memory'){
      config.mode=chosen[1]===2?'sequence':'pairs';
      config.memoryTheme=['heritage','wildlife','space','vehicles','ocean','classic'][chosen[0]]||'wildlife';
      config.difficulty=(chosen[2]??1)+1;
    }else config.difficulty=(chosen[key==='puzzle'?1:0]??1)+1;
    try{sessionStorage.setItem('bs-direct-party-invite',JSON.stringify(config));}
    catch{root.BS_PLATFORM?.toast?.('ما قدرنا نجهّز الدعوة تلقائيًا، افتح الغرفة وادعُ صديقك.');}
    loc.href=partyUrl;
  }
  function inviteSheet(code = roomCodeNow()) {
    doc.querySelector('.lb-invite')?.remove();
    const opener = doc.activeElement;
    const el = (tag, cls, text) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
    const title = WIDE_TITLES[key] || (ART[key] || [])[0] || (doc.title.split('—')[0] || '').trim() || 'لعبة العباقرة';
    const url = new URL(loc.pathname, loc.origin); if (code) url.searchParams.set('room', code);
    const stillHere = () => !code || roomCodeNow() === code;
    const text = code ? 'تعال العب ' + title + ' معي في لعبة العباقرة — رمز الغرفة ' + code : 'أتحداك في ' + title + ' بلعبة العباقرة';
    const shade = el('div', 'lb-invite'); shade.setAttribute('role', 'dialog'); shade.setAttribute('aria-modal', 'true'); shade.setAttribute('aria-labelledby', 'lbInviteTitle');
    const card = el('div', 'lb-invite-card');
    const h = el('h3', '', 'ادعُ أصحابك'); h.id = 'lbInviteTitle';
    card.append(h, el('p', 'lb-invite-game', title));
    if (code) { const box = el('div', 'lb-invite-code'); box.append(el('small', '', 'رمز الغرفة'), el('b', '', code)); card.append(box, el('p', 'lb-invite-note', 'اللي يفتح الرابط يدخل غرفتك على طول.')); }
    else card.append(el('p', 'lb-invite-note', 'اللي يفتح الرابط يدخل نفس اللعبة ويتحداك.'));
    const status = el('p', 'lb-invite-status'); status.setAttribute('role', 'status');
    const act = (icon, label, cls, fn) => { const b = el('button', 'lb-invite-btn ' + cls); b.type = 'button'; b.innerHTML = '<span aria-hidden="true">' + icon + '</span><b></b>'; b.querySelector('b').textContent = label; b.addEventListener('click', () => fn(b)); return b; };
    const signIn = () => { loc.href = '/social?auth=1&next=' + encodeURIComponent(url.pathname + url.search); };
    const signed = () => Boolean(root.BS_SOCIAL?.isLoggedIn?.());
    const grid = el('div', 'lb-invite-grid');
    grid.append(
      act('👥', 'من أصدقائك', 'is-friends', async () => {
        if (!stillHere()) {status.textContent='الغرفة لم تعد متاحة؛ افتح دعوة جديدة.';return;}
        if (!signed()) return signIn();
        if (typeof root.BS_SOCIAL?.openInvitePicker !== 'function') {
          status.textContent = 'تعذّر فتح الأصدقاء الآن؛ تقدر تنسخ الرابط.';
          return;
        }
        // This sheet sits over the shared picker. Remove it before handing off
        // so it cannot intercept taps, and return focus outside the old sheet.
        shut();
        try { await root.BS_SOCIAL.openInvitePicker({ game: inviteGame, roomCode: code || undefined, title, isCurrent: stillHere }); }
        catch (error) { root.BS_PLATFORM?.toast?.(error?.message || 'ما قدرنا نفتح الأصدقاء، جرّب مرة ثانية'); }
      }),
      act('🏟️', 'أرسل في الساحة', 'is-lounge', async (b) => {
        if (!stillHere()) {status.textContent='الغرفة لم تعد متاحة؛ افتح دعوة جديدة.';return;}
        if (!signed() || !root.BS_SOCIAL?.loungeInvite) return signIn();
        b.disabled = true; status.textContent = 'نرسل الدعوة…';
        try { await root.BS_SOCIAL.loungeInvite({ game: inviteGame, roomCode: code || undefined, title }); status.textContent = 'انرسلت في الساحة ✓ أي واحد يضغط «انضم» يدخل معك.'; }
        catch (error) { status.textContent = error?.message || 'ما قدرنا نرسلها، جرّب بعد شوي'; b.disabled = false; }
      }),
      act('📤', 'مشاركة الرابط', 'is-share', async () => {
        try { if (navigator.share) { await navigator.share({ title: 'لعبة العباقرة', text, url: url.href }); return; } } catch (error) { if (error?.name === 'AbortError') return; }
        try { await navigator.clipboard.writeText(text + '\n' + url.href); status.textContent = 'نسخنا الدعوة ✓ الصقها لأصحابك.'; } catch { status.textContent = url.href; }
      }),
      act('📋', 'نسخ الرابط', 'is-copy', async () => { try { await navigator.clipboard.writeText(url.href); status.textContent = 'نسخنا الرابط ✓'; } catch { status.textContent = url.href; } })
    );
    const done = el('button', 'lb-invite-done', 'تمام'); done.type = 'button';
    const shut = () => { shade.remove(); if (opener?.isConnected) opener.focus?.({ preventScroll: true }); };
    done.addEventListener('click', shut);
    shade.addEventListener('click', (e) => { if (e.target === shade) shut(); });
    shade.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); shut(); } });
    card.append(grid, status, done); shade.append(card); (doc.querySelector('dialog[open]') || doc.fullscreenElement || doc.body).append(shade);
    done.focus({ preventScroll: true });
  }
  root.BS_LB_INVITE = (code) => {const current=roomCodeNow();if(code && String(code)!==current){root.BS_PLATFORM?.toast?.('الغرفة لم تعد متاحة للدعوة');return;}return inviteSheet(code===undefined?current:String(code||''));};
  // «ادعُ صديق» from the lobby: a room game opens its room first, then the invite comes up in it
  // The ready event and the arrival check can both observe the same intent.
  // Give that intent one poller so dismissing the sheet is final.
  let invitePoll;
  function inviteWhenRoomReady() {
    let wanted = null; try { wanted = JSON.parse(sessionStorage.getItem(INVITE_KEY) || 'null'); } catch { /* private mode */ }
    if (!wanted || wanted.path?.replace(/\.html$/, '') !== loc.pathname.replace(/\.html$/, '') || Date.now() - Number(wanted.at || 0) > 90000) return;
    let tries = 0;
    clearInterval(invitePoll);
    const look = invitePoll = setInterval(() => {
      if(key==='domino'&&playing()){clearInterval(look);try{sessionStorage.removeItem(INVITE_KEY);}catch{}return;}
      const code = roomCodeNow();
      if (code && roomView() && !doc.querySelector('.lb-connect')) { clearInterval(look); try { sessionStorage.removeItem(INVITE_KEY); } catch { /* private mode */ } inviteSheet(code); }
      else if (++tries > 60) clearInterval(look);
    }, 400);
  }
  function connectCard(line) {
    const el = (tag, cls, text) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
    const box = el('div', 'lb-connect'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-live', 'polite');
    const card = el('div', 'lb-connect-card');
    const art = EMBLEM_OF[key] || key;
    if (WIDE_COVERS.includes(art)) { const pic = el('img', 'lb-connect-art'); pic.setAttribute('data-v34-cover', ''); pic.src = '/assets/brand/home-v34/' + art + '.webp'; pic.alt = ''; pic.width = 588; pic.height = 240; pic.addEventListener('error', () => pic.remove(), { once: true }); card.append(pic); }
    const spin = el('span', 'lb-connect-spin'); spin.setAttribute('aria-hidden', 'true');
    const say = el('p', 'lb-connect-line', line);
    const back = el('a', 'lb-connect-back', 'رجوع للوبي'); back.href = loc.pathname;
    const again = el('button', 'lb-connect-again', 'حاول مرة ثانية'); again.type = 'button'; again.hidden = true;
    again.addEventListener('click', () => loc.reload());
    const row = el('div', 'lb-connect-row'); row.append(again, back);
    card.append(spin, say, row); box.append(card);
    return { box, say: (text) => { say.textContent = text; }, fail: (text) => { root.BS_REPORT_HEALTH?.('entry'); box.classList.add('is-failed'); say.textContent = text; again.hidden = false; } };
  }
  // The address already contains a code on first load, even for an expired room.
  const arrivedNow = () => roomView() || playing() ||
    (!direct && !roomSetup && !game.own && !game.quick && !onScreen(hostOf()));
  async function waitArrival(card, kind) {
    let failure = '';
    for (let i = 0; i < 300; i++) {
      if (!card.box.isConnected) return false;
      if (direct && key === 'jewels') {
        // BoardRoom only starts joining after the guest confirms their tools.
        const picker = doc.querySelector('.jw-tool-dialog[open]');
        if (picker) {
          while (picker.open && picker.isConnected && card.box.isConnected) await wait(200);
          if (!card.box.isConnected) return false;
          i = 0;
        }
        // Cancelling clears the room via replaceState, so the direct-entry
        // page has no running lobby to reveal underneath the connecting card.
        if (!html.classList.contains('lb-connecting') && !new URLSearchParams(loc.search).has('room')) {
          card.box.remove();
          toLobby();
          return false;
        }
      }
      if (arrivedNow()) { await wait(250); card.box.remove(); html.classList.remove('lb-connecting'); inviteWhenRoomReady(); return true; }
      const err = i > 2 && doc.querySelector('.gm33-status.is-error, [role="alert"].is-error')?.textContent?.trim();
      if (err) { failure = err; break; }
      if (direct && i >= 45) { failure = 'ما قدرنا ندخل الغرفة. تأكد من الرمز أو اطلب دعوة جديدة.'; break; }
      if (i === 60) card.say(kind === 'online' ? 'لسّا ندوّر… أول ما يكتمل العدد ندخلك' : 'شوي بس… نجهّز الغرفة');
      if (i > 100 && doc.querySelector('.gm33') && !doc.querySelector('.gm33.is-pending')) break;
      await wait(200);
    }
    card.fail(failure || 'ما قدرنا نوصل للسيرفر. تأكد من النت وحاول مرة ثانية.');
    // a slow search that still finds a table takes the card away by itself
    const late = setInterval(() => { if (!card.box.isConnected) return clearInterval(late); if (arrivedNow()) { clearInterval(late); card.box.remove(); html.classList.remove('lb-connecting'); inviteWhenRoomReady(); } }, 500);
    setTimeout(() => clearInterval(late), 180000);
    return false;
  }
  // ?play=online / ?play=room: the page's own buttons are pressed behind the card, and the card
  // leaves when the room, the search or the match is up (never the page's menu)
  async function waitForEngine() {
    // These pages import their input handlers asynchronously after DOMContentLoaded.
    for (let n = 0; n < 120; n++) {
      const waiting = key === 'tanks' ? !root.BS_TANKS :
        key === 'hockey' && doc.getElementById('hockeyBootStatus')?.hidden === false;
      if (!waiting) return true;
      await wait(100);
    }
    return false;
  }
  async function pressFirstAvailable(selectors) {
    for (let n = 0; n < 50; n++) {
      const button = selectors.map(sel => doc.querySelector(sel)).find(b => b && !b.disabled);
      if (button) { button.click(); return true; }
      await wait(100);
    }
    return false;
  }
  function connectRun(kind) {
    html.classList.add('lb-connecting');
    let card = null;
    const cardUp = () => { if (!card) { card = connectCard(kind === 'online' ? 'ندوّر لك منافسين…' : 'نجهّز غرفتك…'); doc.body.append(card.box); } return card; };
    domReady(cardUp);
    ready(async () => {
      cardUp();
      try {
        if (!await waitForEngine()) { card.fail('تأخّر تحميل اللعبة. تحقّق من الاتصال وأعد المحاولة.'); return; }
        fillNames();
        const mode = doc.querySelector('[data-mode="online"], [data-v="online"]');
        if (mode && !mode.classList.contains('is-on') && mode.getAttribute('aria-pressed') !== 'true') { mode.click(); await wait(300); }
        if(kind==='room'&&key==='sudoku')await press(['#sudokuOnlineLaunch'],14);
        if(kind==='room'&&key==='paths-online')await press(['#pathModeFriends'],14);
        fillNames();
        const rule = params.get('rule');
        if (key === 'baloot' && ['open', 'strict'].includes(rule)) await press(['.gm33-mode[data-mode="' + rule + '"]'], 12);
        if(key==='ludo'&&rule){
          const valid=['ludo','ludo-quick','ludo-chaos','ludo-team','ludo-quick-team','ludo-chaos-team'];
          const wanted=valid.includes(rule)?rule:'ludo',count=params.get('seats');
          if(!await press(['.gm33-mode[data-mode="'+wanted+'"]'],25)){card.fail('تعذّر اختيار طور لودو. ارجع للوبي وحاول.');return;}
          if(['2','3','4','6'].includes(count)&&(!wanted.endsWith('-team')||['4','6'].includes(count)))await press(['.gm33-seat[data-seats="'+count+'"]'],12);
          if(kind==='online'&&(wanted.includes('chaos')||wanted.endsWith('-team'))){const choice=doc.querySelector('.gm33-match-choice select');if(choice){choice.value='human';choice.dispatchEvent(new Event('change',{bubbles:true}));}}
        }
        const tables = [...doc.querySelectorAll('[data-amount]')].filter((b) => !b.disabled);
        if (key!=='ludo' && kind === 'online' && tables.length) {
          let stake = 0; try { stake = Number(localStorage.getItem('bs-lb-stake')) || 0; } catch { /* private mode */ }
          const coins = Number(root.BS_STAKE?.me?.()?.coins) || 0;
          const pickTable = tables.filter((b) => Number(b.dataset.amount) <= Math.min(stake, coins)).sort((a, b) => Number(b.dataset.amount) - Number(a.dataset.amount))[0] || tables.find((b) => Number(b.dataset.amount) === 0);
          if (pickTable) { pickTable.click(); await wait(200); }
        }
        // عشر ثواني opens its own online and rooms from the address; the others are pressed here
        // Find the first applicable control on each tick. Waiting for every
        // unrelated game's missing controls used to cost up to five seconds.
        const action = kind === 'online'
          ? ['.gm33-quick', '#chQuick', '#tkQuick', '#hkQuick', '#startBtn']
          : roomSetup ? [roomSetup[1]] : ['.gm33-create', '#chCreate', '#tkCreate', '#hkCreate'];
        const pressed = key === 'ten' ? true : await pressFirstAvailable(action);
        // «?play=…» leaves the address, so a reload never opens a second room
        if (key !== 'ten') try { const u = new URL(loc.href); if (u.searchParams.get('play') === kind) { u.searchParams.delete('play'); u.searchParams.delete('rule'); if(key==='ludo'){u.searchParams.delete('seats');u.searchParams.delete('entry');}u.searchParams.delete('invite'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } } catch { /* old browsers */ }
        if (!pressed) { card.fail(kind === 'online' ? 'الأونلاين لهاللعبة مو متاح الحين.' : 'الغرف لهاللعبة مو متاحة الحين.'); return; }
        await waitArrival(card, kind);
      } catch { card.fail('صار خلل بسيط، حاول مرة ثانية.'); }
    });
  }
  // 33.48.0 — iPhone: if anything ever leaves the page or a layer scrolled sideways, it goes straight back
  root.addEventListener('scroll', () => { if (root.scrollX) root.scrollTo(0, root.scrollY); }, { passive: true });
  doc.addEventListener('scroll', (event) => { const t = event.target; if (t && t.nodeType === 1 && t.scrollLeft && t.matches?.('.ip-sheet, .lb-result, .lb-invite, .lb-connect')) t.scrollLeft = 0; }, { passive: true, capture: true });
  ready(watchMenu);
  ready(inviteWhenRoomReady);
  if (!instant) {
    if (embedded || quizMatch || serpentPreview) return;
    if (game.go) { loc.replace(game.go + loc.search); return; }
    // A legacy level link should only bypass the lobby on games that can open it.
    if (!direct && !play && own && !['paths-online','sudoku'].includes(key)) {
      toLobby();return;
    }
    // Never mount a second start screen over a link to an existing room.
    if (direct) {
      const raw = params.get('room') || '';
      const code = raw.trim().replace(/[٠-٩۰-۹]/g, c => String(c.charCodeAt(0) & 15));
      if (!/^\d{6}$/.test(code)) { toLobby('رمز الغرفة لازم يكون ٦ أرقام'); return; }
      if (raw !== code || play) {
        params.set('room', code);params.delete('play');
        loc.replace(loc.pathname + '?' + params.toString());return;
      }
    }
    if (!direct && play === 'menu' && game.own) { toLobby(); return; }
    if (!direct && (play === 'online' || play === 'room') && key === 'domino' && params.get('auto') !== '1') {
      params.set('auto','1');loc.replace(loc.pathname + '?' + params.toString());return;
    }
    if (direct || (game.own && (play === 'online' || play === 'room'))) {
      html.classList.add('lb-connecting');
      domReady(() => {
        const card = connectCard(direct ? 'نتحقق من الغرفة…' : play === 'room' ? 'نجهّز غرفتك…' : 'ندوّر لك طاولة…');
        doc.body.append(card.box);
        waitArrival(card, play);
      });
      return;
    }
    // 33.46.0: the old «كل الخيارات» page is the lobby now
    if (play === 'menu' && !game.own) { loc.replace(loc.pathname + loc.hash); return; }
    // ?play=online / ?play=room from the lobby, «الغرف» or an invite: pressed for you behind «ندخلك…»
    if ((play === 'online' || play === 'room') && !game.own) connectRun(play);
    return;
  }
  if (game.go) { loc.replace(game.go); return; }
  html.classList.add('ip-boot');
  const style = doc.createElement('style');
  style.textContent = 'html.ip-boot body{visibility:hidden}html.ip-boot .ip-sheet,html.ip-boot .lb-invite{visibility:visible}html.ip-boot{background:#160a33}html.ip-boot:not(.ip-asking)::after{content:"";position:fixed;inset:50% auto auto 50%;width:44px;height:44px;margin:-22px;border-radius:50%;border:4px solid #ffffff22;border-top-color:#ffcc3e;animation:ip-spin .8s linear infinite}@keyframes ip-spin{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){html.ip-boot::after{animation:none}}';
  (doc.head || html).appendChild(style);
  let shown = false;
  const show = () => { if (shown) return; shown = true; html.classList.remove('ip-boot', 'ip-asking', 'ip-instant'); html.classList.add('ip-menu'); };
  // Never reveal native setup when a slow resource delays DOMContentLoaded.
  let safety = setTimeout(() => {
    if (!doc.body || shown || doc.querySelector('.ip-sheet')) return;
    const card=connectCard('نجهّز اللعبة…');
    card.fail('تأخر تحميل اللعبة. تحقق من الاتصال وأعد المحاولة.');
    doc.body.append(card.box);
    html.classList.add('lb-connecting');
    domReady(()=>{card.box.remove();html.classList.remove('lb-connecting');});
  }, 12000);

  /* ---------------------------------------------------------------- the choices */
  const STORE = 'bs-ip-choice-' + key;
  const saved = () => { try { return JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch { return {}; } };
  const save = (value) => { try { localStorage.setItem(STORE, JSON.stringify(value)); } catch { /* private mode */ } };
  function isOn(control, extra = {}) {
    if (control.startsWith('=')) { const [sel, value] = control.slice(1).split('='); return doc.querySelector(sel)?.value === value; }
    const el = [...doc.querySelectorAll(control)].find((n) => !extra.text || (n.textContent || '').includes(extra.text));
    return Boolean(el && (el.classList.contains('is-on') || el.classList.contains('on') || el.classList.contains('active') || el.getAttribute('aria-pressed') === 'true' || el.getAttribute('aria-checked') === 'true' || el.getAttribute('aria-selected') === 'true'));
  }
  async function choose(control, extra = {}) {
    if (control.startsWith('=')) {
      const [sel, value] = control.slice(1).split('=');
      const el = await find(sel, 20);
      if (el && el.value !== value) { el.value = value; el.dispatchEvent(new Event('change', { bubbles: true })); el.dispatchEvent(new Event('input', { bubbles: true })); }
      return;
    }
    const el = await find(control, 20, extra.text);
    if (el) { el.click(); await wait(90); }
  }
  function picks() {
    const memory = saved();
    return (game.groups || []).map(([label, list]) => {
      const remembered = list.findIndex(([name]) => name === memory[label]);
      if (remembered >= 0) return remembered;
      const current = list.findIndex(([, control, extra]) => isOn(control, extra));
      return current >= 0 ? current : 0;
    });
  }

  /* ---------------------------------------------------------------- starting */
  async function start(chosen) {
    try {
      if (!await waitForEngine()) { toLobby('تعذّر تحميل اللعبة. حاول مرة ثانية.'); return; }
      for (const step of game.prep || []) { const optional = step.startsWith('?'), sel = optional ? step.slice(1) : step; const el = await find(sel, optional ? 4 : 30); if (el) { el.click(); await wait(160); } }
      if (game.quick) {
        for (const [i, [, list]] of (game.groups || []).entries()) { const [, control, extra] = list[chosen[i]]; await choose(control, extra); }
        const match = await find('.gm33-match-choice select', 10);
        if (match && key !== 'dice' && match.value !== 'mixed') { match.value = 'mixed'; match.dispatchEvent(new Event('change', { bubbles: true })); }
        const ok = await press(['.gm33-quick'], 40);
        await wait(ok ? 500 : 0);
        return show();
      }
      if (game.steps) {
        for (const step of game.steps) {
          const optional = step.startsWith('?'), sel = optional ? step.slice(1) : step;
          const el = await find(sel, optional ? 4 : 40);
          if (!el) { if (optional) continue; return show(); }
          el.click(); await wait(160);
        }
      } else {
        let begin = game.start;
        for (const [i, [, list]] of game.groups.entries()) { const [, control, extra = {}] = list[chosen[i]]; await choose(control, extra); if (extra.start) begin = extra.start; await wait(60); }
        const el = await find(begin, 40);
        if (!el) return show();
        el.click();
      }
      if (game.running) for (let i = 0; i < 25 && !doc.querySelector(game.running); i++) await wait(120);
      // the board itself, not the page's title, is what the player sees first
      if (game.focus) { const el = doc.querySelector(game.focus); if (el) { el.style.scrollMarginTop = '64px'; el.scrollIntoView({ block: 'start' }); } }
    } catch { /* the page's menu stays hidden even if the engine cannot start */
      if (!game.quick) { toLobby('تعذّر تشغيل اللعبة. جرّب مرة ثانية.'); return; }
    }
    show();
  }

  /* ---------------------------------------------------------------- the sheet */
  // 33.45.0: one unified lobby for every game: the home page's player bar, the game's card picture,
  // «العب» and «الأوضاع والأونلاين» as two tabs of the same page, the main choice as picture cards,
  // the match settings and the stake, and one gold button. Every choice still presses the page's own controls.
  // the games that report their result to the stake (BS_STAKE.settle) — the others play free for now
  // 33.46.0: أونو، الثعابين، جاكارو، النرد، البلوت، الأسئلة أونلاين والثعابين في الحلبة report their result too
  const STAKED = ['monopoly', 'ludo', 'billiards', 'carrom', 'race', 'hockey', 'jewels', 'pegs', 'memory', 'logic', 'puzzle', 'picture', 'cipher', 'wordbomb', 'reaction', 'focus', 'uno', 'snakes', 'jackaroo', 'dice', 'baloot', 'online', 'serpent', 'domino'];
  // the seats a quick table really has, so the prizes match the table (the lobby has no player count for them)
  const TABLE_SEATS = { snakes: 4, dice: 3, baloot: 2, serpent: 4, online: 2 };
  const ICON = {
    stars: (n, c1, c2, rim, id) => `<svg viewBox="0 0 80 80" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><ellipse cx="40" cy="70" rx="26" ry="5" fill="${rim}" opacity=".45"/><rect x="16" y="26" width="48" height="40" rx="9" fill="url(#${id})" stroke="${rim}" stroke-width="2.4"/><g stroke="#ffffff55" stroke-width="1.4"><path d="M32 26v40M48 26v40M16 39h48M16 53h48"/></g>${n === 3 ? '<path d="M24 22 27 6l7 9 6-11 6 11 7-9 3 16Z" fill="#ffd24f" stroke="#a8670b" stroke-width="1.6"/>' : [...Array(n)].map((_, i) => { const x = 40 + (i - (n - 1) / 2) * 15; return `<path d="m${x} 6 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8Z" fill="#ffd24f" stroke="#a8670b" stroke-width="1.2"/>`; }).join('')}</svg>`,
    cards: (id) => `<svg viewBox="0 0 80 80" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a873ff"/><stop offset="1" stop-color="#5a24c9"/></linearGradient></defs><ellipse cx="40" cy="72" rx="24" ry="4.5" fill="#7d4dff" opacity=".45"/><rect x="14" y="16" width="34" height="48" rx="6" transform="rotate(-12 31 40)" fill="url(#${id})" stroke="#e3ceff" stroke-width="2"/><rect x="32" y="14" width="34" height="48" rx="6" transform="rotate(10 49 38)" fill="#fff8e8" stroke="#ffd24f" stroke-width="2.2"/><path d="M50 26c-6 6-10 9-10 14a5 5 0 0 0 9 3l-2 6h6l-2-6a5 5 0 0 0 9-3c0-5-4-8-10-14Z" transform="rotate(10 49 38)" fill="#5a24c9"/></svg>`,
    bolt: (id) => `<svg viewBox="0 0 80 80" aria-hidden="true"><defs><radialGradient id="${id}" cx=".4" cy=".35"><stop offset="0" stop-color="#7fd3ff"/><stop offset="1" stop-color="#1c55d6"/></radialGradient></defs><ellipse cx="40" cy="72" rx="24" ry="4.5" fill="#3d8bff" opacity=".45"/><path d="M8 34h12M4 44h14M10 54h10" stroke="#6fc3ff" stroke-width="3" stroke-linecap="round"/><rect x="35" y="6" width="10" height="7" rx="2" fill="#cfd8ff"/><circle cx="42" cy="42" r="25" fill="url(#${id})" stroke="#d7e6ff" stroke-width="3"/><circle cx="42" cy="42" r="19" fill="#0d2a78" opacity=".55"/><path d="M45 25 32 45h9l-4 15 14-21h-9Z" fill="#ffd24f" stroke="#a8670b" stroke-width="1.4"/></svg>`,
    trophy: (id) => `<svg viewBox="0 0 80 80" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0a8"/><stop offset=".5" stop-color="#ffc93a"/><stop offset="1" stop-color="#c77b0d"/></linearGradient></defs><ellipse cx="40" cy="72" rx="24" ry="4.5" fill="#ffc93a" opacity=".4"/><path d="M24 12h32v14a16 16 0 0 1-32 0Z" fill="url(#${id})" stroke="#8a5110" stroke-width="1.6"/><path d="M24 16H13v4a11 11 0 0 0 12 11M56 16h11v4a11 11 0 0 1-12 11" fill="none" stroke="url(#${id})" stroke-width="4"/><path d="M35 41h10v10H35zM27 52h26l3 10H24z" fill="url(#${id})" stroke="#8a5110" stroke-width="1.4"/><path d="m40 16 2.5 5.2 5.7.7-4.2 3.9 1.1 5.6-5.1-2.8-5.1 2.8 1.1-5.6-4.2-3.9 5.7-.7Z" fill="#fff6d0"/></svg>`,
    robot: (id) => `<svg viewBox="0 0 80 80" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b48bff"/><stop offset="1" stop-color="#4d22b8"/></linearGradient></defs><ellipse cx="40" cy="72" rx="24" ry="4.5" fill="#7d4dff" opacity=".45"/><path d="M40 8v8" stroke="#ffd24f" stroke-width="3"/><circle cx="40" cy="7" r="4" fill="#ffd24f"/><rect x="14" y="16" width="52" height="40" rx="13" fill="url(#${id})" stroke="#e3ceff" stroke-width="2.2"/><rect x="21" y="25" width="38" height="20" rx="10" fill="#140b33"/><circle cx="31" cy="35" r="5" fill="#ffd24f"/><circle cx="49" cy="35" r="5" fill="#ffd24f"/><path d="M28 56v8h24v-8" fill="url(#${id})" stroke="#e3ceff" stroke-width="2"/></svg>`,
    people: (id) => `<svg viewBox="0 0 80 80" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0a8"/><stop offset="1" stop-color="#e39a1c"/></linearGradient></defs><ellipse cx="40" cy="72" rx="24" ry="4.5" fill="#ffc93a" opacity=".4"/><circle cx="29" cy="26" r="11" fill="url(#${id})"/><path d="M8 64c0-13 9-22 21-22s21 9 21 22Z" fill="url(#${id})"/><circle cx="54" cy="24" r="9" fill="url(#${id})" opacity=".85"/><path d="M53 38c11 0 19 8 19 20v6H52c0-10-3-18-9-23 3-2 6-3 10-3Z" fill="url(#${id})" opacity=".85"/></svg>`,
    count: (n, id) => `<svg viewBox="0 0 80 80" aria-hidden="true"><defs><radialGradient id="${id}" cx=".4" cy=".3"><stop offset="0" stop-color="#9d6bff"/><stop offset="1" stop-color="#36138f"/></radialGradient></defs><ellipse cx="40" cy="72" rx="24" ry="4.5" fill="#7d4dff" opacity=".45"/><circle cx="40" cy="38" r="27" fill="url(#${id})" stroke="#ffd24f" stroke-width="3"/><text x="40" y="49" text-anchor="middle" font-family="Tajawal,system-ui,sans-serif" font-weight="800" font-size="32" fill="#fff4c4">${n}</text></svg>`,
  };
  let iconSerial = 0;
  function iconFor(label, name, i, count) {
    const id = 'lbi' + (++iconSerial), t = String(name);
    if(key==='ludo'&&t==='الفوضى')return `<svg viewBox="0 0 80 80" aria-hidden="true"><defs><linearGradient id="${id}" x2="1" y2="1"><stop stop-color="#8cf0ee"/><stop offset=".55" stop-color="#7a85ff"/><stop offset="1" stop-color="#c38bf6"/></linearGradient></defs><ellipse cx="40" cy="70" rx="23" ry="4" fill="#8a6bff" opacity=".35"/><path d="M9 18c14-9 48-9 62 2C55 39 41 42 18 37c8 11 23 15 36 9-4 13-12 22-19 24l4-17C15 48 6 34 9 18Z" fill="url(#${id})" stroke="#d9f9ff" stroke-width="2"/><path d="M15 22c15 8 36 9 53-1M25 37c14 5 26 3 36-4M30 49c7 3 14 3 22 0" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3" stroke-linecap="round"/></svg>`;
    if (/سريع|⚡|سرعة/.test(t)) return ICON.bolt(id);
    if (/مع خوي|جوال واحد|أصحاب|فريق|الفرق|فريقان/.test(t)) return ICON.people(id);
    if (/ضد منافس|منافس/.test(t)) return ICON.robot(id);
    if (/الموسم|الكبير|بطولة|ماستر|خبير/.test(t)) return ICON.trophy(id);
    if (/^\d+$/.test(t.trim())) return ICON.count(t.trim(), id);
    if (/المستوى|الصعوبة|المنافسين/.test(label) || /سهل|متوسط|صعب|مريح|متوازن|محترف|هادي|منافس/.test(t)) {
      const tier = count <= 1 ? 1 : Math.round((i / (count - 1)) * 2);
      return [ICON.stars(1, '#3ee07a', '#0b7a3a', '#58ffa0', id), ICON.stars(2, '#4ea8ff', '#1440b8', '#7cc4ff', id), ICON.stars(3, '#ff5d73', '#9b0f2a', '#ff8fa0', id)][tier];
    }
    if (/كلاسيك|الكلاسيكي|عادي|كلاسيكي/.test(t)) return ICON.cards(id);
    return [ICON.cards(id), ICON.bolt(id), ICON.trophy(id)][i % 3];
  }
  const PLAYER_LABELS = /^(اللاعبين|الدبابات|المنافسين)$/;
  function sheet() {
    const [artTitle = (doc.title.split('—')[0] || '').trim(), image] = ART[key] || [];
    const title = WIDE_TITLES[key] || artTitle;
    const coverKey = EMBLEM_OF[key] || key;
    const wideSrc = WIDE_COVERS.includes(coverKey) ? '/assets/brand/home-v34/' + coverKey + '.webp' : '';
    const meta = ((doc.querySelector('meta[name="description"]')?.content || '').split(/[.؟!]/)[0] || '').replace(/^[^:]{1,24}:\s*/, '').trim();
    const about = ABOUT[key] || (meta.length > 24 && !/لعبة العباقرة|تحدي العباقرة/.test(meta) ? meta.slice(0, 140) : '');
    const chosen = picks();
    const groups = game.groups || [];
    const el = (tag, cls, text) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
    const box = el('div', 'ip-sheet lb-v34');
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'ipSheetTitle');
    box.dataset.game = key;
    const card = el('div', 'ip-card lb-card');
    const stakeApi = root.BS_STAKE;
    const who = stakeApi?.me?.() || { name: 'لاعب العباقرة', level: 1, coins: 0, gems: 0 };
    const steps = HOW[key] || HOW[{ race: 'carrom', chaos: 'uno', focus: 'reaction' }[key]] || [];
    const staked = STAKED.includes(key) && Boolean(stakeApi);


    /* 1 — the player's bar: the same bar as the home page (picture and frame, name, level and progress, gems, coins, settings) */
    const top = el('div', 'lb-top');
    const prof = el('a', 'lb-me'); prof.href = '/?account=1'; prof.setAttribute('aria-label', 'حسابك');
    const faceBox = el('span', 'lb-face');
    const whoBox = el('span', 'lb-who'); const nm = el('b'), lv = el('small'), bar = el('i', 'lb-xp'), fill = el('em'); bar.append(fill); whoBox.append(nm, lv, bar);
    prof.append(faceBox, whoBox);
    const chip = (cls, href, label, icon) => { const a = el('a', 'lb-chip ' + cls); a.href = href; a.setAttribute('aria-label', label); a.innerHTML = icon + '<b></b><i aria-hidden="true">+</i>'; return a; };
    const gems = chip('lb-gems', '/shop', 'جواهرك', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10l4 6-9 12L3 9Z" fill="#45b4ff" stroke="#d6f1ff" stroke-width="1"/><path d="M3 9h18M12 21 7 9l5-6 5 6Z" fill="none" stroke="#e8f7ff" stroke-width=".8" opacity=".85"/></svg>');
    const coins = chip('lb-coins', '/shop?view=wallet', 'عملاتك', '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#f6c541" stroke="#b77a12" stroke-width="1.6"/><circle cx="12" cy="12" r="6.4" fill="none" stroke="#fff3b0" stroke-width="1.2"/><path d="m12 8.2 1.1 2.4 2.6.3-1.9 1.8.5 2.6-2.3-1.3-2.3 1.3.5-2.6-1.9-1.8 2.6-.3Z" fill="#b77a12"/></svg>');
    const GEAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8Zm8.4 4.9V10.5l-2.3-.5-.6-1.5 1.3-2-2.1-2.1-2 1.3-1.5-.6L12.7 2.8h-3l-.5 2.3-1.5.6-2-1.3-2.1 2.1 1.3 2-.6 1.5-2.3.5v3l2.3.5.6 1.5-1.3 2 2.1 2.1 2-1.3 1.5.6.5 2.3h3l.5-2.3 1.5-.6 2 1.3 2.1-2.1-1.3-2 .6-1.5Z" fill="none" stroke="url(#lbGold)" stroke-width="2" stroke-linejoin="round"/></svg>';
    const gear = el('button', 'lb-sq lb-gear'); gear.type = 'button'; gear.dataset.settingsOpen = ''; gear.setAttribute('aria-label', 'الإعدادات'); gear.innerHTML = GEAR;
    top.append(prof, gems, coins, gear);

    /* 2 — the game: its card picture (the same size as on the home page), one line and «شرح اللعبة» */
    const hero = el('div', 'lb-hero');
    const crown = el('div', 'lb-crown-line'); crown.setAttribute('aria-hidden', 'true'); crown.append(el('i'), el('b'), el('i'));
    const h = el('h2', 'lb-title'); h.id = 'ipSheetTitle';
    const leafL = el('span', 'lb-laurel lb-laurel-r'), leafR = el('span', 'lb-laurel lb-laurel-l');
    const LAUREL = '<svg viewBox="0 0 40 70" aria-hidden="true"><path d="M30 68C12 58 6 38 12 6" fill="none" stroke="url(#lbGold)" stroke-width="2.6" stroke-linecap="round"/><g fill="url(#lbGold)"><path d="M23 60c-7 0-12-3-14-7 6 0 11 2 14 7Z"/><path d="M24 59c1-7 4-11 9-13 0 6-3 10-9 13Z"/><path d="M15 49c-7-1-11-5-12-9 6 1 10 4 12 9Z"/><path d="M16 48c2-6 6-10 11-11-1 6-5 10-11 11Z"/><path d="M11 37c-6-2-9-7-9-11 5 2 8 6 9 11Z"/><path d="M12 36c3-6 7-8 12-8-2 5-6 8-12 8Z"/><path d="M10 25c-5-3-7-8-6-12 4 3 6 7 6 12Z"/><path d="M11 24c3-5 7-7 11-6-2 4-6 6-11 6Z"/><path d="M11 13c-3-4-3-8-1-11 3 3 3 7 1 11Z"/></g></svg>';
    leafL.innerHTML = LAUREL; leafR.innerHTML = LAUREL;
    h.append(leafL, el('span', 'lb-title-text', title || 'جاهز؟'), leafR);
    const fallbackHero = () => {
      hero.classList.remove('lb-wide', 'lb-wide-plain');
      hero.classList.add('lb-title-fallback');
      hero.replaceChildren(crown, h);
    };
    if (wideSrc) {
      hero.classList.add('lb-wide');
      const cover = el('img', 'ip-cover lb-wide-art');
      cover.src = wideSrc; cover.alt = ''; cover.width = 588; cover.height = 240;
      cover.setAttribute('data-v34-cover', ''); cover.decoding = 'async';
      cover.addEventListener('error', () => { cover.remove(); fallbackHero(); }, { once: true });
      hero.append(h, cover);
    } else if (image) {
      // 33.46.0: a game without a home card (جسر الألوان) gets its own picture in the same card frame, with its name on it
      hero.classList.add('lb-wide', 'lb-wide-plain');
      const cover = el('img', 'ip-cover lb-wide-art');
      cover.src = '/assets/' + image; cover.alt = ''; cover.width = 588; cover.height = 240; cover.decoding = 'async';
      cover.addEventListener('error', () => { cover.remove(); fallbackHero(); }, { once: true });
      hero.append(cover, h);
    } else fallbackHero();
    const heroDetails = el('div', 'lb-cover-details');
    if (about) heroDetails.append(el('p', '', about));
    const how = el('button', 'ip-how-open lb-mini', '📖 شرح اللعبة'); how.type = 'button'; how.setAttribute('aria-haspopup', 'dialog');
    heroDetails.append(how);

    /* 3 — one lobby, two tabs on the same page: «العب» and «الأوضاع والأونلاين» (no second lobby, no old page in between) */
    const tabs = el('nav', 'lbx-tabs ip-more-ways'); tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'طرق اللعب');
    const tab = (label, icon, on) => { const b = el('button', 'lbx-tab' + (on ? ' is-on' : '')); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(on)); b.innerHTML = icon + '<span>' + label + '</span>'; return b; };
    const playTab = tab('العب', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 6.5h10a4.5 4.5 0 0 1 4.3 5.8l-1.3 4.4a2.4 2.4 0 0 1-4.1.9L13.6 15h-3.2l-2.3 2.6a2.4 2.4 0 0 1-4.1-.9l-1.3-4.4A4.5 4.5 0 0 1 7 6.5Z" fill="url(#lbGold)"/><path d="M7.5 9.5v3M6 11h3" stroke="#3a1e04" stroke-width="1.6" stroke-linecap="round"/><circle cx="15.5" cy="10" r="1.1" fill="#3a1e04"/><circle cx="17.5" cy="12" r="1.1" fill="#3a1e04"/></svg>', true);
    const modesTab = tab('الأوضاع والأونلاين', '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="url(#lbGold)" stroke-width="2"/><path d="M3 12h18M12 3c2.6 2.5 3.8 5.5 3.8 9s-1.2 6.5-3.8 9c-2.6-2.5-3.8-5.5-3.8-9S9.4 5.5 12 3Z" fill="none" stroke="url(#lbGold)" stroke-width="1.8"/></svg>', false);
    tabs.append(playTab, modesTab);

    /* 4a — «العب»: the main choice as picture cards, then the match settings and the stake, then one gold button */
    const playPane = el('section', 'lb-pane lb-play'); playPane.setAttribute('role', 'tabpanel');
    // تحدي النرد keeps its dice collection, in the same lobby as every other game
    if (key === 'dice') {
      const collection = el('section', 'lb-dice-collection');
      const collectionHead = el('div', 'lb-dice-head');
      const shop = el('a', '', 'المتجر ›'); shop.href = '/shop?filter=dice';
      collectionHead.append(el('b', '', 'مجموعة النرد'), shop);
      const cards = el('div', 'lb-dice-cards');
      const previewDice = [];
      for (const [skin, name, value] of [['dice-porcelain', 'البورسلان', 5], ['dice-crystal', 'الكريستال', 3], ['dice-obsidian', 'الأوبسيديان', 6]]) {
        const link = el('a', 'lb-dice-card'); link.href = '/shop?filter=dice';
        const stage = el('span', 'lb-dice-preview');
        const die = el('span', 'die'); die.dataset.diceSkin = skin; die.dataset.value = String(value); die.setAttribute('aria-hidden', 'true');
        stage.append(die); link.append(stage, el('b', '', name)); cards.append(link);
        previewDice.push([die, skin, value]);
      }
      collection.append(collectionHead, cards); playPane.append(collection);
      const paintPreviews = () => {
        for (const [die, skin, value] of previewDice) {
          if (!die.isConnected || !root.BS_DICE) continue;
          for (const [prop, val] of Object.entries(root.BS_CAREER_CORE?.COSMETIC_STYLES?.[skin] || {})) die.style.setProperty(prop, val);
          root.BS_DICE.mount(die); root.BS_DICE.set(die, value);
        }
      };
      ready(paintPreviews); setTimeout(paintPreviews, 0);
    }
    const fit = ([, list]) => list.length >= 2 && list.length <= 3;
    const pick = (re) => groups.findIndex((g) => re.test(g[0]) && fit(g));
    let main = pick(/^الطور$/); if (main < 0) main = pick(/^(المستوى|الصعوبة)$/); if (main < 0) main = pick(/^الخصم$/); if (main < 0) main = groups.findIndex(fit);
    const rowOf = (g, big) => {
      const [label, list] = groups[g];
      const row = el('div', 'ip-group' + (big ? ' lb-cards' : ' lb-chips')); row.setAttribute('role', 'radiogroup'); row.setAttribute('aria-label', label); row.dataset.group = String(g);
      row.append(el('span', 'ip-label', label));
      const opts = el('div', 'ip-options' + (list.length > 4 ? ' is-many' : ''));
      opts.style.setProperty('--n', String(Math.min(list.length, list.length > 4 ? 3 : 4)));
      list.forEach(([text], i) => {
        const b = el('button'); b.type = 'button'; b.setAttribute('role', 'radio');
        if (big) { const art = el('span', 'lb-art'); art.innerHTML = iconFor(label, text, i, list.length); b.append(art, el('span', 'lb-name', text.replace(/\s*⚡\s*/, ''))); } else b.textContent = text;
        b.addEventListener('click', () => { chosen[g] = i; if (list[i][2]?.live) choose(list[i][1], list[i][2]); opts.querySelectorAll('button').forEach((x, j) => { x.classList.toggle('is-on', j === i); x.setAttribute('aria-checked', String(j === i)); }); paintStake(); });
        b.classList.toggle('is-on', chosen[g] === i); b.setAttribute('aria-checked', String(chosen[g] === i));
        opts.append(b);
      });
      row.append(opts);
      return row;
    };
    const mainPanel = el('section', 'lb-panel lb-main-options');
    if (main >= 0) mainPanel.append(el('b', 'lb-main-label', 'اختر طريقتك'), rowOf(main, true));
    const rest = groups.map((g, i) => i).filter((i) => i !== main);
    const settings = el('section', 'lb-settings');
    const setHead = el('div', 'lb-panel-head'); setHead.append(el('b', '', 'إعدادات المباراة'));
    if (groups.some(([, list]) => list.length > 1)) {
      const dice = el('button', 'ip-random lb-mini', '🎲 عشوائي'); dice.type = 'button'; dice.setAttribute('aria-label', 'اختيار عشوائي للإعدادات');
      dice.addEventListener('click', () => {
        for (const row of card.querySelectorAll('.ip-group:not(.lb-stake)')) {
          if (row.style.display === 'none') continue;
          const options = [...row.querySelectorAll('.ip-options button')].filter((b) => !b.hidden && !b.disabled);
          if (options.length > 1) options[Math.floor(Math.random() * options.length)].click();
        }
        dice.classList.remove('is-rolling'); void dice.offsetWidth; dice.classList.add('is-rolling');
      });
      setHead.append(dice);
    }
    settings.append(setHead);
    for (const g of rest) settings.append(rowOf(g, false));
    const STAKE_KEY = 'bs-lb-stake';
    let stake = 0; try { stake = key==='ludo'?0:Number(localStorage.getItem(STAKE_KEY)) || 0; } catch { /* private mode */ }
    const stakeRow = el('div', 'ip-group lb-chips lb-stake'); stakeRow.setAttribute('role', 'radiogroup'); stakeRow.setAttribute('aria-label', 'مبلغ اللعب');
    if (staked) {
      stakeRow.append(el('span', 'ip-label', 'مبلغ اللعب'));
      const chips = el('div', 'ip-options lb-stake-chips');
      for (const amount of root.BS_CAREER_CORE?.STAKES || [0, 50, 100, 250, 500, 1000]) {
        const b = el('button'); b.type = 'button'; b.dataset.stake = amount; b.setAttribute('role', 'radio');
        b.innerHTML = amount ? '<i class="lb-dot" aria-hidden="true"></i>' + amount : 'مجاني';
        b.addEventListener('click', () => { stake = amount; try { if(key!=='ludo')localStorage.setItem(STAKE_KEY, String(amount)); } catch { /* private mode */ } paintStake(); });
        chips.append(b);
      }
      stakeRow.append(chips); settings.append(stakeRow);
    }
    const prizeNote = el('p', 'lb-prize-note'); settings.append(prizeNote);
    // Keep every action reachable. Editing secondary choices never submits a stake.
    const preferences = el('dialog', 'lb-prefs');
    preferences.setAttribute('aria-label', 'إعدادات المباراة');
    const adjust = el('button', 'lb-adjust');
    adjust.type = 'button'; adjust.setAttribute('aria-haspopup','dialog');
    const summary = el('span', 'lb-summary');
    adjust.append(el('b', '', 'إعدادات المباراة'), summary, el('i', '', '‹'));
    const done = el('button', 'lb-prefs-done', 'تم');
    done.type = 'button';
    const collection = playPane.querySelector('.lb-dice-collection');
    preferences.append(settings);
    if (collection) preferences.append(collection);
    preferences.append(done);
    adjust.addEventListener('click', () => {
      if (!preferences.open) preferences.showModal();
      done.focus({preventScroll:true});
    });
    done.addEventListener('click', () => preferences.close());
    preferences.addEventListener('close', () => adjust.focus({preventScroll:true}));
    preferences.addEventListener('keydown', e => { if(e.key==='Escape'||e.key==='Tab') e.stopPropagation(); });
    if (typeof preferences.showModal === 'function') {
      mainPanel.append(adjust, preferences);
    } else {
      // Older embedded browsers still expose every choice in the main panel.
      mainPanel.append(settings);
      if (collection) mainPanel.append(collection);
    }
    if(key==='jewels')root.BS_JEWELS_LOADOUT?.mount?.(mainPanel);
    const go = el('button', 'ip-play lb-gold lb-go'); go.type = 'button';
    let starting = false;
    // 33.46.0: the invite is in reach in every game, and online is one tap away (quick games are online already)
    const ROOMS = Boolean(game.own || hasOnline || roomSetup);
    const dominoRoomUrl = play => {
      const variant=chosen[0]===1?(chosen[2]===0?'block-quick':'block'):(chosen[2]===0?'quick':'classic');
      const seats=groups[1]?.[1]?.[chosen[1]]?.[0]||'2';
      return loc.pathname+'?'+new URLSearchParams({play,auto:'1',variant,seats});
    };
    const monopolyRoomUrl=play=>loc.pathname+'?'+new URLSearchParams({play,mode:chosen[2]===1?'classic':'quick',seats:groups[1][1][chosen[1]][0]});
    const ludoRoomUrl=play=>{
      const variant=['ludo','ludo-quick','ludo-chaos'][chosen[2]]+(chosen[3]===1?'-team':'');
      const fee=staked&&!hotseat()&&!specialLudo()?stake:0;
      return loc.pathname+'?'+new URLSearchParams({play,rule:variant,seats:String(seatsNow()),entry:String(fee)});
    };
    const inviteNow = () => {
      if (PARTY_DIRECT_GAMES.has(key)) return openPartyInvite(chosen);
      if (!ROOMS) return inviteSheet('');
      try { sessionStorage.setItem(INVITE_KEY, JSON.stringify({ path: loc.pathname, at: Date.now() })); } catch { /* private mode */ }
      loc.href = key==='domino'?dominoRoomUrl('room'):key==='ludo'?ludoRoomUrl('room'):key==='monopoly'?monopolyRoomUrl('room'):loc.pathname + '?play=room';
    };
    const ICON_FRIENDS = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8.5" cy="8" r="3.6" fill="url(#lbGold)"/><path fill="url(#lbGold)" d="M1.8 20.2c0-4 3-6.6 6.7-6.6s6.7 2.6 6.7 6.6c0 .5-.4.8-.9.8H2.7c-.5 0-.9-.3-.9-.8Z"/><path d="M18 6.5v7M14.5 10h7" stroke="url(#lbGold)" stroke-width="2.2" stroke-linecap="round"/></svg>';
    const ICON_GLOBE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="url(#lbGold)" stroke-width="2"/><path d="M3 12h18M12 3c2.6 2.5 3.8 5.5 3.8 9s-1.2 6.5-3.8 9c-2.6-2.5-3.8-5.5-3.8-9S9.4 5.5 12 3Z" fill="none" stroke="url(#lbGold)" stroke-width="1.8"/></svg>';
    const friendsRow = el('div', 'lb-more-row');
    const invite = el('button', 'lb-invite-open'); invite.type = 'button'; invite.innerHTML = ICON_FRIENDS + '<span>ادعُ صديق</span>';
    invite.addEventListener('click', inviteNow);
    if (hasOnline && !game.quick) { const online = el('a', 'lb-online-open'); online.href = root.BS_INSTANT.onlineUrl; if(['domino','ludo','monopoly'].includes(key))online.addEventListener('click',e=>{e.preventDefault();loc.href=key==='monopoly'?monopolyRoomUrl('online'):key==='ludo'?ludoRoomUrl('online'):dominoRoomUrl('online');}); online.innerHTML = ICON_GLOBE + (key==='domino'?'<span>أونلاين · مجاني</span>':'<span>أونلاين</span>'); friendsRow.append(online); }
    friendsRow.append(invite);
    if(key==='ludo'){const league=el('a','lb-league-open','🏆 الدوري');league.href='/tournament?league=ludo';friendsRow.append(league);}
    if(key==='tanks'){
      const royal=el('button','tg-open');
      royal.type='button';royal.innerHTML='<b>باتل رويال</b><span>مرآب الدبابات · ١٠ دبابات ‹</span>';
      royal.addEventListener('click',async()=>{
        await loaded;
        if(!root.BS_TANK_GARAGE){root.BS_PLATFORM?.toast?.('جاري تجهيز المرآب');return;}
        root.BS_TANK_GARAGE.open(()=>{clearTimeout(safety);box.remove();show();});
      });
      mainPanel.prepend(royal);
    }
    playPane.append(mainPanel, go, friendsRow);

    /* 4b — «الأوضاع والأونلاين»: in the same lobby and the same look; the page's full menu only as the last small line */
    const modesPane = el('section', 'lb-pane lb-modes'); modesPane.setAttribute('role', 'tabpanel'); modesPane.hidden = true;
    const way = (href, icon, name, line) => { const a = el('a', 'lb-way'); a.href = href; a.innerHTML = '<span class="lb-way-ico" aria-hidden="true">' + icon + '</span><span class="lb-way-words"><b>' + name + '</b><small>' + line + '</small></span><span class="lb-way-go" aria-hidden="true">‹</span>'; return a; };
    if (hasOnline) {const onlineWay=way(root.BS_INSTANT.onlineUrl, '🌐', 'أونلاين مع الناس', key==='domino'?'طاولة مجانية تبدأ عند اكتمال اللاعبين':'العب مع لاعبين حقيقيين بنفس مستواك');if(['domino','ludo','monopoly'].includes(key))onlineWay.addEventListener('click',e=>{e.preventDefault();loc.href=key==='monopoly'?monopolyRoomUrl('online'):key==='ludo'?ludoRoomUrl('online'):dominoRoomUrl('online');});modesPane.append(onlineWay);}
    const roomWay=way(ROOMS ? loc.pathname + '?play=room' : partyUrl, '🏠', 'غرفة مع أصحابك', key==='monopoly'?'اختر الطور داخل الغرفة قبل البدء':'افتح غرفة خاصة، وأصحابك يدخلون برمزها');if(['domino','ludo','monopoly'].includes(key))roomWay.addEventListener('click',e=>{e.preventDefault();loc.href=key==='monopoly'?monopolyRoomUrl('room'):key==='ludo'?ludoRoomUrl('room'):dominoRoomUrl('room');});modesPane.append(roomWay);
    const inviteWay = way('#', '👥', 'ادعُ صديق', 'من أصدقائك، أو في الساحة، أو برابط'); inviteWay.addEventListener('click', (e) => { e.preventDefault(); inviteNow(); }); modesPane.append(inviteWay);if(key==='ludo')modesPane.append(way('/tournament?league=ludo','🏆','دوري لودو','بطولات أسبوعية ونتائج موثّقة'));
    // «ادخل برمز» right here: the code says which game it belongs to
    const join = el('form', 'lb-join'); join.setAttribute('aria-label', 'ادخل برمز غرفة');
    const joinIco = el('span', 'lb-way-ico', '🔑'); joinIco.setAttribute('aria-hidden', 'true');
    const codeIn = el('input', 'lb-join-code'); codeIn.inputMode = 'numeric'; codeIn.autocomplete = 'off'; codeIn.placeholder = 'رمز الغرفة (6 أرقام)'; codeIn.setAttribute('aria-label', 'رمز الغرفة');
    const joinGo = el('button', 'lb-join-go', 'ادخل'); joinGo.type = 'submit';
    join.append(joinIco, codeIn, joinGo);
    // Keep excess digits visible so a paste can never silently select another table.
    const joinDigits = value => value.normalize('NFKC')
      .replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632)
      .replace(/[۰-۹]/g, d => d.charCodeAt(0) - 1776).replace(/\D/g, '');
    codeIn.addEventListener('input', () => {
      const digits = joinDigits(codeIn.value);
      if (codeIn.value !== digits) codeIn.value = digits;
      codeIn.setAttribute('aria-invalid', String(digits.length > 6));
    });
    join.addEventListener('submit', (e) => {
      e.preventDefault(); const code = joinDigits(codeIn.value);
      if (!/^\d{6}$/.test(code)) { codeIn.focus(); root.BS_PLATFORM?.toast?.('الرمز 6 أرقام'); return; }
      const menu = root.BS_GAME_MENU, other = menu?.gameOfCode?.(code);
      loc.href = (other && menu.roomUrl?.(other, code)) || loc.pathname + '?room=' + code;
    });
    modesPane.append(join);
    // Keep the submit target in place until its click is delivered.
    joinGo.addEventListener('mousedown', e => {
      if (doc.activeElement === codeIn) e.preventDefault();
    });
    // The virtual keyboard may only resize the visual viewport on phones.
    const view = root.visualViewport;
    const fitJoin = () => {
      const active = doc.activeElement === codeIn && view && innerHeight - view.height > 72;
      box.classList.toggle('lb-keyboard', Boolean(active));
      if (active) {
        box.style.setProperty('--lb-visible', view.height + 'px');
        box.style.setProperty('--lb-offset', view.offsetTop + 'px');
      }
    };
    codeIn.addEventListener('focus', () => {
      view?.addEventListener('resize',fitJoin); view?.addEventListener('scroll',fitJoin); fitJoin();
    });
    codeIn.addEventListener('blur', () => {
      view?.removeEventListener('resize',fitJoin); view?.removeEventListener('scroll',fitJoin);
      box.classList.remove('lb-keyboard');
    });

    /* 5 — the bottom: the way out, the lounge and help */
    const bottom = el('div', 'lb-bottom');
    const exit = el('a', 'lb-exit'); exit.href = '/'; exit.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M14 8l4 4-4 4M18 12H9" fill="none" stroke="#ffd24f" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>خروج</span>';
    const helpBtn = el('button', 'lb-round'); helpBtn.type = 'button'; helpBtn.setAttribute('aria-label', 'شرح اللعبة'); helpBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="url(#lbGold)"/><path d="M9.4 9.3a2.7 2.7 0 1 1 3.9 2.4c-.8.4-1.3 1-1.3 1.9v.6" fill="none" stroke="#5a2c02" stroke-width="2" stroke-linecap="round" transform="matrix(-1 0 0 1 24 0)"/><circle cx="12" cy="17.2" r="1.3" fill="#5a2c02"/></svg>'; helpBtn.addEventListener('click', () => how.click());
    // «الساحة»: the social script opens the lounge over the lobby (data-lounge-open); the link is the fallback
    const chat = el('a', 'lb-round lb-lounge-labelled'); chat.href = '/social#lounge'; chat.dataset.loungeOpen = ''; chat.setAttribute('aria-label', 'الساحة'); chat.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5Z" fill="none" stroke="#efe7ff" stroke-width="1.8" stroke-linejoin="round"/><circle cx="8.5" cy="9.5" r="1.2" fill="#efe7ff"/><circle cx="12" cy="9.5" r="1.2" fill="#efe7ff"/><circle cx="15.5" cy="9.5" r="1.2" fill="#efe7ff"/></svg><span>الساحة</span>';
    bottom.append(exit, el('span', 'lb-gap'), chat, helpBtn);
    card.append(top, hero, heroDetails, tabs, playPane, modesPane, bottom);
    const close = el('a', 'ip-close'); close.href = '/'; close.setAttribute('aria-label', 'رجوع للرئيسية'); close.textContent = '✕';
    // All games, including Jewels, use the same approved purple lobby.
    // The original game cover and the loadout picker are already mounted in
    // the standard card; never clone or move the native white menu into it.
    box.append(card, close);
    const defs = doc.createElementNS('http://www.w3.org/2000/svg', 'svg'); defs.setAttribute('class', 'lb-defs'); defs.setAttribute('aria-hidden', 'true');
    defs.innerHTML = '<defs><linearGradient id="lbGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0a8"/><stop offset=".55" stop-color="#ffc93a"/><stop offset="1" stop-color="#d48a12"/></linearGradient></defs>';
    box.append(defs);
    const setTab = (modes) => {
      playTab.classList.toggle('is-on', !modes); modesTab.classList.toggle('is-on', modes);
      playTab.setAttribute('aria-selected', String(!modes)); modesTab.setAttribute('aria-selected', String(modes));
      playPane.hidden = modes; modesPane.hidden = !modes;
    };
    playTab.addEventListener('click', () => setTab(false));
    modesTab.addEventListener('click', () => setTab(true));
    how.addEventListener('click', () => {
      const shade = el('div', 'ip-how'); shade.setAttribute('role', 'dialog'); shade.setAttribute('aria-modal', 'true'); shade.setAttribute('aria-labelledby', 'ipHowTitle');
      const box2 = el('div', 'ip-how-card');
      const h3 = el('h3', '', 'شرح ' + (title || 'اللعبة')); h3.id = 'ipHowTitle'; box2.append(h3);
      if (about) box2.append(el('p', 'ip-how-about', about));
      if (steps.length) { const ol = el('ol'); for (const text of steps) ol.append(el('li', '', text)); box2.append(ol); }
      else box2.append(el('p', 'ip-how-about', 'القواعد كاملة داخل اللعبة من «الأوضاع والأونلاين».'));
      if (staked) box2.append(el('p', 'ip-how-about lb-how-prize', 'مبلغ اللعب: الأول ياخذ ضعف مبلغه، الثاني يرجع له مبلغه، والثالث 40٪ منه إذا كانوا أربعة أو أكثر.'));
      const ok = el('button', 'ip-how-ok', 'فهمت، يلا نلعب'); ok.type = 'button'; box2.append(ok);
      const shut = () => { shade.remove(); how.focus({ preventScroll: true }); };
      ok.addEventListener('click', shut);
      shade.addEventListener('click', (e) => { if (e.target === shade) shut(); });
      shade.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); shut(); } });
      shade.append(box2); box.append(shade); ok.focus({ preventScroll: true });
    });
    if (key === 'pegs') {
      const byLabel = (i) => card.querySelector('.ip-group[data-group="' + i + '"]');
      const syncPegs = () => {
        const shared = chosen[0] === 1, formats = byLabel(1)?.querySelectorAll('button') || [];
        if (shared && chosen[1] >= 3) formats[1]?.click();
        for (const button of [...formats].slice(3)) { button.disabled = shared; button.hidden = shared; }
        if (byLabel(2)) byLabel(2).style.display = shared ? 'none' : '';
      };
      byLabel(0)?.addEventListener('click', syncPegs);
      syncPegs();
    }

    /* painting */
    const hotseat = () => groups.some(([label, list], g) => label === 'الخصم' && /جوال واحد|خويّك/.test(list[chosen[g]]?.[0] || ''));
    const seatsNow = () => { for (const [g, [label, list]] of groups.entries()) if (PLAYER_LABELS.test(label)) { const n = parseInt(list[chosen[g]]?.[0], 10); if (n >= 2) return Math.min(8, n); } return TABLE_SEATS[key] || 2; };
    function paintMe() {
      const w = stakeApi?.me?.() || who;
      nm.textContent = w.name; lv.innerHTML = 'المستوى <em>' + Number(w.level || 1) + '</em>';
      fill.style.width = Math.max(4, Math.min(100, Math.round((Number(w.xp || 0) % 1000) / 10))) + '%';
      gems.querySelector('b').textContent = Number(w.gems || 0).toLocaleString('en-US');
      coins.querySelector('b').textContent = Number(w.coins || 0).toLocaleString('en-US');
      if (stakeApi && faceBox.dataset.src !== w.face + '|' + w.frame) { faceBox.dataset.src = w.face + '|' + w.frame; stakeApi.avatar(faceBox, w); }
    }
    function specialLudo(){return key==='ludo'&&(chosen[2]===2||chosen[3]===1);}
    function paintStake() {
      if(key==='ludo'){
        const team=chosen[3]===1,row=card.querySelector('.ip-group[data-group="1"]');
        if(team&&chosen[1]<2)chosen[1]=2;
        row?.querySelectorAll('.ip-options button').forEach((b,i)=>{b.disabled=team&&i<2;b.classList.toggle('is-on',i===chosen[1]);b.setAttribute('aria-checked',String(i===chosen[1]));});
      }
      const pass = hotseat()||specialLudo(), w = stakeApi?.me?.() || who, n = seatsNow();
      if (staked) {
        stakeRow.hidden = pass;
        if (stake > w.coins) stake = 0;
        for (const b of stakeRow.querySelectorAll('button')) { const a = Number(b.dataset.stake); b.disabled = a > 0 && a > w.coins; const on = a === stake; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', String(on)); }
      }
      const amount = staked && !pass ? stake : 0, prizes = amount ? stakeApi.prizes(amount, n) : [];
      prizeNote.hidden = !amount;
      if (amount) prizeNote.innerHTML = 'الجوائز: ' + prizes.map((p, i) => '<span>' + ['الأول', 'الثاني', 'الثالث'][i] + ' <b>' + p + '</b></span>').join(' · ');
      settings.hidden = !rest.length && !(staked && !pass);
      adjust.hidden = settings.hidden && !collection;
      mainPanel.hidden = main < 0 && adjust.hidden;
      const labels = rest.map(i => {
        const [label,choices] = groups[i];
        const text = choices[chosen[i]][0];
        return PLAYER_LABELS.test(label) ? label + ' ' + text : text;
      });
      if (staked && !pass||specialLudo()) labels.push(amount ? String(amount) + ' عملة' : specialLudo()?'مجاني · بدون عملات':'مجاني');
      if(key==='ludo'&&!pass&&amount)labels.push('أونلاين · مبلغ لكل لاعب');
      if (!labels.length && collection) labels.push('مجموعة النرد');
      summary.textContent = labels.join(' · ');
      if (!starting) go.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5Z" fill="#3a1e04"/></svg><span>' + (key==='jewels'?(chosen[0]===1?'ابدأ السباق مع خويّك':'ابدأ التدريب'):key==='ludo'&&amount?'ابحث عن طاولة':game.quick ? 'العب الحين' : 'العب') + '</span>' + (amount ? '<small class="lb-go-prize"><i class="lb-dot" aria-hidden="true"></i>' + amount + '</small>' : '');
    }
    paintMe(); paintStake();

    root.addEventListener('bs-career-change', () => { paintMe(); paintStake(); });

    // «العب» starts the match straight away: no second lobby, no simulated gathering
    async function begin() {
      if (go.disabled || starting) return;
      const memory = {}; groups.forEach(([label, list], g) => { memory[label] = list[chosen[g]][0]; }); save(memory);
      const amount = staked && !hotseat()&&!specialLudo() ? stake : 0;
      // Paid Ludo is a server-owned room, never the local AI practice ledger.
      if(key==='ludo'&&amount){if(!root.BS_SOCIAL?.isLoggedIn?.()){root.BS_PLATFORM?.toast?.('سجّل الدخول لطاولات العملات');return;}loc.href=ludoRoomUrl('online');return;}
      starting = true; go.disabled = true; box.classList.add('is-busy');
      go.querySelector('span').textContent = amount ? 'نحجز مبلغك…' : 'نجهّز اللعبة…';
      try { if(!specialLudo())await stakeApi?.open?.({ key, title, stake: amount, seats: seatsNow() }); }
      catch (error) { starting = false; go.disabled = false; box.classList.remove('is-busy'); paintMe(); paintStake(); root.BS_PLATFORM?.toast?.(error?.message || 'ما قدرنا نحجز المبلغ'); return; }
      paintMe(); go.querySelector('span').textContent = game.quick ? 'ندوّر لك منافسين…' : 'نجهّز اللعبة…';
      await loaded;
      // a quick game seats you at a live table: «ندوّر لك طاولة…» stays until the table is up
      const card = game.quick ? connectCard('ندوّر لك طاولة…') : null;
      if (card) { doc.body.append(card.box); html.classList.add('lb-connecting'); }
      html.classList.remove('ip-asking'); clearTimeout(safety);
      safety = setTimeout(() => {
        if (shown) return;
        if (!game.quick && !playing() && onScreen(hostOf())) {
          toLobby('تأخر بدء اللعبة، جرّب مرة ثانية.');return;
        }
        box.remove();show();
      }, 12000);
      await start(chosen); box.remove();
      if (card) { await waitArrival(card, 'online'); return; }
      if (!game.quick && menuOn() && !playing()) toLobby('ما قدرنا نبدأ اللعبة، جرّب مرة ثانية');
    }
    go.addEventListener('click', begin);
    doc.body.append(box);
    html.classList.add('ip-asking');
    try { const note = sessionStorage.getItem('bs-lb-note'); if (note) { sessionStorage.removeItem('bs-lb-note'); setTimeout(() => root.BS_PLATFORM?.toast?.(note), 400); } } catch { /* private mode */ }
    clearTimeout(safety);
    box.addEventListener('keydown', (event) => {
      if (event.key === 'Tab') {
        const items = [...box.querySelectorAll('button:enabled, a[href], input:enabled')].filter((n) => n.offsetParent);
        const edge = event.shiftKey ? items[0] : items.at(-1);
        if (doc.activeElement === edge) { event.preventDefault(); (event.shiftKey ? items.at(-1) : items[0])?.focus(); }
      }
      const row = event.target.closest?.('.ip-options');
      if (row && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
        const buttons = [...row.querySelectorAll('button:enabled')], at = buttons.indexOf(doc.activeElement);
        const nextBtn = buttons[(at + (event.key === 'ArrowLeft' ? 1 : -1) + buttons.length) % buttons.length];
        nextBtn?.focus(); nextBtn?.click(); event.preventDefault();
      }
    });
    box.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !go.disabled && !doc.querySelector('.ip-how')) loc.href = '/'; });
    // «العب مرة أخرى» from the results: the same choices, straight in
    if (stakeApi?.again?.()) setTimeout(begin, 300);
  }
  domReady(() => { clearTimeout(safety); sheet(); });

  // the way to play with friends (outside, in الغرف) and to the full menu, on the page itself
  ready(() => {
    if (doc.querySelector('.ip-ways')) return;
    const nav = doc.createElement('nav');
    nav.className = 'ip-ways';
    nav.setAttribute('aria-label', 'طرق اللعب');
    const link = (href, icon, text, cls) => { const a = doc.createElement('a'); a.href = href; a.className = cls; const i = doc.createElement('span'); i.setAttribute('aria-hidden', 'true'); i.textContent = icon; const b = doc.createElement('b'); b.textContent = text; a.append(i, b); return a; };
    nav.append(link(partyUrl, '👥', 'العب مع أصحابك', 'ip-friends'), link(root.BS_INSTANT.menuUrl, '⚙', 'الأوضاع والأونلاين', 'ip-more'));
    const host = doc.querySelector('main') || doc.body;
    host.insertBefore(nav, host.firstChild);
  });
})(window);
