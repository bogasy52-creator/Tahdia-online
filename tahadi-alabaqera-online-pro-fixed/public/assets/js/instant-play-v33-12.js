/* لعبة العباقرة 33.12.0 / 33.13.0 — a game opens straight into play, after one quick choice.
   A plain visit (nothing in the address) shows a small sheet with the game's own modes (the
   opponent, the level, the number of players…), the last choice already picked, and one big
   «العب». It presses the page's own controls for you, so every rule and every room stays the
   page's. Games with nothing to choose start at once. Playing with friends happens outside the
   game, in «الغرف» (/party?game=…). `?play=menu` shows the page's full menu as before, and any
   room, party or match in the address is left to the page exactly as it was.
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
    monopoly: { own: true, groups: [['الخصم', [['ضد منافسين', '[data-mp-opp="ai"]'], ['على جوال واحد', '[data-mp-opp="pass"]']]], ['اللاعبين', [['2', '[data-mp-count="2"]'], ['3', '[data-mp-count="3"]'], ['4', '[data-mp-count="4"]']]], ['الطور', [['سريعة ⚡', '[data-mp-length="20"]'], ['كلاسيك', '[data-mp-length="0"]']]]], start: '#mpPlay', running: 'body.mp-playing' },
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
    ludo: { groups: [['الخصم', [['ضد منافسين', '=#practiceMode=ai'], ['مع أصحابك على جوال واحد', '=#practiceMode=pass']]], ['اللاعبين', [['2', '=#practiceCount=2'], ['3', '=#practiceCount=3'], ['4', '=#practiceCount=4'], ['6', '=#practiceCount=6']]], ['الطور', [['الكلاسيك', '=#practiceSpeed=classic'], ['سريع ⚡', '=#practiceSpeed=quick']]]], start: '#practiceStart', running: 'body.game-running', online: true },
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
    bridge: { groups: [['الطور', [['سباق', '[data-br-mode="race"]'], ['بالدور', '[data-br-mode="turns"]']]], ['المستوى', [['سهل', '[data-br-level="casual"]'], ['متوسط', '[data-br-level="standard"]'], ['صعب', '[data-br-level="expert"]']]]], start: '#brPlay', running: 'body.br-running' },
    blocks: { groups: [['الطور', [['كلاسيك', '[data-bk-mode="classic"]'], ['دقيقتين ⏱', '[data-bk-mode="timed"]']]], ['المستوى', [['سهل', '[data-bk-level="casual"]'], ['متوسط', '[data-bk-level="standard"]'], ['صعب', '[data-bk-level="expert"]']]]], start: '#bkPlay', running: 'body.bk-running' },
    ten: { groups: [['المنافسين', [['سهل', '[data-ts-level="casual"]'], ['متوسط', '[data-ts-level="standard"]'], ['صعب', '[data-ts-level="expert"]']]]], start: '#tsPlay', running: 'body.ts-running', online: true },
    // games that are played online only: the quick table, completed by the computer
    snakes: { quick: true, groups: [['الطور', [['عادي', '.gm33-mode[data-mode="classic"]'], ['الصدام', '.gm33-mode[data-mode="clash"]'], ['مطوّر', '.gm33-mode[data-mode="adventure"]']]], ['اللاعبين', [['2', '.gm33-seat[data-seats="2"]'], ['3', '.gm33-seat[data-seats="3"]'], ['4', '.gm33-seat[data-seats="4"]']]]] },
    jackaroo: { quick: true, groups: [['الطور', [['الكلاسيك', '.gm33-mode[data-mode="classic"]'], ['سريع ⚡', '.gm33-mode[data-mode="quick"]']]], ['اللاعبين', [['4', '.gm33-seat[data-seats="4"]'], ['6', '.gm33-seat[data-seats="6"]']]]] },
    baloot: { quick: true, groups: [['القانون', [['مفتوح', '.gm33-mode[data-mode="open"]'], ['مقيّد', '.gm33-mode[data-mode="strict"]']]]] },
    dice: { quick: true, groups: [['المنافسين', [['طاولة سريعة', '=.gm33-match-choice select=mixed'], ['لاعبون حقيقيون', '=.gm33-match-choice select=human']]]] }, serpent: { quick: true }, online: { quick: true },
    // the questions: the quick online round is the game itself; the group lineup lives in ?play=menu
    quiz: { go: '/online' },
  });
  // the name and picture each game's sheet shows
  const ART = Object.freeze({ ludo: ['لودو', 'brand/home-v34/ludo.webp'], monopoly: ['احتكار', 'brand/home-v34/monopoly.webp'], bridge: ['جسر الألوان', 'brand/bridge-cover-v33-12.svg'], ten: ['عشر ثواني', 'brand/home-v34/ten.webp'], jackaroo: ['جاكارو', 'brand/home-v34/jackaroo.webp'], baloot: ['بلوت', 'brand/home-v34/baloot.webp'], uno: ['أونو', 'brand/home-v34/uno.webp'], pegs: ['سر الألوان', 'brand/home-v34/pegs.webp'], snakes: ['الثعابين والسلالم', 'brand/home-v34/snakes.webp'], billiards: ['بلياردو', 'brand/home-v34/billiards.webp'], carrom: ['كيرم', 'brand/home-v34/carrom.webp'], hockey: ['هوكي الهواء', 'brand/home-v34/hockey.webp'], memory: ['الذاكرة', 'brand/home-v34/memory.webp'], logic: ['المنطق', 'brand/home-v34/logic.webp'], puzzle: ['ترتيب الأرقام', 'brand/home-v34/puzzle.webp'], 'paths-online': ['توصيل الأرقام', 'brand/home-v34/paths-online.webp'], picture: ['سباق الصور', 'brand/home-v34/picture.webp'], jewels: ['ماستر الجواهر', 'brand/home-v34/jewels.webp'], tanks: ['معركة الدبابات', 'brand/home-v34/tanks.webp'] });
  // one line under each game's name, saying what it is
  const ABOUT = Object.freeze({
    ludo: 'لوحة ملكية من لاعبين لين ستة: ارمِ النرد ووصّل أحجارك الأربعة للوسط.',
    baloot: 'صن وحكم ومشاريع، مع منافسين على نفس مستواك.',
    billiards: 'بلياردو 8 كور: خطّط ضربتك ودخّل كورك قبل خصمك.',
    carrom: 'طاولة كيرم خشب: صوّب المضرب ودخّل حباتك في الجيوب.',
    snakes: 'ارمِ النرد، اطلع السلالم وانتبه من الثعابين.',
    jackaroo: 'حرّك أحجارك بالأوراق ووصّلها البيت قبل الكل.',
    pegs: 'احفظ ألوان القطع، ارمِ النرد واقلب اللون الصح قبل خصمك.',
    uno: 'نزّل ورقة بنفس اللون أو الرقم، وخلّص أوراقك أول واحد.',
    blocks: 'حط القطع على اللوحة، كمّل الصفوف وكسّرها، واجمع أكبر كومبو.',
    tanks: 'دبابات من لاعبين لين أربعة: صوّب ودمّر وخذ الجولة.',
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
    monopoly: ['ارمِ النردين وامشِ. توقف على مدينة ما لها مالك؟ اشترها أو تدخل المزاد.', 'كمّل مدن اللون كلها: إيجارها يتضاعف وتقدر تبني بيوت ثم فندق.', 'كروت «حظ» و«صندوق الخير»، المطارات والشركات، السجن، والرهن وقت الضيق.', 'اللي يفلس يطلع. يفوز آخر واحد يبقى، أو الأغنى إذا خلصت الجولات.'],
    ludo: ['ارمِ النرد وحرّك أحجارك على المسار.', 'الستة تطلّع الحجر من البيت وتعطيك رمية زيادة.', 'إذا وقفت على مربع خصمك تاكل حجره وترجّعه لبيته، والمربعات بالنجمة ومربعات البداية آمنة.', 'الكلاسيك: دخّل أحجارك الأربعة للوسط. السريع ⚡: أول حجر يوصل يفوز.'],
    baloot: ['أربعة لاعبين فريقين، وكل لاعب تجيه خمس أوراق وفيه ورقة مكشوفة للشراء.', 'الشراء «حكم» على شكل الورقة المكشوفة، أو «صن» بلا حكم، والصن يغلب الحكم.', 'التزم بالشكل اللي نزل، وأعلى ورقة تاخذ الأكلة.', 'اجمع النقاط والمشاريع مع شريكك، والفريق الأعلى يفوز.'],
    jackaroo: ['كل لاعب عنده أربعة أحجار، والهدف توصّلها كلها لخانات الأمان.', 'اختر ورقة واضغط حجرك يتحرك بقيمتها؛ الإكة 1 أو 11، والسبعة تتقسم على حجرين.', 'الحجر الواقف في بيته يقفل الطريق: ما أحد يمر عليه ولا يوقف مكانه.', 'ما تحرق ورقة إذا عندك ورقة تنلعب.'],
    pegs: ['أول الجولة القطع تنقلب وتوريك ألوانها ثواني.. احفظها.', 'ارمِ النرد يحدد لك اللون اللي تدوّر عليه، واختر قطعة.', 'صح؟ تاخذها وتكمل. غلط؟ القطعة ترجع مكانها والدور يروح.', 'اللي يجمع قطع أكثر يفوز.'],
    uno: ['طابق الورقة اللي فوق باللون أو الرقم أو الرمز.', 'أوراق الحركة: تخطي، عكس، +2، وتغيير اللون.', 'ما عندك ورقة تنلعب؟ اسحب من الكومة.', 'لما تبقى معك ورقة وحدة نادِ «أونو»، وأول واحد يخلّص أوراقه يفوز.'],
    billiards: ['واحد يلعب بالكور السادة والثاني بالمخططة.', 'صوّب بإصبعك على الطاولة، واسحب شريط القوة وأفلته تضرب.', 'دخّل كورك كلها وبعدها الكرة 8 وتفوز.', 'إذا دخلت البيضاء أو ضربت كرة غير كورك أول، الكرة البيضاء تروح لخصمك.'],
    carrom: ['حرّك الدافع على خطه من الشريط اللي تحت اللوحة.', 'حط إصبعك على اللوحة تصوّب، والخط يوريك أول حجر بيضربه.', 'اسحب شريط القوة لورا وأفلته تضرب.', 'دخّل حباتك في الجيوب قبل خصمك.'],
    snakes: ['تحتاج 6 عشان تدخل الخانة 1، وبعدها رمية زيادة.', 'تحرّك بعدد النرد: السلم يصعدك والثعبان ينزلك.', 'لازم توصل 100 بالضبط.', 'معك درع يحميك مرة، وقدرة النردين.'],
    tanks: ['يسار الشاشة للحركة: المس وتطلع لك عصا تحت إصبعك.', 'يمين الشاشة للتصويب: اسحب وتطلق، ولمسة سريعة تصوّب على أقرب دبابة.', 'دمّر خصومك وخلك آخر دبابة صامدة.'],
    hockey: ['حرّك مضربك بإصبعك في نصّك من الطاولة.', 'سدّد القرص في مرمى خصمك ودافع عن مرماك.', 'أول واحد يوصل عدد الأهداف اللي اخترته يفوز.'],
    jewels: ['بدّل جوهرتين جنب بعض وكوّن صف من ثلاث أو أكثر بنفس اللون.', 'الصفوف الأطول تعطيك جواهر خاصة أقوى.', 'المساعدات تنشحن من ألوانها، وكل تبديل يحسب حركة.', 'اجمع أعلى نتيجة قبل ما تخلص حركاتك.'],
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
    bridge: ['الطريق الآمن يضوي صف صف في البداية، وبعدها يختفي. احفظه.', 'في كل صف بلاطة وحدة تتحمّلك.', 'البلاطة الغلط تنكسر وترجّعك للبداية.'],
    race: null,
    chaos: null,
    focus: null,
  });
  const key = GAMES[page]?.alias || page, game = GAMES[key];
  if (!game) return;
  const params = new URLSearchParams(loc.search), play = params.get('play') || '';
  // anything else in the address belongs to the page (a room code, a party round, a level…)
  const own = [...params.keys()].some((name) => !['play', 'utm_source', 'utm_medium', 'utm_campaign', 'from'].includes(name));
  const instant = Boolean(game) && !own && !['menu', 'online', 'room'].includes(play) && !root.BS_PARTY_LINK && root.top === root.self;
  const party = { carrom: 'carrom', uno: 'chaos', online: 'quiz', 'paths-online': 'paths-online' }[key] || key;
  // بلوت has no seat in the group room: its friends play in its own room
  // 33.21.0: «عشر ثواني» has its own live rooms now: its friends room opens on its own page
  const partyUrl = key === 'baloot' || key === 'ten' ? loc.pathname + '?play=room' : '/party?game=' + encodeURIComponent(party);
  const hasOnline = Boolean(game.quick || game.online || game.groups?.some(([, list]) => list.some(([, sel]) => /online/.test(sel))) || ['hockey', 'billiards', 'carrom', 'pegs', 'jewels', 'tanks'].includes(key));
  root.BS_INSTANT = Object.freeze({ page: key, instant, play, partyUrl, menuUrl: loc.pathname + '?play=menu', onlineUrl: loc.pathname + '?play=online' });
  const html = doc.documentElement;
  html.classList.add(instant ? 'ip-instant' : 'ip-menu');
  function ready(fn) { if (doc.readyState === 'complete') setTimeout(fn, 60); else root.addEventListener('load', () => setTimeout(fn, 60), { once: true }); }
  // 33.18.0: the choice comes up as soon as the page's HTML is in (images and fonts can take long on a
  // slow line, and the page sat on a spinner); pressing «العب» waits for the page to finish loading.
  function domReady(fn) { if (doc.readyState !== 'loading') setTimeout(fn, 0); else doc.addEventListener('DOMContentLoaded', () => setTimeout(fn, 0), { once: true }); }
  const loaded = new Promise((resolve) => ready(resolve));
  // Native/advanced menus, live room gathering and returning from a match share the same art.
  // Never change a room URL, reparent its controls or touch the running game.
  const nativeArt = {race:'carrom',chaos:'uno',focus:'reaction',online:'quiz'}[key] || key;
  const nativeCovers = ['monopoly','ludo','baloot','jackaroo','pegs','uno','carrom','billiards','dice','snakes','ten','quiz','hockey','cipher','wordbomb','memory','reaction','sudoku','logic','paths-online','puzzle','jewels','picture','tanks','serpent'];
  const nativeHosts = {monopoly:'#mpIntro',ludo:'#setup',baloot:'#setup',jackaroo:'#setup',pegs:'#pegsMenu',uno:'#chSetup',carrom:'#carromMenu',billiards:'#menu',dice:'#setup',snakes:'#setup',ten:'#tsIntro',quiz:'.quiz-hub-hero',online:'.quizOnlineHero',hockey:'#menu',cipher:'#chSetup',wordbomb:'#chSetup',reaction:'#chSetup',focus:'#chSetup',sudoku:'#sudokuHub',tanks:'#menu',serpent:'#arenaMenu',picture:'.picture-intro','paths-online':'.paths-hero',jewels:'#menu'};
  function decorateNativeLobby() {
    if (!nativeCovers.includes(nativeArt) || root.top !== root.self) return;
    const host = doc.querySelector(nativeHosts[key] || '#setup, #menu, #arcadeMenu, .arcade-intro, .arcade-hero') || doc.querySelector('#gameMenu')?.parentElement;
    if (!host || host.querySelector('.lb-native-cover')) return;
    host.classList.add('lb-native-setup');
    const wrap = doc.createElement('div'); wrap.className = 'lb-native-cover';
    const pic = doc.createElement('img'); pic.src = '/assets/brand/home-v34/' + nativeArt + '.webp'; pic.alt = ''; pic.width = 588; pic.height = 240; pic.decoding = 'async';
    pic.setAttribute('data-v34-cover','');
    pic.addEventListener('error', () => { wrap.remove(); host.classList.remove('lb-native-setup'); }, {once:true});
    wrap.append(pic);
    const nav = doc.createElement('nav'); nav.className = 'lb-native-tabs'; nav.setAttribute('aria-label','طرق اللعب');
    const quick = doc.createElement('a'); quick.href = loc.pathname; quick.textContent = 'لوبي اللعب';
    const advanced = doc.createElement('span'); advanced.textContent = 'الأوضاع والأونلاين'; advanced.setAttribute('aria-current','page');
    nav.append(quick,advanced); wrap.append(nav); host.prepend(wrap);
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
  if (!instant) {
    // ?play=online / ?play=room from «الغرف» or the sheet: the page's own buttons, pressed for you
    if ((play === 'online' || play === 'room') && !game.own) ready(async() => {const rule=new URLSearchParams(loc.search).get('rule');if(key==='baloot'&&['open','strict'].includes(rule))await press(['.gm33-mode[data-mode="'+rule+'"]'],12);const done=await press(play === 'online' ? ['[data-v="online"]', '[data-mode="online"]', '.gm33-quick', '#tkQuick', '#chQuick'] : ['.gm33-create', '#tkCreate', '#chCreate'], 12);
      // 33.37.0: pressed once: «?play=…» leaves the address, so a reload never opens a second room
      try{const u=new URL(loc.href);if(u.searchParams.get('play')===play){u.searchParams.delete('play');u.searchParams.delete('rule');history.replaceState(history.state,'',u.pathname+u.search+u.hash);}}catch{}
      return done;});
    return;
  }
  if (game.go) { loc.replace(game.go); return; }
  html.classList.add('ip-boot');
  const style = doc.createElement('style');
  style.textContent = 'html.ip-boot body{visibility:hidden}html.ip-boot .ip-sheet{visibility:visible}html.ip-boot{background:#160a33}html.ip-boot:not(.ip-asking)::after{content:"";position:fixed;inset:50% auto auto 50%;width:44px;height:44px;margin:-22px;border-radius:50%;border:4px solid #ffffff22;border-top-color:#ffcc3e;animation:ip-spin .8s linear infinite}@keyframes ip-spin{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){html.ip-boot::after{animation:none}}';
  (doc.head || html).appendChild(style);
  let shown = false;
  const show = () => { if (shown) return; shown = true; html.classList.remove('ip-boot', 'ip-asking', 'ip-instant'); html.classList.add('ip-menu'); };
  let safety = setTimeout(show, 6500);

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
    } catch { /* the page's menu stays: the same as before this file */ }
    show();
  }

  /* ---------------------------------------------------------------- the sheet */
  // 33.43.0: the lobby of every game, after the approved pictures: the player's bar, the game's emblem
  // on its stage, «العب مع أصدقائك» and «الأوضاع والأونلاين», the main choice as picture cards, the stake,
  // and «تجمع اللاعبين» with the seats. Every choice still presses the page's own controls.
  const EMBLEMS = ['monopoly', 'ludo', 'baloot', 'jackaroo', 'pegs', 'uno', 'carrom', 'billiards', 'snakes', 'dice', 'tanks', 'ten', 'hockey', 'memory', 'logic', 'puzzle', 'paths-online', 'picture', 'jewels', 'cipher', 'wordbomb', 'reaction', 'sudoku', 'quiz', 'tower', 'serpent', 'party'];
  const EMBLEM_OF = { chaos: 'uno', race: 'carrom', focus: 'reaction', online: 'quiz' };
  // Approved 33.44.0 mobile lobby: reuse the original, already titled 588×240 home art.
  const WIDE_COVERS = Object.freeze(['monopoly','ludo','baloot','jackaroo','pegs','uno','carrom','billiards','snakes','dice','tanks','ten','hockey','memory','logic','puzzle','paths-online','picture','jewels','cipher','wordbomb','reaction','sudoku','quiz','tower','serpent','party']);
  const WIDE_TITLES = Object.freeze({online:'تحدي الأسئلة',reaction:'مواجهة التركيز',focus:'مواجهة التركيز',dice:'تحدي النرد',cipher:'ساحة الشفرات',wordbomb:'صيد الكلمات',sudoku:'سودوكو',serpent:'حلبة الثعابين'});
  // the games that report their result to the stake (BS_STAKE.settle) — the others play free for now
  const STAKED = ['monopoly', 'ludo', 'billiards', 'carrom', 'race', 'hockey', 'jewels', 'pegs', 'memory', 'logic', 'puzzle', 'picture', 'cipher', 'wordbomb', 'reaction', 'focus'];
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
    const ek = EMBLEM_OF[key] || key, emblemSrc = EMBLEMS.includes(ek) ? '/assets/brand/lobby-v34/' + ek + '.webp' : image ? '/assets/' + image : '';

    /* the player's bar — the same on both screens */
    const top = el('div', 'lb-top');
    const prof = el('a', 'lb-me'); prof.href = '/?account=1'; prof.setAttribute('aria-label', 'حسابك');
    const faceBox = el('span', 'lb-face'); const whoBox = el('span', 'lb-who'); const nm = el('b'), lv = el('small'); whoBox.append(nm, lv); prof.append(faceBox, whoBox);
    const chip = (cls, href, label, icon) => { const a = el('a', 'lb-chip ' + cls); a.href = href; a.setAttribute('aria-label', label); a.innerHTML = icon + '<b></b><i aria-hidden="true">+</i>'; return a; };
    const gems = chip('lb-gems', '/shop', 'جواهرك', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10l4 6-9 12L3 9Z" fill="#45b4ff" stroke="#d6f1ff" stroke-width="1"/><path d="M3 9h18M12 21 7 9l5-6 5 6Z" fill="none" stroke="#e8f7ff" stroke-width=".8" opacity=".85"/></svg>');
    const coins = chip('lb-coins', '/shop?view=wallet', 'عملاتك', '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#f6c541" stroke="#b77a12" stroke-width="1.6"/><circle cx="12" cy="12" r="6.4" fill="none" stroke="#fff3b0" stroke-width="1.2"/><path d="m12 8.2 1.1 2.4 2.6.3-1.9 1.8.5 2.6-2.3-1.3-2.3 1.3.5-2.6-1.9-1.8 2.6-.3Z" fill="#b77a12"/></svg>');
    const bell = el('a', 'lb-sq lb-bell'); bell.href = '/social'; bell.setAttribute('aria-label', 'الأصدقاء والتنبيهات'); bell.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v4l-2 3h16l-2-3V9a6 6 0 0 0-6-6Zm-2.5 15a2.5 2.5 0 0 0 5 0" fill="url(#lbGold)"/></svg>';
    const menu = el('a', 'lb-sq'); menu.href = root.BS_INSTANT.menuUrl; menu.setAttribute('aria-label', 'كل الخيارات'); menu.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M5 12h14M5 17h14" stroke="url(#lbGold)" stroke-width="2.6" stroke-linecap="round"/></svg>';
    top.append(prof, gems, coins, bell, menu);
    card.append(top);

    /* ---------------- screen 1: the lobby, as in the pictures */
    const one = el('section', 'lb-page lb-one');
    const hero = el('div', 'lb-hero');
    hero.style.setProperty('--lb-emblem', emblemSrc ? 'url("' + emblemSrc + '")' : 'none');
    const banner = (side) => { const b = el('span', 'lb-banner lb-banner-' + side); b.setAttribute('aria-hidden', 'true'); return b; };
    const crown = el('div', 'lb-crown-line'); crown.setAttribute('aria-hidden', 'true'); crown.append(el('i'), el('b'), el('i'));
    const h = el('h2', 'lb-title'); h.id = 'ipSheetTitle';
    const leafL = el('span', 'lb-laurel lb-laurel-r'), leafR = el('span', 'lb-laurel lb-laurel-l');
    const LAUREL = '<svg viewBox="0 0 40 70" aria-hidden="true"><path d="M30 68C12 58 6 38 12 6" fill="none" stroke="url(#lbGold)" stroke-width="2.6" stroke-linecap="round"/><g fill="url(#lbGold)"><path d="M23 60c-7 0-12-3-14-7 6 0 11 2 14 7Z"/><path d="M24 59c1-7 4-11 9-13 0 6-3 10-9 13Z"/><path d="M15 49c-7-1-11-5-12-9 6 1 10 4 12 9Z"/><path d="M16 48c2-6 6-10 11-11-1 6-5 10-11 11Z"/><path d="M11 37c-6-2-9-7-9-11 5 2 8 6 9 11Z"/><path d="M12 36c3-6 7-8 12-8-2 5-6 8-12 8Z"/><path d="M10 25c-5-3-7-8-6-12 4 3 6 7 6 12Z"/><path d="M11 24c3-5 7-7 11-6-2 4-6 6-11 6Z"/><path d="M11 13c-3-4-3-8-1-11 3 3 3 7 1 11Z"/></g></svg>';
    leafL.innerHTML = LAUREL; leafR.innerHTML = LAUREL;
    h.append(leafL, el('span', 'lb-title-text', title || 'جاهز؟'), leafR);
    const stage = el('div', 'lb-stage');
    if (emblemSrc) { const pic = el('img', 'ip-cover lb-emblem'); pic.src = emblemSrc; pic.alt = ''; pic.decoding = 'async'; pic.addEventListener('error', () => pic.remove(), { once: true }); stage.append(pic); }
    const plinth = el('span', 'lb-plinth'); plinth.setAttribute('aria-hidden', 'true'); stage.append(plinth);
    const fallbackHero = () => { hero.classList.remove('lb-wide'); hero.append(banner('r'), banner('l'), crown, h, stage); };
    if (wideSrc) {
      hero.classList.add('lb-wide');
      const cover = el('img', 'ip-cover lb-wide-art');
      cover.src = wideSrc; cover.alt = ''; cover.width = 588; cover.height = 240;
      cover.setAttribute('data-v34-cover', ''); cover.decoding = 'async';
      cover.addEventListener('error', () => { cover.remove(); fallbackHero(); }, { once: true });
      hero.append(h, cover);
    } else fallbackHero();
    const heroDetails = el('div', 'lb-cover-details');
    if (about) heroDetails.append(el('p', '', about));
    const tabs = el('nav', 'lb-tabs ip-more-ways'); tabs.setAttribute('aria-label', 'طرق اللعب');
    const friends = el('a', 'lb-tab is-on'); friends.href = partyUrl; friends.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8.5" cy="8" r="3.6" fill="url(#lbGold)"/><path fill="url(#lbGold)" d="M1.8 20.2c0-4 3-6.6 6.7-6.6s6.7 2.6 6.7 6.6c0 .5-.4.8-.9.8H2.7c-.5 0-.9-.3-.9-.8Z"/><circle cx="16.4" cy="7.4" r="3" fill="url(#lbGold)" opacity=".85"/><path fill="url(#lbGold)" opacity=".85" d="M16.3 12.4c3.3 0 5.9 2.3 5.9 5.8 0 .4-.3.7-.7.7h-4.8c0-2.4-.9-4.6-2.6-6 .7-.3 1.4-.5 2.2-.5Z"/></svg><span>العب مع أصدقائك</span>';
    const modes = el('a', 'lb-tab'); modes.href = root.BS_INSTANT.menuUrl; modes.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8Zm8.4 4.9V10.5l-2.3-.5-.6-1.5 1.3-2-2.1-2.1-2 1.3-1.5-.6L12.7 2.8h-3l-.5 2.3-1.5.6-2-1.3-2.1 2.1 1.3 2-.6 1.5-2.3.5v3l2.3.5.6 1.5-1.3 2 2.1 2.1 2-1.3 1.5.6.5 2.3h3l.5-2.3 1.5-.6 2 1.3 2.1-2.1-1.3-2 .6-1.5Z" fill="none" stroke="#dcd3f5" stroke-width="1.7" stroke-linejoin="round"/></svg><span>الأوضاع والأونلاين</span>';
    const playTab = el('button', 'lb-tab is-on lb-play-tab', 'العب'); playTab.type = 'button';
    playTab.setAttribute('aria-current', 'page');
    playTab.addEventListener('click', () => playTab.focus({ preventScroll: true }));
    friends.classList.remove('is-on'); friends.classList.add('lb-friends-link');
    tabs.append(playTab, modes);
    one.append(hero, heroDetails, tabs);
    if (key === 'dice') {
      const collection = el('section', 'lb-dice-collection');
      const collectionHead = el('div', 'lb-dice-head');
      const shop = el('a', '', 'المتجر ›'); shop.href = '/shop?filter=dice';
      collectionHead.append(el('b', '', 'مجموعة النرد'), shop);
      const cards = el('div', 'lb-dice-cards');
      const skins = [['dice-porcelain','البورسلان',5],['dice-crystal','الكريستال',3],['dice-obsidian','الأوبسيديان',6]];
      const previewDice = [];
      for (const [skin,name,value] of skins) {
        const link = el('a','lb-dice-card'); link.href = '/shop?filter=dice';
        const stage = el('span','lb-dice-preview');
        const die = el('span','die'); die.dataset.diceSkin = skin; die.dataset.value = String(value);
        die.setAttribute('aria-hidden','true');
        stage.append(die); link.append(stage,el('b','',name)); cards.append(link);
        previewDice.push([die,skin,value]);
      }
      collection.append(collectionHead,cards); one.append(collection);
      const paintPreviews = () => {
        for (const [die,skin,value] of previewDice) {
          if (!die.isConnected || !root.BS_DICE) continue;
          const materials = root.BS_CAREER_CORE?.COSMETIC_STYLES?.[skin] || {};
          for (const [prop,val] of Object.entries(materials)) die.style.setProperty(prop,val);
          root.BS_DICE.mount(die); root.BS_DICE.set(die,value);
        }
      };
      ready(paintPreviews);
      setTimeout(paintPreviews,0);
    }
    // the main choice as three picture cards: the mode first, then the level, then the opponent
    const fit = ([, list]) => list.length >= 2 && list.length <= 3;
    const pick = (re) => groups.findIndex((g) => re.test(g[0]) && fit(g));
    let main = pick(/^الطور$/); if (main < 0) main = pick(/^(المستوى|الصعوبة)$/); if (main < 0) main = pick(/^الخصم$/); if (main < 0) main = groups.findIndex(fit);
    const rowOf = (g, big) => {
      const [label, list] = groups[g];
      const row = el('div', 'ip-group' + (big ? ' lb-cards' : ' lb-chips')); row.setAttribute('role', 'radiogroup'); row.setAttribute('aria-label', label); row.dataset.group = String(g);
      row.append(el('span', 'ip-label', label));
      const opts = el('div', 'ip-options' + (list.length > 4 ? ' is-many' : ''));
      list.forEach(([text], i) => {
        const b = el('button'); b.type = 'button'; b.setAttribute('role', 'radio');
        if (big) { const art = el('span', 'lb-art'); art.innerHTML = iconFor(label, text, i, list.length); b.append(art, el('span', 'lb-name', text.replace(/\s*⚡\s*/, ''))); } else b.textContent = text;
        b.addEventListener('click', () => { chosen[g] = i; if (list[i][2]?.live) choose(list[i][1], list[i][2]); opts.querySelectorAll('button').forEach((x, j) => { x.classList.toggle('is-on', j === i); x.setAttribute('aria-checked', String(j === i)); }); paintSeats(); paintStake(); });
        b.classList.toggle('is-on', chosen[g] === i); b.setAttribute('aria-checked', String(chosen[g] === i));
        opts.append(b);
      });
      row.append(opts);
      return row;
    };
    const mainPanel = el('section', 'lb-panel');
    mainPanel.classList.add('lb-main-options');
    if (main >= 0) { mainPanel.append(el('b', 'lb-main-label', 'اختر طريقتك'), rowOf(main, true)); one.append(mainPanel); }
    const next = el('button', 'lb-gold lb-next'); next.type = 'button'; next.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5Z" fill="#3a1e04"/></svg><span>' + (game.quick ? 'العب الحين' : 'العب') + '</span>';
    one.append(next);

    /* ---------------- screen 2: «تجمع اللاعبين», the stake and the other choices */
    const two = el('section', 'lb-page lb-two'); two.hidden = true;
    const head = el('div', 'lb-head');
    const back = el('button', 'lb-back'); back.type = 'button'; back.setAttribute('aria-label', 'رجوع للوبي'); back.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="#ffd24f" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const pill = el('div', 'lb-pill'); if (emblemSrc) { const mini = el('img', 'lb-pill-art'); mini.src = emblemSrc; mini.alt = ''; pill.append(mini); } pill.append(el('b', '', title || 'اللعبة'));
    head.append(back, pill);
    two.append(head);
    const rest = groups.map((g, i) => i).filter((i) => i !== main);
    const settings = el('section', 'lb-panel lb-settings');
    const setHead = el('div', 'lb-panel-head'); setHead.append(el('b', '', 'إعدادات المباراة'));
    const how = el('button', 'ip-how-open lb-mini', '📖 شرح اللعبة'); how.type = 'button'; how.setAttribute('aria-haspopup', 'dialog');
    how.addEventListener('click', () => {
      const shade = el('div', 'ip-how'); shade.setAttribute('role', 'dialog'); shade.setAttribute('aria-modal', 'true'); shade.setAttribute('aria-labelledby', 'ipHowTitle');
      const box2 = el('div', 'ip-how-card');
      const h3 = el('h3', '', 'شرح ' + (title || 'اللعبة')); h3.id = 'ipHowTitle'; box2.append(h3);
      if (about) box2.append(el('p', 'ip-how-about', about));
      if (steps.length) { const ol = el('ol'); for (const text of steps) ol.append(el('li', '', text)); box2.append(ol); }
      else box2.append(el('p', 'ip-how-about', 'القواعد كاملة داخل اللعبة من «كل الخيارات».'));
      if (staked) box2.append(el('p', 'ip-how-about lb-how-prize', 'مبلغ اللعب: الأول ياخذ ضعف مبلغه، الثاني يرجع له مبلغه، والثالث 40٪ منه إذا كانوا أربعة أو أكثر.'));
      const ok = el('button', 'ip-how-ok', 'فهمت، يلا نلعب'); ok.type = 'button'; box2.append(ok);
      const shut = () => { shade.remove(); how.focus({ preventScroll: true }); };
      ok.addEventListener('click', shut);
      shade.addEventListener('click', (e) => { if (e.target === shade) shut(); });
      shade.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); shut(); } });
      shade.append(box2); box.append(shade); ok.focus({ preventScroll: true });
    });
    setHead.append(how);
    heroDetails.append(how);
    if (groups.some(([, list]) => list.length > 1)) {
      const dice = el('button', 'ip-random lb-mini', '🎲 عشوائي'); dice.type = 'button'; dice.setAttribute('aria-label', 'اختيار عشوائي للإعدادات');
      dice.addEventListener('click', () => {
        for (const row of card.querySelectorAll('.ip-group')) {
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
    let stake = 0; try { stake = Number(localStorage.getItem(STAKE_KEY)) || 0; } catch { /* private mode */ }
    const stakeRow = el('div', 'ip-group lb-chips lb-stake'); stakeRow.setAttribute('role', 'radiogroup'); stakeRow.setAttribute('aria-label', 'مبلغ اللعب');
    if (staked) {
      stakeRow.append(el('span', 'ip-label', 'مبلغ اللعب'));
      const chips = el('div', 'ip-options lb-stake-chips');
      for (const amount of root.BS_CAREER_CORE?.STAKES || [0, 50, 100, 250, 500, 1000]) {
        const b = el('button'); b.type = 'button'; b.dataset.stake = amount; b.setAttribute('role', 'radio');
        b.innerHTML = amount ? '<i class="lb-dot" aria-hidden="true"></i>' + amount : 'مجاني';
        b.addEventListener('click', () => { stake = amount; try { localStorage.setItem(STAKE_KEY, String(amount)); } catch { /* private mode */ } paintStake(); });
        chips.append(b);
      }
      stakeRow.append(chips); settings.append(stakeRow);
    }
    const prizeNote = el('p', 'lb-prize-note'); settings.append(prizeNote);
    // Reuse the exact controls and handlers: settings precede Play, seats stay on page two.
    if (main >= 0) { mainPanel.append(settings); } else one.insertBefore(settings, next);
    one.insertBefore(friends, next);
    const room = el('section', 'lb-panel lb-room');
    const roomHead = el('div', 'lb-room-head');
    const words = el('div', 'lb-room-words'); words.append(el('h3', '', 'تجمع اللاعبين'));
    const note = el('p', 'lb-room-note'); words.append(note);
    const ring = el('div', 'lb-ring'); ring.innerHTML = '<svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18.5" fill="none" stroke="#2a1858" stroke-width="4.5"/><circle class="lb-ring-arc" cx="22" cy="22" r="18.5" fill="none" stroke="url(#lbGold)" stroke-width="4.5" stroke-linecap="round" pathLength="100" stroke-dasharray="72 100" transform="rotate(-90 22 22)"/></svg><b></b>';
    roomHead.append(words, ring);
    const seatRow = el('div', 'lb-seats');
    room.append(roomHead, seatRow);
    two.append(room);
    const go = el('button', 'ip-play lb-gold lb-go'); go.type = 'button';
    two.append(go);

    /* the bottom — help and the lounge, and the way out (or back) */
    const bottom = el('div', 'lb-bottom');
    const exit = el('a', 'lb-exit'); exit.href = '/'; exit.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M14 8l4 4-4 4M18 12H9" fill="none" stroke="#ffd24f" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>خروج</span>';
    const helpBtn = el('button', 'lb-round'); helpBtn.type = 'button'; helpBtn.setAttribute('aria-label', 'شرح اللعبة'); helpBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="url(#lbGold)"/><path d="M9.4 9.3a2.7 2.7 0 1 1 3.9 2.4c-.8.4-1.3 1-1.3 1.9v.6" fill="none" stroke="#5a2c02" stroke-width="2" stroke-linecap="round" transform="matrix(-1 0 0 1 24 0)"/><circle cx="12" cy="17.2" r="1.3" fill="#5a2c02"/></svg>'; helpBtn.addEventListener('click', () => how.click());
    const chat = el('a', 'lb-round'); chat.href = '/social#lounge'; chat.dataset.loungeOpen = ''; chat.setAttribute('aria-label', 'الساحة'); chat.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5Z" fill="none" stroke="#efe7ff" stroke-width="1.8" stroke-linejoin="round"/><circle cx="8.5" cy="9.5" r="1.2" fill="#efe7ff"/><circle cx="12" cy="9.5" r="1.2" fill="#efe7ff"/><circle cx="15.5" cy="9.5" r="1.2" fill="#efe7ff"/></svg>';
    chat.classList.add('lb-lounge-labelled'); chat.append(el('span', '', 'الساحة'));
    bottom.append(exit, el('span', 'lb-gap'), chat, helpBtn);
    card.append(one, two, bottom);
    const close = el('a', 'ip-close'); close.href = '/'; close.setAttribute('aria-label', 'رجوع للرئيسية'); close.textContent = '✕';
    box.append(card, close);
    const defs = doc.createElementNS('http://www.w3.org/2000/svg', 'svg'); defs.setAttribute('class', 'lb-defs'); defs.setAttribute('aria-hidden', 'true');
    defs.innerHTML = '<defs><linearGradient id="lbGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0a8"/><stop offset=".55" stop-color="#ffc93a"/><stop offset="1" stop-color="#d48a12"/></linearGradient></defs>';
    box.append(defs);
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
    const seatsNow = () => { for (const [g, [label, list]] of groups.entries()) if (PLAYER_LABELS.test(label)) { const n = parseInt(list[chosen[g]]?.[0], 10); if (n >= 2) return Math.min(8, n); } return 2; };
    function paintMe() {
      const w = stakeApi?.me?.() || who;
      nm.textContent = w.name; lv.innerHTML = 'المستوى <em>' + Number(w.level || 1) + '</em>';
      gems.querySelector('b').textContent = Number(w.gems || 0).toLocaleString('en-US');
      coins.querySelector('b').textContent = Number(w.coins || 0).toLocaleString('en-US');
      if (stakeApi && faceBox.dataset.src !== w.face + '|' + w.frame) { faceBox.dataset.src = w.face + '|' + w.frame; stakeApi.avatar(faceBox, w); }
    }
    function paintSeats() {
      const n = seatsNow(), pass = hotseat(), w = stakeApi?.me?.() || who;
      ring.querySelector('b').textContent = String(n);
      note.textContent = pass ? 'جوال واحد: مرّروا الجوال لصاحب الدور.' : 'تبدأ بعد العد وتكتمل المقاعد بمنافسين متنوعي المستوى.';
      const shown = Math.min(n, 4);
      seatRow.replaceChildren(); seatRow.style.setProperty('--seats', String(shown));
      for (let i = 0; i < shown; i++) {
        const seat = el(i === 0 ? 'div' : 'a', 'lb-seat' + (i === 0 ? ' is-me' : ''));
        if (i === 0) { const f = el('span', 'lb-seat-face'); stakeApi?.avatar?.(f, w); const badge = el('i', 'lb-seat-crown'); badge.setAttribute('aria-hidden', 'true'); seat.append(f, badge, el('b', '', w.name)); }
        else {
          seat.href = partyUrl; seat.setAttribute('aria-label', 'ادعُ صديق لهذا المقعد');
          seat.append(el('span', 'lb-seat-add'), el('b', '', pass ? 'لاعب ' + (i + 1) : 'مقعد فارغ'));
          if (i === shown - 1 && n > shown) seat.append(el('em', 'lb-more', '+' + (n - shown)));
        }
        seatRow.append(seat);
      }
    }
    function paintStake() {
      const pass = hotseat(), w = stakeApi?.me?.() || who, n = seatsNow();
      if (staked) {
        stakeRow.hidden = pass;
        if (stake > w.coins) stake = 0;
        for (const b of stakeRow.querySelectorAll('button')) { const a = Number(b.dataset.stake); b.disabled = a > 0 && a > w.coins; const on = a === stake; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', String(on)); }
      }
      const amount = staked && !pass ? stake : 0, prizes = amount ? stakeApi.prizes(amount, n) : [];
      prizeNote.hidden = !amount;
      if (amount) prizeNote.innerHTML = 'الجوائز: ' + prizes.map((p, i) => '<span>' + ['الأول', 'الثاني', 'الثالث'][i] + ' <b>' + p + '</b></span>').join(' · ');
      settings.hidden = !rest.length && !(staked && !pass) && !groups.some(([, list]) => list.length > 1);
      go.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5Z" fill="#3a1e04"/></svg><span>ابدأ</span>' + (amount ? '<small class="lb-go-prize"><i class="lb-dot" aria-hidden="true"></i>' + amount + '</small>' : '');
    }
    paintMe(); paintSeats(); paintStake();
    root.addEventListener('bs-career-change', () => { paintMe(); paintStake(); });

    /* moving between the two screens */
    const showTwo = (on) => {
      one.hidden = on; two.hidden = !on; box.classList.toggle('is-two', on);
      exit.querySelector('span').textContent = on ? 'رجوع' : 'خروج';
      exit.setAttribute('href', on ? '#' : '/');
      box.scrollTop = 0;
    };
    next.addEventListener('click', () => { if (game.quick) begin(); });
    next.addEventListener('click', () => showTwo(true));
    back.addEventListener('click', () => showTwo(false));
    exit.addEventListener('click', (e) => { if (box.classList.contains('is-two') && !go.disabled) { e.preventDefault(); showTwo(false); } });

    let counting = false;
    async function begin() {
      if (go.disabled || counting) return;
      const memory = {}; groups.forEach(([label, list], g) => { memory[label] = list[chosen[g]][0]; }); save(memory);
      const amount = staked && !hotseat() ? stake : 0;
      counting = true; go.disabled = true; back.disabled = true; box.classList.add('is-busy');
      try { await stakeApi?.open?.({ key, title, stake: amount, seats: seatsNow() }); }
      catch (error) { counting = false; go.disabled = false; back.disabled = false; box.classList.remove('is-busy'); paintMe(); paintStake(); root.BS_PLATFORM?.toast?.(error?.message || 'ما قدرنا نحجز المبلغ'); return; }
      paintMe();
      // Quick online games already have a live server countdown and real seats.
      // Skip the simulated pre-count; show the styled native waiting room instead.
      if (game.quick) {
        await loaded;
        html.classList.remove('ip-asking'); clearTimeout(safety);
        safety = setTimeout(() => { box.remove(); show(); }, 6500);
        await start(chosen); box.remove(); return;
      }
      const seats = [...seatRow.querySelectorAll('.lb-seat:not(.is-me)')], still = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } })();
      const arc = ring.querySelector('.lb-ring-arc'), num = ring.querySelector('b'), total = still ? 1 : 3;
      ring.classList.add('is-counting');
      for (let t = total; t > 0; t--) {
        num.textContent = String(t); arc.style.strokeDasharray = (t / total) * 100 + ' 100';
        const ready = seats[total - t]; if (ready && !hotseat()) { ready.classList.add('is-ready'); ready.querySelector('b').textContent = 'منافس جاهز'; }
        go.querySelector('span').textContent = 'نجمع اللاعبين… ' + t;
        await wait(still ? 200 : 650);
      }
      for (const s of seats) if (!hotseat()) { s.classList.add('is-ready'); s.querySelector('b').textContent = 'منافس جاهز'; }
      num.textContent = '✓'; arc.style.strokeDasharray = '0 100'; go.querySelector('span').textContent = 'نجهّز اللعبة…';
      await loaded;
      html.classList.remove('ip-asking'); clearTimeout(safety); safety = setTimeout(() => { box.remove(); show(); }, 6500);
      await start(chosen); box.remove();
    }
    go.addEventListener('click', begin);
    doc.body.append(box);
    html.classList.add('ip-asking');
    clearTimeout(safety);
    box.addEventListener('keydown', (event) => {
      if (event.key === 'Tab') {
        const items = [...box.querySelectorAll('button:enabled, a[href]')].filter((n) => n.offsetParent);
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
    box.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !go.disabled) { if (box.classList.contains('is-two')) showTwo(false); else loc.href = '/'; } });
    // «العب مرة أخرى» from the results: the same choices, straight into the count
    if (stakeApi?.again?.()) { showTwo(true); setTimeout(begin, 350); }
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
