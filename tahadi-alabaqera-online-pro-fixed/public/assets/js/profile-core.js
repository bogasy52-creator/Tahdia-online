/* Shared, deterministic progression and cosmetic catalogue. */
(function(root){
  'use strict';
  // 33.59.0: the shop's price ladder. Everyday pieces cost a day or two of play, rarer ones a week,
  // legendary ones a few weeks; royal entrances and the collector pieces stay above them all.
  // Rarity was set from the old prices and does not move. basePrice keeps the daily-offer calendar stable.
  const PRICE_LADDER=Object.freeze({"frame-emerald":1500,"frame-gold":2000,"frame-neon":2400,"frame-glacier":2800,"frame-sandstone":3200,"frame-pearl":3600,"frame-dune":4000,"frame-burgundy":4500,"frame-wingjade":5500,"frame-diamond":6500,"frame-flame":7500,"frame-crown":8500,"character-cat":750,"character-robot":1000,"character-princess":1400,"character-fairy":1700,"character-racer":1200,"character-diver":1300,"character-viking":1500,"character-gladiator":1600,"pawn-onyx":850,"dice-midnight":700,"dice-copper":1000,"board-ocean":800,"board-sand":800,"table-slate":1100,"table-emerald":1200,"snake-aurora":1400,"snake-ice":1600,"pawn-amethyst":1500,"dice-aurora":1600,"board-twilight":1700,"table-midnight":1700,"snake-toxic":1900,"dice-nebula":1700,"board-cyber":2000,"deck-four":1000,"deck-night":1400,"deck-emerald":1700,"pawn-orb":1700,"trail-comet":850,"trail-plasma":1600,"victory-aurora":1300,"title-collector":1100,"dice-porcelain":1300,"stage-aurora":1300,"stage-oasis":1500,"stage-solar":1700,"pawn-rook":1100,"pawn-orbit":1700,"pawn-lance":1500,"dice-smoke":1500,"dice-oxblood":1700,"table-gallery":1300,"table-nocturne":1900,"table-majlis":1700,"jboard-emerald":1900,"trail-meteor":1100,"trail-echo":1500,"victory-nova":1700,"victory-bloom":1700,"title-tactician":850,"title-virtuoso":1900,"striker-ruby":1000,"striker-ocean":1200,"striker-gold":1900,"cue-ebony":1100,"cue-desert":1400,"cue-neon":1900,"ludo-crystal":1100,"ludo-gold":1700,"blocks-neon":950,"blocks-candy":1500,"move-tribute-coffee":750,"move-tribute-tissue":900,"move-live-laugh":1300,"move-slow-motion":1100,"move-peekaboo":1200,"move-crocodile-tears":1200,"emote-clock":1100,"emote-wheeze":850,"emote-smirk":1000,"emote-troll":1200,"emote-sus":850,"emote-sleepy":850,"emote-evilgrin":1300,"move-wave":1000,"move-salute":1300,"emote-cool":800,"emote-cry":800,"emote-shh":850,"emote-freeze":950,"emote-dice":950,"emote-mind":1000,"emote-devil":1200,"emote-snake":1200,"emote-pointlaugh":950,"emote-fume":850,"emote-explode":1100,"move-hit-water":850,"move-hit-snow":950,"move-hit-cake":1100,"move-hit-roses":1200,"phrase-pro":800,"phrase-focus":800,"phrase-wait":850,"phrase-next":850,"phrase-trap":950,"phrase-shock":950,"phrase-nomercy":1100,"move-snow":1000,"move-hearts":1100,"move-roses":1300,"phrase-desk-spectator":800,"phrase-desk-alarm":850,"phrase-desk-parking":800,"phrase-desk-taxi":850,"phrase-desk-lucky":800,"phrase-desk-shortcut":850,"phrase-desk-key":800,"phrase-desk-landlord":850,"phrase-desk-signed":800,"phrase-desk-sugar":850,"phrase-desk-podcast":800,"phrase-desk-like":850,"character-astronaut":4500,"character-cyber":5000,"character-samurai":5750,"snake-gold":4750,"pawn-gold":5000,"dice-gold":5000,"board-royal":5250,"table-royal":5500,"snake-plasma":5750,"dice-ruby":4500,"board-lava":4750,"board-galaxy":5000,"deck-royal":5250,"table-cyber":4500,"pawn-prism":5750,"pawn-crown":5250,"victory-royal":4500,"title-champion":4750,"dice-crystal":4750,"dice-obsidian":5000,"pawn-lotus":4500,"pawn-monolith":5500,"dice-milled":4750,"table-botanic":4500,"jboard-gold":6000,"jboard-marble":4750,"jboard-carbon":4500,"jboard-royal":6750,"jboard-majlis":5250,"victory-orbit":4750,"striker-galaxy":5000,"striker-falcon":6250,"cue-dragon":5500,"cue-royal":7000,"ludo-onyx":5000,"blocks-gold":4750,"move-tribute-royce":6000,"move-tribute-crown":5000,"move-tribute-palace":7500,"move-mic-drop":4750,"emote-crown":4750,"emote-diamond":5000,"phrase-genius":4750,"move-goldrain":5000,"move-crown":5750,"dice-eclipse":7000,"dice-tide":5250,"dice-sakura":5750,"dice-forge":7500,"dice-astral":8000,"dice-arabesque":6250,"pawn-jade":450,"title-fazaa":200,"title-quick":300,"title-puzzles":350,"trail-ripple":600,"move-tribute-rose":450,"phrase-falk":250,"phrase-yaeen":300,"phrase-nashmi":400,"phrase-again":450,"phrase-rent":250,"phrase-bargain":300,"phrase-stairs":400,"phrase-watchsnake":450,"phrase-returnsix":250,"phrase-coffee":300,"phrase-backagain":400,"phrase-honor":450,"phrase-club-1":350,"phrase-club-2":400,"phrase-club-3":400,"phrase-club-4":450,"phrase-club-5":500,"phrase-club-6":550,"phrase-nice-try":450,"phrase-where":550,"phrase-back":550,"emote-please":550,"phrase-lucky":450,"phrase-help":450,"phrase-mine":550,"phrase-desk-wifi":450,"phrase-desk-practice":550,"phrase-desk-receipt":450,"phrase-desk-mirror":550,"phrase-desk-ticket":450,"phrase-desk-sixcase":550,"phrase-desk-auction":450,"phrase-desk-installments":550,"phrase-desk-stairsdown":450,"phrase-desk-slide":550,"phrase-desk-cinema":450,"phrase-desk-snowday":550,"move-tribute-falcon":2900,"move-tomato":2300,"move-slow-clap":2200,"move-cup-parade":2900,"move-popcorn":2600,"emote-silence":2900,"emote-hotroll":2600,"move-laugh-roll":2300,"move-spotlight":2700,"emote-genius":2300,"emote-rocket":2400,"move-hit-punch":2200,"phrase-round":2200,"phrase-congrats":2200,"move-lightning":2300,"move-quake":2300,"move-fireworks":2700,"move-rocket":2900,"move-desk-review":2600,"move-desk-tissue":2300,"move-desk-mark":2800,"move-desk-exit":2700,"move-desk-popcorn":2200,"move-desk-delay":2400,"dice-wind":2900,"dice-fire":3500,"dice-water":3200,"dice-thunder":3800,"dice-earth":2900,"dice-shadow":4000,"dice-light":4000,"dice-glacier":3300,"dice-sandstone":3600,"dice-malachite":3500,"dice-pomegranate":3500,"dice-pearl":3300,"dice-dune":3300,"emote-wrath":6000,"emote-mate":9000,"emote-throne":12000});
  const RP=list=>Object.freeze(list.map(i=>PRICE_LADDER[i.id]!=null&&PRICE_LADDER[i.id]!==i.price?Object.freeze({...i,price:PRICE_LADDER[i.id],basePrice:i.price}):i));
  const RETIRED=new Set(['pawn-onyx','dice-midnight','dice-copper','dice-aurora','board-ocean','board-sand','board-twilight','table-slate','table-emerald','table-midnight','title-collector','title-champion']);
  const LEGACY_CATALOG=Object.freeze([
    // 32.0.0: the characters are heroes in helmets and masks, rendered in 3D.
    // The ids stay, so everything already bought keeps working.
    {id:'character-fox',type:'character',name:'الملثّم',description:'شماغ أحمر وعقال أسود وبشت بحواف ذهبية. شخصية البداية المجانية.',price:0,color:'#c0303a',asset:'desert'},
    {id:'character-cat',type:'character',name:'النينجا',description:'قناع قماشي وعصابة حمراء وسيف على الكتف.',price:150,color:'#3b4256',asset:'ninja'},
    {id:'character-robot',type:'character',name:'الروبوت',description:'خوذة معدنية بشاشة عيون مضيئة وهوائي.',price:220,color:'#4dd9ff',asset:'robot'},
    {id:'character-princess',type:'character',name:'الفارس',description:'خوذة فولاذية بشق للرؤية وريشة حمراء وحواف ذهبية.',price:300,color:'#9aa3ad',asset:'knight'},
    {id:'character-fairy',type:'character',name:'الصقر الذهبي',description:'خوذة على هيئة صقر بمنقار وأجنحة وعيون متوهجة.',price:380,color:'#e8b04a',asset:'falcon'},
    {id:'character-astronaut',type:'character',name:'رائد الفضاء',description:'خوذة فضاء بزجاج ذهبي عاكس وبدلة بيضاء.',price:450,color:'#e9edf2',asset:'astronaut'},
    {id:'character-racer',type:'character',name:'المتسابق',description:'خوذة سباق حمراء بخطوط بيضاء وزجاج داكن.',price:260,color:'#e23a2c',asset:'racer'},
    {id:'character-diver',type:'character',name:'الغوّاص',description:'خوذة غوص نحاسية بنوافذ زجاجية ومسامير.',price:280,color:'#c98a3a',asset:'diver'},
    {id:'character-viking',type:'character',name:'الفايكنج',description:'خوذة بقرنين ولحية مضفورة وفرو على الكتفين.',price:320,color:'#b9c2cc',asset:'viking'},
    {id:'character-gladiator',type:'character',name:'المصارع',description:'خوذة برونزية بشبكة للوجه وريشة حمراء ودرع كتف.',price:340,color:'#b8794a',asset:'gladiator'},
    {id:'character-cyber',type:'character',name:'سايبر',description:'خوذة سوداء لامعة بخطوط نيون زرقاء ووردية.',price:520,color:'#21e6ff',asset:'cyber'},
    {id:'character-samurai',type:'character',name:'الساموراي',description:'خوذة مطلية بالأسود يعلوها هلال ذهبي، مع قناع ودروع كتف.',price:600,color:'#d9b25a',asset:'samurai'},
    {id:'pawn-classic',type:'pawn',name:'الحجر الكلاسيكي',description:'حجر لامع بلون اللاعب، بطوق فضي وقاعدة مدرّجة.',price:0,color:'#e8e5db'},
    {id:'pawn-jade',type:'pawn',name:'حجر اليشم',description:'أخضر هادئ بلمسة حجرية.',price:120,color:'#55ba98'},
    {id:'pawn-onyx',type:'pawn',name:'حجر الأونيكس',description:'أسود مصقول بحافة ذهبية.',price:180,color:'#28313e'},
    {id:'dice-ivory',type:'dice',name:'نرد العاج',description:'نقاط واضحة وحركة قصيرة.',price:0,color:'#f6f0e4'},
    {id:'dice-midnight',type:'dice',name:'نرد منتصف الليل',description:'لون داكن ونقاط عاجية.',price:140,color:'#202c40'},
    {id:'dice-copper',type:'dice',name:'نرد النحاس',description:'نحاس مطفي ونقاط داكنة.',price:220,color:'#ce9564'},
    {id:'board-forest',type:'board',name:'لوحة النيون',description:'خانات كحلية هادئة متبادلة، وإطار معدني مع ثعابين مفصّلة وسلالم نيون رفيعة. اللوحة المجانية.',price:0,color:'#21434e'},
    {id:'board-ocean',type:'board',name:'لوحة المحيط',description:'درجات زرقاء هادئة.',price:160,color:'#173f61'},
    {id:'board-sand',type:'board',name:'لوحة الرمال',description:'ألوان رملية دافئة.',price:160,color:'#62492c'},
    {id:'table-walnut',type:'table',name:'طاولة الجوز',description:'ديوانية البلوت: جوز وسدو أحمر وجوخ أخضر.',price:0,color:'#5b3928'},
    {id:'table-slate',type:'table',name:'طاولة الأردواز',description:'سطح داكن وحواف معدنية.',price:240,color:'#344454'},
    {id:'table-emerald',type:'table',name:'طاولة الزمرد',description:'سطح أخضر بإطار جوزي.',price:260,color:'#184c3b'},
    {id:'snake-wild',type:'snake',name:'وحوش النيون',description:'ثعابين معدنية متنوعة تتحرك وتتفاعل مع الأحجار.',price:0,color:'#77b38a'},
    {id:'snake-aurora',type:'snake',name:'الأفعى الشفقية',description:'جسم بنفسجي وأصداف مضيئة على لوحة الثعبان.',price:300,color:'#b9a2f2'},
    {id:'snake-gold',type:'snake',name:'أفعى الشمس',description:'ثعابين ذهبية بلمعة دافئة.',price:480,color:'#eec56d'},
    {id:'snake-ice',type:'snake',name:'الأفعى الجليدية',description:'جسم أزرق وعيون بلون الثلج.',price:350,color:'#8ed5ed'},
    {id:'pawn-amethyst',type:'pawn',name:'حجر الجمشت',description:'حواف بنفسجية ولمعة بلورية للأحجار.',price:320,color:'#bca5fb'},
    {id:'pawn-gold',type:'pawn',name:'الحجر الملكي',description:'إطار ذهبي للأحجار في الألعاب الثلاث.',price:500,color:'#e5be73'},
    {id:'dice-aurora',type:'dice',name:'نرد الشفق',description:'نرد بنفسجي بأوجه ونقاط واضحة.',price:340,color:'#b6a0ee'},
    {id:'dice-gold',type:'dice',name:'نرد الملك',description:'ذهب عميق ونقاط سوداء مصقولة.',price:520,color:'#e3b65e'},
    {id:'board-twilight',type:'board',name:'لوحة الغسق',description:'خانات بنفسجية وإطار داكن.',price:360,color:'#68608e'},
    {id:'board-royal',type:'board',name:'لوحة القصر',description:'رخام أسود بعروق ذهبية على فواصل من الذهب، بإطار ملكي وسلالم ذهبية.',price:550,color:'#c8a159'},
    {id:'table-midnight',type:'table',name:'طاولة منتصف الليل',description:'طاولة جاكارو داكنة بأمان واضح.',price:380,color:'#1f273d'},
    {id:'table-royal',type:'table',name:'طاولة القصر',description:'طاولة بلوت بإطار ذهب ومخمل بنفسجي مزخرف.',price:580,color:'#4a3659'},
    {id:'snake-toxic',type:'snake',name:'أفاعي الزمرد الكهربائي',description:'دروع خضراء لامعة وعيون نيون مع حركة الافتراس الكاملة.',price:420,color:'#8aef48'},
    {id:'snake-plasma',type:'snake',name:'أفاعي البلازما',description:'ألوان سماوية وبنفسجية متدرجة بين الثعابين.',price:600,color:'#ca73ff'},
    {id:'dice-nebula',type:'dice',name:'نرد السديم',description:'أوجه زرقاء معدنية ونقاط عاجية كبيرة.',price:380,color:'#245797'},
    {id:'dice-ruby',type:'dice',name:'نرد الياقوت',description:'ياقوت أحمر مصقول ونقاط مضيئة.',price:460,color:'#a32f50'},
    {id:'board-cyber',type:'board',name:'حلبة المفاعل',description:'لوحة ليلية بخانات داكنة وإطار نيون أزرق.',price:440,color:'#32ceef'},
    {id:'board-lava',type:'board',name:'لوحة البركان',description:'بازلت داكن فوق شقوق تتوهج بالحمم، وسلالم من جمر.',price:480,color:'#ff6a1f'},
    {id:'board-galaxy',type:'board',name:'لوحة المجرّة',description:'خانات ليلية مرصّعة بالنجوم تحت سديم بنفسجي، وسلالم من ضوء.',price:520,color:'#8f7cf0'},
    // 32.0.0: playing cards for the Baloot table (face and back)
    {id:'deck-classic',type:'deck',name:'كلاسيك العباقرة',description:'ورق عاجي بصور ملكية مرسومة وظهر بنقش السدو الأحمر. الورق المجاني.',price:0,color:'#c4253a'},
    {id:'deck-four',type:'deck',name:'أربعة ألوان',description:'لكل شكل لونه: أحمر وأسود وأزرق وأخضر، فتقرأ يدك أسرع.',price:220,color:'#1f6fd6'},
    {id:'deck-night',type:'deck',name:'ليل المجلس',description:'وجه كحلي برموز فاتحة وظهر ليلي بزخرفة ذهبية.',price:300,color:'#3c4b70'},
    {id:'deck-emerald',type:'deck',name:'الزمرد',description:'ورق عاجي بصور ملكية خضراء وظهر زمردي.',price:360,color:'#178a6a'},
    {id:'deck-royal',type:'deck',name:'الذهب الأسود',description:'ورق أسود برموز ووجوه ذهبية لامعة وظهر ملكي.',price:560,color:'#e3b450'},
    {id:'table-cyber',type:'table',name:'طاولة المفاعل',description:'جاكارو بسطح أزرق معدني وأحجار واضحة.',price:460,color:'#4c91db'},
    {id:'pawn-prism',type:'pawn',name:'كريستال الطيف',description:'لمعة طيفية تتحرك بهدوء حول الحجر.',price:600,color:'#b7f8ff'},
    {id:'pawn-orb',type:'pawn',name:'كرة المفاعل',description:'كرة كريستال سماوية معلّقة في مخالب معدنية على قاعدة مضيئة.',price:360,color:'#56e5ec'},
    {id:'pawn-crown',type:'pawn',name:'تاج الجمشت',description:'تاج من بلورات الجمشت في إطار ذهبي وقاعدة معدنية.',price:540,color:'#cf89f5'},
    {id:'trail-none',type:'trail',name:'أثر الحركة الأصلي',description:'ومضة اللوحة الأصلية أثناء انتقال الحجر.',price:0,color:'#33baff'},
    {id:'trail-comet',type:'trail',name:'ذيل المذنب',description:'أثر سماوي مضيء تحت الحجر أثناء الحركة.',price:180,color:'#4ce6ff'},
    {id:'trail-plasma',type:'trail',name:'أثر البلازما',description:'وهج بنفسجي ووردي يرافق الحركة على اللوحة.',price:350,color:'#eb79ff'},
    {id:'victory-classic',type:'victory',name:'احتفال الفوز الأصلي',description:'قصاصات ملونة عند انتهاء الجولة بالفوز.',price:0,color:'#bdaaf4'},
    {id:'victory-aurora',type:'victory',name:'شلال الشفق',description:'شرائط سماوية وبنفسجية في شاشة الفوز.',price:280,color:'#94d9ff'},
    {id:'victory-royal',type:'victory',name:'نجوم التتويج',description:'نجوم ذهبية واحتفال ملكي عند فوزك.',price:450,color:'#f4d88e'},
    {id:'title-fazaa',type:'title',name:'راعي الفزعة',description:'لقب فيروزي يظهر مع اسمك في النادي.',price:50,color:'#72e7d4'},
    {id:'title-quick',type:'title',name:'سريع البديهة',description:'لقب بلون العنبر بجانب اسمك.',price:75,color:'#ffca79'},
    {id:'title-puzzles',type:'title',name:'عاشق الألغاز',description:'لقب بنفسجي يميّز بطاقتك في النادي.',price:90,color:'#dea2ff'},
    {id:'title-player',type:'title',name:'لاعب الحلبة',description:'لقبك الأصلي بجانب ملفك وفي شاشة الفوز.',price:0,color:'#a8c6df'},
    {id:'title-collector',type:'title',name:'جامع الكنوز',description:'لقب بلون الزمرد لمقتنياتك المميزة.',price:240,color:'#78dbb7'},
    {id:'title-champion',type:'title',name:'بطل الحلبة',description:'لقب ذهبي يظهر بجانب ملفك وفي شاشة الفوز.',price:480,color:'#f4cd7a'},
    {id:'title-festival',type:'title',name:'نجم الموسم',description:'تخطّ 1500 نقطة في شهر واحد واستلم لقبك من صفحة الموسم.',price:0,color:'#85f4d0',source:'season'},
    {id:'title-podium',type:'title',name:'بطل المنصة',description:'لأصحاب المراكز الثلاثة الأولى في الشهر السابق.',price:0,color:'#ffd480',source:'season'},
    {id:'title-legend',type:'title',name:'أسطورة النيون',description:'لقب حصري يُفتح بإنجاز 50 جولة.',price:0,color:'#c79aff',source:'achievement',objective:'fifty-games'},
    {id:'title-starfinder',type:'title',name:'صائد النجوم',description:'لقب حصري لرحلة النجوم. اجمع 30 نجمة من المراحل لفتحه.',price:0,color:'#efd29b',source:'journey',unlockStars:30},
    {id:'title-pathmaster',type:'title',name:'سيّد المسارات',description:'لقب إنجاز حصري. اجمع 120 نجمة من مراحل المغامرة.',price:0,color:'#a5dfca',source:'journey',unlockStars:120},
    {id:'title-manager',type:'title',name:'المدير',description:'هوية المدير الموثّقة لحساب bosrag.',price:0,color:'#f2ce87',source:'owner'},
    {id:'dice-porcelain',type:'dice',design:'porcelain',name:'نرد البورسلان',description:'سيراميك عاجي بحواف ذهبية ونقاط محفورة. أناقة الطاولة الأصلية.',price:280,color:'#eee8d9'},
    {id:'dice-crystal',type:'dice',design:'crystal',name:'نرد الكريستال',description:'حواف مشطوفة ونقاط ماسية مضيئة داخل زجاج زمردي.',price:480,color:'#3da99a'},
    {id:'dice-obsidian',type:'dice',design:'obsidian',name:'نرد الأوبسيديان',description:'حجر أسود مصقول، زوايا نحاسية ونقاط ذهبية مربّعة.',price:520,color:'#17212b'},
    {id:'snake-sovereign',type:'snake',name:'سيّد الحلبة',description:'خاص بالمدير: حراشف زمردية بنقوش ذهبية، رأس متوّج بعيون زمردية، وهالة ذهبية تتنفّس حوله مع شرر. المظهر لا يغيّر قوة اللعب.',price:0,color:'#e7c376',source:'owner'}
  ].map(i=>Object.freeze({...i,retired:RETIRED.has(i.id),rarity:i.source?'exclusive':i.price>=450?'legendary':i.price>=140?'rare':'common'})));
  // The previous catalogue remains readable for existing purchases and older
  // game clients. The new storefront exposes COLLECTION only.
  const COLLECTION=Object.freeze([
    {id:'stage-club',type:'stage',name:'هوية النادي',subtitle:'كحلي ولمسات نعناع',design:'club',price:0,color:'#78d6bf'},
    {id:'stage-aurora',type:'stage',name:'هوية الشفق',subtitle:'بنفسجي وسماوي',design:'aurora',price:280,color:'#bda0f4'},
    {id:'stage-oasis',type:'stage',name:'هوية الواحة',subtitle:'زمرد ونحاس',design:'oasis',price:320,color:'#7ed6ac'},
    {id:'stage-solar',type:'stage',name:'هوية الشمس',subtitle:'أسود وذهب دافئ',design:'solar',price:380,color:'#e7bd78'},

    {id:'pawn-atlas',type:'pawn',name:'أطلس',subtitle:'تيتانيوم مصقول',design:'spire',price:0,color:'#a5b5bb',collection:'atelier-30'},
    // 33.0.0: your hero walks the snakes & ladders board instead of a stone
    {id:'pawn-character',type:'pawn',name:'شخصيتي',subtitle:'شخصيتك المفعّلة',design:'character',price:0,color:'#d9b45a',collection:'atelier-30'},
    {id:'pawn-rook',type:'pawn',name:'الحصن',subtitle:'هندسة معمارية',design:'rook',price:240,color:'#cc9d68',collection:'atelier-30'},
    {id:'pawn-orbit',type:'pawn',name:'المدار',subtitle:'نواة داخل حلقة',design:'orbit',price:380,color:'#d4ad68',collection:'atelier-30'},
    {id:'pawn-lance',type:'pawn',name:'الرمح',subtitle:'كربون ومعدن',design:'lance',price:320,color:'#7e969c',collection:'atelier-30'},
    {id:'pawn-lotus',type:'pawn',name:'اللوتس',subtitle:'زجاج منحوت',design:'lotus',price:460,color:'#e49f9e',collection:'atelier-30'},
    {id:'pawn-monolith',type:'pawn',name:'المونوليث',subtitle:'بلورة هندسية',design:'monolith',price:580,color:'#b4d8ce',collection:'atelier-30'},
    {id:'dice-studio',type:'dice',name:'ستوديو',subtitle:'بورسلان ونقاط حبرية',design:'porcelain',price:0,color:'#eee8da',collection:'atelier-30'},
    {id:'dice-smoke',type:'dice',name:'الدخان',subtitle:'زجاج داكن وحواف معدنية',design:'smoke',price:320,color:'#59646b',collection:'atelier-30'},
    {id:'dice-oxblood',type:'dice',name:'العقيق',subtitle:'راتنج خمري عميق',design:'resin',price:380,color:'#8f3543',collection:'atelier-30'},
    {id:'dice-milled',type:'dice',name:'المشغول',subtitle:'ألمنيوم مشطوف',design:'milled',price:480,color:'#9ba9ae',collection:'atelier-30'},
    {id:'table-club',type:'table',name:'النادي',subtitle:'جوز داكن وتطعيم نحاسي',design:'walnut',price:0,color:'#9f7550',collection:'atelier-30'},
    {id:'table-gallery',type:'table',name:'المعرض',subtitle:'عاج وحبر فحمي',design:'ivory',price:280,color:'#d5cbb7',collection:'atelier-30'},
    {id:'table-nocturne',type:'table',name:'نوكترن',subtitle:'كربون ومسارات مضيئة',design:'carbon',price:420,color:'#657b85',collection:'atelier-30'},
    {id:'table-botanic',type:'table',name:'الحديقة',subtitle:'يشم وتطعيم نباتي',design:'jade',price:460,color:'#5eaa91',collection:'atelier-30'},
    {id:'table-majlis',type:'table',name:'المجلس',subtitle:'سدو أحمر ودلّة نحاس',design:'majlis',price:380,color:'#8e1526'},
    // 33.7.0: the Jackaroo boards — one board (the cross of the picture), dressed seven ways
    {id:'jboard-neon',type:'jboard',name:'لوحة النيون',subtitle:'كحلي وإطار نيون أزرق',design:'neon',price:0,color:'#1d3378'},
    {id:'jboard-gold',type:'jboard',name:'لوحة الذهب',subtitle:'جوخ أسود وإطار ذهب وشعار الجاكارو',design:'gold',price:650,color:'#c9a24f'},
    {id:'jboard-emerald',type:'jboard',name:'لوحة الزمرد',subtitle:'جوخ أخضر وإطار جوز ونحاس',design:'emerald',price:420,color:'#226a4a'},
    {id:'jboard-marble',type:'jboard',name:'لوحة الرخام',subtitle:'رخام أبيض وخطوط ذهب',design:'marble',price:480,color:'#e8e2d6'},
    {id:'jboard-carbon',type:'jboard',name:'لوحة الكربون',subtitle:'كربون وإطار نيون سماوي',design:'carbon',price:450,color:'#16222e'},
    {id:'jboard-royal',type:'jboard',name:'لوحة القصر',subtitle:'مخمل بنفسجي وإطار ذهب',design:'royal',price:750,color:'#3e2263'},
    {id:'jboard-majlis',type:'jboard',name:'لوحة المجلس',subtitle:'سدو أحمر وإطار خشب',design:'majlis',price:550,color:'#741c29'},
    {id:'trail-pencil',type:'trail',name:'خط الضوء',subtitle:'مسار رفيع وهادئ',design:'line',price:0,color:'#e5d6b8',collection:'atelier-30'},
    {id:'trail-ripple',type:'trail',name:'تموّج',subtitle:'حلقات عند الوصول',design:'ripple',price:160,color:'#7bd0be',collection:'atelier-30'},
    {id:'trail-meteor',type:'trail',name:'شهاب',subtitle:'ذيل من شرارات قصيرة',design:'meteor',price:240,color:'#f4b36c',collection:'atelier-30'},
    {id:'trail-echo',type:'trail',name:'صدى',subtitle:'أثر هندسي متتابع',design:'echo',price:320,color:'#94b4e5',collection:'atelier-30'},
    {id:'victory-studio',type:'victory',name:'لحظة الفوز',subtitle:'حلقة ضوء وقصاصات',design:'studio',price:0,color:'#d6b77e',collection:'atelier-30'},
    {id:'victory-nova',type:'victory',name:'نوفا',subtitle:'انفجار نجمي محدود',design:'nova',price:360,color:'#e5bc76',collection:'atelier-30'},
    {id:'victory-bloom',type:'victory',name:'تفتّح',subtitle:'بتلات مضيئة',design:'bloom',price:380,color:'#e2a5b3',collection:'atelier-30'},
    {id:'victory-orbit',type:'victory',name:'احتفال المدار',subtitle:'حلقات متقاطعة',design:'orbit',price:480,color:'#8dd8c5',collection:'atelier-30'},
    {id:'title-tactician',type:'title',name:'صانع الخطط',subtitle:'توقيعك على الطاولة',design:'signature',price:180,color:'#c9b38e',collection:'atelier-30'},
    {id:'title-virtuoso',type:'title',name:'مايسترو',subtitle:'هوية المجموعات',design:'signature',price:420,color:'#e5b7a4',collection:'atelier-30'},
    // 33.9.10: a frame round your picture (the bar, your file and your card in the games),
    // your carrom striker and your billiards cue
    // 33.22.0: frames come in four tiers, cheapest first: عادي، نادر، ملحمي، أسطوري.
    // The legendary ones (further down) are the dearest things in the shop.
    {id:'frame-none',type:'frame',name:'بدون إطار',subtitle:'صورتك كما هي',design:'none',price:0,color:'#c9d3e6',tier:'common'},
    {id:'frame-emerald',type:'frame',name:'الزمرد',subtitle:'حلقة خضرا لامعة',design:'emerald',price:400,color:'#2fd17a',tier:'rare'},
    {id:'frame-gold',type:'frame',name:'الذهب',subtitle:'ذهب مصقول بحافة غامقة',design:'gold',price:550,color:'#ffd23f',tier:'rare'},
    {id:'frame-neon',type:'frame',name:'النيون',subtitle:'سماوي ووردي ينبض',design:'neon',price:700,color:'#22d8ff',tier:'rare'},
    {id:'frame-diamond',type:'frame',name:'الألماس',subtitle:'ثلج وبريق يلف حول صورتك',design:'diamond',price:1800,color:'#bfe9ff',tier:'epic'},
    {id:'frame-flame',type:'frame',name:'اللهب',subtitle:'نار تتحرك حول صورتك',design:'flame',price:2500,color:'#ff6a2a',tier:'epic'},
    {id:'frame-crown',type:'frame',name:'تاج الأبطال',subtitle:'ذهب وبنفسجي ملكي',design:'crown',price:3500,color:'#b07aff',tier:'epic'},
    {id:'striker-classic',type:'striker',name:'الكلاسيكي',subtitle:'أبيض بنجمة خضرا',design:'classic',price:0,color:'#e8f0f0'},
    {id:'striker-ruby',type:'striker',name:'الياقوت',subtitle:'أحمر بنجمة بيضا',design:'ruby',price:220,color:'#ff5a72'},
    {id:'striker-ocean',type:'striker',name:'المحيط',subtitle:'أزرق بحري',design:'ocean',price:260,color:'#4fc8f0'},
    {id:'striker-gold',type:'striker',name:'الذهبي',subtitle:'ذهب لامع',design:'gold',price:420,color:'#ffd23f'},
    {id:'striker-galaxy',type:'striker',name:'المجرة',subtitle:'بنفسجي بنجوم',design:'galaxy',price:520,color:'#7a4af0'},
    {id:'striker-falcon',type:'striker',name:'الصقر',subtitle:'فضي بجناحين',design:'falcon',price:680,color:'#9aa8b8'},
    {id:'cue-classic',type:'cue',name:'الكلاسيكية',subtitle:'قيقب وخشب داكن',design:'classic',price:0,color:'#e2c08a'},
    {id:'cue-ebony',type:'cue',name:'الأبنوس',subtitle:'أسود بحلقات فضة',design:'ebony',price:240,color:'#3a3a40'},
    {id:'cue-desert',type:'cue',name:'الصحراء',subtitle:'رمل وفيروز',design:'desert',price:300,color:'#e08a4c'},
    {id:'cue-neon',type:'cue',name:'النيون',subtitle:'تضوي سماوي ووردي',design:'neon',price:420,color:'#22d8ff'},
    {id:'cue-dragon',type:'cue',name:'التنين',subtitle:'أحمر وأسود وذهب',design:'dragon',price:580,color:'#d4202e'},
    {id:'cue-royal',type:'cue',name:'الملكية',subtitle:'أبيض وذهب وبنفسجي',design:'royal',price:780,color:'#a07aff'},
    // 33.17.0: add-ons for the newest games — your own Ludo pieces, and the look of the blocks
    {id:'ludo-royal',type:'ludoset',name:'الملكية',subtitle:'تاج وجوهرة ونجمة وكرة بلونك',design:'royal',price:0,color:'#ffd24a'},
    {id:'ludo-crystal',type:'ludoset',name:'الكريستال',subtitle:'زجاج شفاف يلمع بلونك',design:'crystal',price:240,color:'#bfe9ff'},
    {id:'ludo-gold',type:'ludoset',name:'الذهب الخالص',subtitle:'ذهب بجواهر بلونك',design:'gold',price:380,color:'#ffcf4a'},
    {id:'ludo-onyx',type:'ludoset',name:'الأبنوس والفضة',subtitle:'أسود لامع بفضة وحلقة بلونك',design:'onyx',price:520,color:'#2b2b34'},
    {id:'blocks-jewel',type:'blockset',name:'الجواهر',subtitle:'قطع لامعة بألوان الجواهر',design:'jewel',price:0,color:'#9b4dff'},
    {id:'blocks-neon',type:'blockset',name:'النيون',subtitle:'حواف مضيئة على أسود',design:'neon',price:200,color:'#3ef0ff'},
    {id:'blocks-candy',type:'blockset',name:'الحلاوة',subtitle:'ألوان باستيل ولمعة سكر',design:'candy',price:320,color:'#ff9ad5'},
    {id:'blocks-gold',type:'blockset',name:'السبائك',subtitle:'ذهب بجوهرة بلون القطعة',design:'gold',price:480,color:'#ffd24a'},
  ].map(item=>Object.freeze({...item,description:item.type==='ludoset'?'أحجار لودو '+item.subtitle+'، تلبسها قطعك أنت في كل مباراة.':item.type==='blockset'?'شكل قطع «رص البلوكات»: '+item.subtitle+'.':item.type==='frame'?(item.price?'إطار '+item.subtitle+' حول صورتك: في شريطك فوق، وفي ملفك، وفي بطاقتك داخل الألعاب.':'صورتك بدون إطار.'):item.type==='striker'?'دافع '+item.subtitle+' تضرب فيه في الكيرم.':item.type==='cue'?'عصا '+item.subtitle+' على طاولة البلياردو.':item.type==='stage'?'هوية ألوان لقوائم الألعاب وحواف الساحات وشريط معلوماتك، تعمل في الألعاب كلها.':item.id==='pawn-character'?'في الثعابين والسلالم تمشي شخصيتك المفعّلة من المتجر بدل الحجر، ويشوفها كل اللاعبين. في الجاكارو يبقى الحجر الكلاسيكي.':item.type==='pawn'?'حجر مجسّم بتصميم '+item.name+'؛ يتلوّن بلون اللاعب ويظهر في الجاكارو.':item.type==='table'?'طاولة بلوت كاملة: '+item.subtitle+'.':item.type==='dice'?'نرد '+item.subtitle+' يظهر في ألعاب النرد واللوحات.':item.type==='trail'?'مؤثر '+item.subtitle+' لحركة الأحجار في الجاكارو.':item.type==='victory'?'احتفال '+item.subtitle+' عند فوزك، يحترم الكتم وتقليل الحركة.':'لقب '+item.name+' يظهر في ملفك وشاشة الفوز.',rarity:item.tier||(item.price>=450?'legendary':item.price>=180?'rare':'common'),retired:false})));
  // 31.0.0 — reactions bought with game coins: animated emoji, ready-made
  // phrases and board-wide moves. They are owned, never equipped, and the
  // first eight keep the ids older rooms already relay (`legacy`).
  const REACTION_TYPES=Object.freeze(['emote','phrase','move']);
  const REACTIONS=Object.freeze([
    {"id":"move-tribute-veloce","name":"شهاب قرمزي","text":"لك مفاتيحها يا بطل","description":"هدية متحركة تبقى في خزانة المستلم.","glyph":"🏎️","price":39500,"type":"move","color":"#ff7061","fx":"tribute-veloce","tier":"legendary","jewel":3},
    {"id":"move-tribute-oud","name":"عود الملوك","text":"عطّرت الجلسة","description":"هدية متحركة تبقى في خزانة المستلم.","glyph":"⚱️","price":23500,"type":"move","color":"#ffd176","fx":"tribute-oud","tier":"legendary","jewel":4},
    {"id":"move-tribute-blush","name":"حقيبة الجوري","text":"الورد يليق فيك","description":"هدية متحركة تبقى في خزانة المستلم.","glyph":"👜","price":26500,"type":"move","color":"#ffa5c8","fx":"tribute-blush","tier":"legendary","jewel":5},
    {"id":"move-tribute-emerald","name":"طوق الزمرد","text":"الجوهرة لجوهرة","description":"هدية متحركة تبقى في خزانة المستلم.","glyph":"💎","price":33500,"type":"move","color":"#67f0c9","fx":"tribute-emerald","tier":"legendary","jewel":6},
    {"id":"move-tribute-frost","name":"قصر الثلج","text":"هذا قصرك بين النجوم","description":"هدية متحركة تبقى في خزانة المستلم.","glyph":"❄️","price":31000,"type":"move","color":"#99deff","fx":"tribute-frost","tier":"legendary","jewel":7},
    {"id":"move-tribute-orbit","name":"فلك الليل","text":"لك القمر ونجومه","description":"هدية متحركة تبقى في خزانة المستلم.","glyph":"🌙","price":29000,"type":"move","color":"#9ebaff","fx":"tribute-orbit","tier":"legendary","jewel":8},
    {"id":"move-tribute-rose","name":"وردة جوري","text":"تستاهل الورد","type":"move","description":"هدية متحركة تبقى في خزانة اللاعب.","fx":"tribute-rose","glyph":"🌹","color":"#ff8098","price":120},
    {"id":"move-tribute-coffee","name":"فنجال الضيف","text":"حيّاك، القهوة عليك الجولة الجاية","type":"move","description":"هدية متحركة تبقى في خزانة اللاعب.","fx":"tribute-coffee","glyph":"☕","color":"#ffc787","price":150},
    {"id":"move-tribute-tissue","name":"منديل المواساة","text":"خذ منديل وجرّب مرّة ثانية","type":"move","description":"هدية متحركة تبقى في خزانة اللاعب.","fx":"tribute-tissue","glyph":"🧻","color":"#9ad7ff","price":190},
    {"id":"move-tribute-falcon","name":"صقر العز","text":"أبشر بالعز يا صقر","type":"move","description":"هدية متحركة تبقى في الخزانة وتقدر تشغّلها في الغرفة.","fx":"tribute-falcon","glyph":"🦅","color":"#ffdf9b","price":420},
    {"id":"move-tribute-royce","name":"سيارة الأحلام","text":"المفتاح لك يا بطل","type":"move","description":"هدية متحركة تبقى في الخزانة وتقدر تشغّلها في الغرفة.","fx":"tribute-royce","glyph":"🏎️","color":"#8eeaff","price":650},
    {"id":"move-tribute-crown","name":"تاج الملوك","text":"التاج يليق فيك","type":"move","description":"هدية متحركة تبقى في الخزانة وتقدر تشغّلها في الغرفة.","fx":"tribute-crown","glyph":"👑","color":"#ffdd78","price":500},
    {"id":"move-tribute-palace","name":"قصر اللؤلؤ","text":"المجلس مجلسك","type":"move","description":"هدية متحركة تبقى في الخزانة وتقدر تشغّلها في الغرفة.","fx":"tribute-palace","glyph":"🏰","color":"#9bffdf","price":850},
    {"id": "phrase-falk", "type": "phrase", "name": "فالك الفوز", "glyph": "🏆", "text": "فالك الفوز يا بطل 🏆", "price": 60, "color": "#8efbea"},
    {"id": "phrase-yaeen", "type": "phrase", "name": "يا عيني عليك", "glyph": "👏", "text": "يا عيني عليك يا فنّان 👏", "price": 80, "color": "#ffd478"},
    {"id": "phrase-nashmi", "type": "phrase", "name": "كفو يا ذيب", "glyph": "🐺", "text": "كفو يا ذيب 🐺", "price": 100, "color": "#b9adff"},
    {"id": "phrase-again", "type": "phrase", "name": "نبي الحسم", "glyph": "🔥", "text": "جولة فاصلة ونحسمها 🔥", "price": 120, "color": "#8efbea"},
    {"id": "phrase-rent", "type": "phrase", "name": "وين الإيجار؟", "glyph": "💰", "text": "الإيجار يا طويل العمر 💰", "price": 60, "color": "#ffd478"},
    {"id": "phrase-bargain", "type": "phrase", "name": "هات عرضك", "glyph": "🤝", "text": "هات عرضك ونشوف 🤝", "price": 80, "color": "#b9adff"},
    {"id": "phrase-stairs", "type": "phrase", "name": "وين السلّم؟", "glyph": "🪜", "text": "أبي سلّم يوصلني للقمة 🪜", "price": 100, "color": "#8efbea"},
    {"id": "phrase-watchsnake", "type": "phrase", "name": "انتبه قدامك", "glyph": "🐍", "text": "انتبه من الثعبان 🐍", "price": 120, "color": "#ffd478"},
    {"id": "phrase-returnsix", "type": "phrase", "name": "هات الستة", "glyph": "🎲", "text": "نبي ستة تعدّل المود 🎲", "price": 60, "color": "#b9adff"},
    {"id": "phrase-coffee", "type": "phrase", "name": "قهوتك عليّ", "glyph": "☕", "text": "الفوز لك والقهوة عليّ ☕", "price": 80, "color": "#8efbea"},
    {"id": "phrase-backagain", "type": "phrase", "name": "راجع بقوة", "glyph": "⚡", "text": "باقي ما قلت كلمتي ⚡", "price": 100, "color": "#ffd478"},
    {"id": "phrase-honor", "type": "phrase", "name": "لعبك يشرّف", "glyph": "💎", "text": "تشرّفت باللعب معك 💎", "price": 120, "color": "#b9adff"},
    {"id": "move-tomato", "type": "move", "name": "خذ طماطم", "glyph": "✦", "fx": "cinema-tomato", "price": 320, "color": "#f17d69"},
    {"id": "move-live-wave", "type": "move", "name": "يا هلا باللي وصل", "glyph": "✦", "fx": "cinema-wave", "price": 0, "color": "#8adccf"},
    {"id": "move-live-laugh", "type": "move", "name": "ضحك من القلب", "glyph": "✦", "fx": "cinema-laugh", "price": 280, "color": "#ffd38c"},
    {"id": "move-slow-motion", "type": "move", "name": "صحّوني إذا خلّص", "glyph": "✦", "fx": "cinema-slow", "price": 240, "color": "#a6c8f3"},
    {"id": "move-slow-clap", "majlis":"applause", "target":true, "hint":"ثلاث تصفيقات بطيئة للاعب تختاره. يقدر يردّ عليك من قائمة التفاعل.", "type": "move", "name": "تصفيق على مهلك", "glyph": "✦", "fx": "cinema-clap", "price": 300, "color": "#8dd9bf"},
    {"id": "move-peekaboo", "type": "move", "name": "شايفك يا بطل", "glyph": "✦", "fx": "cinema-peek", "price": 260, "color": "#eeb9df"},
    {"id": "move-mic-drop", "type": "move", "name": "انتهى الكلام", "glyph": "✦", "fx": "cinema-micdrop", "price": 480, "color": "#c4a6ec"},
    {"id": "move-crocodile-tears", "type": "move", "name": "يا خسارة", "glyph": "✦", "fx": "cinema-cry", "price": 260, "color": "#8dd9ee"},
    {"id": "move-cup-parade", "type": "move", "name": "الكأس عندي", "glyph": "✦", "fx": "cinema-trophy", "price": 420, "color": "#f6d189"},
    {"id": "move-popcorn", "type": "move", "name": "كمل أنا أتابع", "glyph": "✦", "fx": "cinema-popcorn", "price": 360, "color": "#f4c9a3"},
    {"id": "phrase-club-1", "type": "phrase", "name": "حظ ولا مهارة؟", "text": "حظ ولا مهارة؟ خلنا نشوف الرمية الجاية!", "glyph": "✦", "price": 90, "color": "#b6d6cb"},
    {"id": "phrase-club-2", "type": "phrase", "name": "خذ راحتك", "text": "خذ راحتك… الفشار معي", "glyph": "✦", "price": 100, "color": "#b6d6cb"},
    {"id": "phrase-club-3", "type": "phrase", "name": "تسخين", "text": "لا تستعجل، توّي أسخّن", "glyph": "✦", "price": 110, "color": "#b6d6cb"},
    {"id": "phrase-club-4", "type": "phrase", "name": "على مهلك", "text": "على مهلك يا أسطورة", "glyph": "✦", "price": 120, "color": "#b6d6cb"},
    {"id": "phrase-club-5", "type": "phrase", "name": "سجّلها", "text": "سجّل هاللقطة عندك", "glyph": "✦", "price": 130, "color": "#b6d6cb"},
    {"id": "phrase-club-6", "type": "phrase", "name": "مفاجأة", "text": "قدّامك مفاجأة صغيرة", "glyph": "✦", "price": 140, "color": "#b6d6cb"},

    // Collectible replies are ordinary emotes. Entitlement is checked by the room.
    {id:'emote-mate',type:'emote',name:'كش ملك',glyph:'♚',seal:1,fx:'royal',price:3600,tier:'legendary',color:'#ffcd82'},
    {id:'emote-read',type:'emote',name:'قرأت لعبك',glyph:'👁',seal:2,fx:'shine',price:0,color:'#64ecca'},
    {id:'emote-clock',type:'emote',name:'وقتك يخلص',glyph:'⏳',seal:3,fx:'spin',price:240,color:'#ffc484'},
    {id:'emote-lastreply',type:'emote',name:'الضحكة لي',glyph:'🎭',seal:4,fx:'clap',price:0,color:'#ffd07e'},
    {id:'emote-silence',type:'emote',name:'الصمت أبلغ',glyph:'🤫',seal:5,fx:'hush',price:420,color:'#d2e3ee'},
    {id:'emote-wrath',type:'emote',name:'جاء دورك',glyph:'👹',seal:6,fx:'flame',price:950,tier:'epic',color:'#ff734f'},
    {id:'emote-crack',type:'emote',name:'آخ يا قلبي',glyph:'💔',seal:7,fx:'tears',price:0,color:'#ff7695'},
    {id:'emote-throne',type:'emote',name:'سيّد الطاولة',glyph:'👑',seal:8,fx:'sparkle',price:6500,tier:'legendary',color:'#8bafff'},
    {id:'emote-hotroll',type:'emote',name:'حظّك نار',glyph:'🎲',seal:9,fx:'blast',price:360,color:'#ffac56'},
    // New stage reactions are permanent cosmetics. Keep the first 24 sprite IDs stable.
    {drop:'banter',id:'emote-cinema',type:'emote',face:25,name:'كمّل، أتابعك',glyph:'🍿',fx:'face-cinema',price:0,color:'#ffcd79'},
    {drop:'banter',id:'emote-eyeroll',type:'emote',face:26,name:'يا كثر حظك',glyph:'🙄',fx:'face-eyeroll',price:0,color:'#eab177'},
    {drop:'banter',id:'emote-gotcha',type:'emote',face:27,name:'صدّقتها؟',glyph:'🤣',fx:'face-gotcha',price:750,color:'#ffc85c',tier:'rare'},
    {drop:'banter',id:'emote-gent',type:'emote',face:28,name:'على الأصول',glyph:'🎩',fx:'face-gent',price:1500,color:'#d4b383',tier:'rare'},
    {drop:'banter',id:'emote-sip',type:'emote',face:29,name:'على مهلك',glyph:'☕',fx:'face-sip',price:950,color:'#f8ca81',tier:'rare'},
    {drop:'banter',id:'emote-sweat',type:'emote',face:30,name:'عدّت بسلام',glyph:'😅',fx:'face-sweat',price:450,color:'#90dfff',tier:'common'},
    {drop:'banter',id:'emote-specs',type:'emote',face:31,name:'وش شفت؟',glyph:'🤓',fx:'face-specs',price:850,color:'#f0b96c',tier:'rare'},
    {drop:'banter',id:'emote-detective',type:'emote',face:32,name:'كاشف خطّتك',glyph:'🔎',fx:'face-detective',price:1250,color:'#9dddf0',tier:'rare'},
    {drop:'banter',id:'emote-molten',type:'emote',face:33,name:'ولّعت',glyph:'🌋',fx:'face-molten',price:2800,color:'#ff825b',tier:'epic'},
    {drop:'banter',id:'emote-glacier',type:'emote',face:34,name:'أعصاب ثلج',glyph:'🧊',fx:'face-glacier',price:2800,color:'#6fe1ff',tier:'epic'},
    {drop:'banter',id:'emote-masque',type:'emote',face:35,name:'خدعة متقنة',glyph:'🎭',fx:'face-masque',price:3500,color:'#de91fa',tier:'epic'},
    {drop:'banter',id:'emote-onyx',type:'emote',face:36,name:'هيبة الملك',glyph:'👑',fx:'face-onyx',price:7200,color:'#ffd577',tier:'legendary'},
    {id:'emote-wink',type:'emote',face:4,name:'غمزة',glyph:'😉',fx:'face-wink',price:0,color:'#ffd45e'},
    {id:'emote-wheeze',type:'emote',face:13,name:'ميت ضحك',glyph:'🤣',fx:'face-laugh',price:180,color:'#ffd166'},
    {id:'emote-smirk',type:'emote',face:9,name:'قلتها لك',glyph:'😏',fx:'face-smirk',price:220,color:'#ffd166'},
    {id:'emote-troll',type:'emote',face:10,name:'طقطقة',glyph:'😜',fx:'face-tongue',price:260,color:'#f8b35a'},
    {id:'emote-sus',type:'emote',face:11,name:'متأكد؟',glyph:'🤨',fx:'face-sus',price:180,color:'#ffc56a'},
    {id:'emote-sleepy',type:'emote',face:12,name:'خذ وقتك',glyph:'🥱',fx:'face-yawn',price:180,color:'#ffca72'},
    {id:'emote-evilgrin',type:'emote',face:14,name:'الخطة ماشية',glyph:'😈',fx:'face-evil',price:280,color:'#ba91ed'},
    {drop:'banter',id:'phrase-cinema',type:'phrase',name:'الفشار جاهز',text:'الفشار جاهز، كمّل عرضك 🍿',glyph:'🍿',price:0,color:'#efc684'},
    {drop:'banter',id:'phrase-calmtime',type:'phrase',name:'خذ راحتك',text:'خذ راحتك، توّي صبّيت القهوة ☕',glyph:'☕',price:0,color:'#d6b693'},
    {drop:'banter',id:'phrase-sandal',type:'phrase',name:'بريد مستعجل',text:'وصلك الطلب ولا أرسله مرّة ثانية؟ 🩴',glyph:'🩴',price:350,tier:'common',color:'#9bc8ff'},
    {drop:'banter',id:'phrase-replaynow',type:'phrase',name:'نبي الإعادة',text:'نبي الإعادة، وش صار توّك؟ 🔍',glyph:'🔍',price:400,tier:'common',color:'#8bd8ed'},
    {id:'phrase-nice-try',type:'phrase',name:'كانت قريبة',text:'كانت قريبة… حاول مرة ثانية 😏',glyph:'😏',price:120,color:'#b7e1d2'},
    {id:'phrase-where',type:'phrase',name:'وين رحت؟',text:'وين رحت؟ أدورك على اللوحة 👀',glyph:'👀',price:140,color:'#b7e1d2'},
    {id:'phrase-back',type:'phrase',name:'راجع لك',text:'راجع لك… خلك جاهز 🔥',glyph:'🔥',price:140,color:'#f6bd82'},
    {id:'phrase-wave',type:'phrase',name:'هلا والله',text:'هلا والله 👋',glyph:'👋',price:0,color:'#91dcc8',voice:'p1'},
    {id:'move-wave',type:'move',name:'تحية الحلبة',glyph:'👋',fx:'performer-wave',price:220,color:'#78d6bf'},
    {id:'move-salute',type:'move',name:'سلام يا بطل',glyph:'🫡',fx:'performer-salute',price:280,color:'#91bfea'},
    {id:'move-laugh-roll',type:'move',name:'ضحكة الفوز',glyph:'🤣',fx:'performer-laugh',price:320,color:'#ffd166'},
    {id:'move-spotlight',type:'move',name:'تحت الأضواء',glyph:'🌟',fx:'performer-spotlight',price:380,color:'#dbbaff'},

    {id:'emote-clap',type:'emote',name:'برافو',glyph:'👏',fx:'clap',price:0,color:'#f4c95d',legacy:'clap'},
    {id:'emote-fire',type:'emote',name:'نار',glyph:'🔥',fx:'flame',price:0,color:'#ff7a3d',legacy:'fire'},
    {id:'emote-laugh',type:'emote',face:1,name:'ضحكتني',glyph:'😂',fx:'shake',price:0,color:'#ffd54a',legacy:'laugh'},
    {id:'emote-wow',type:'emote',face:2,name:'واو',glyph:'😮',fx:'pop',price:0,color:'#8fd3ff',legacy:'wow'},
    {id:'emote-angry',type:'emote',face:3,name:'قهر',glyph:'😤',fx:'steam',price:0,color:'#ff6b6b',legacy:'angry'},
    {id:'emote-please',type:'emote',face:15,name:'تكفى',glyph:'🙏',fx:'plead',price:140,color:'#ffcf8a'},
    {id:'emote-cool',type:'emote',face:16,name:'رايق',glyph:'😎',fx:'shine',price:160,color:'#5ec8ff'},
    {id:'emote-cry',type:'emote',face:17,name:'دموع',glyph:'😭',fx:'tears',price:160,color:'#7cc4ff'},
    {id:'emote-shh',type:'emote',face:18,name:'اسكت',glyph:'🤫',fx:'hush',price:180,color:'#c3a6ff'},
    {id:'emote-freeze',type:'emote',face:19,name:'تجمّدت',glyph:'🥶',fx:'frost',price:200,color:'#8fe3ff'},
    {id:'emote-dice',type:'emote',name:'حظ النرد',glyph:'🎲',fx:'spin',price:200,color:'#f2efe6'},
    {id:'emote-mind',type:'emote',face:20,name:'انفجر مخي',glyph:'🤯',fx:'blast',price:220,color:'#ff9a3c'},
    {id:'emote-devil',type:'emote',face:21,name:'شرير',glyph:'😈',fx:'devil',price:260,color:'#b16bff'},
    {id:'emote-snake',type:'emote',name:'لدغة',glyph:'🐍',fx:'slither',price:260,color:'#6cd88f'},
    {id:'emote-genius',type:'emote',name:'عبقري',glyph:'🧠',fx:'sparkle',price:320,color:'#ff9ec7'},
    {id:'emote-rocket',type:'emote',name:'طيران',glyph:'🚀',fx:'launch',price:340,color:'#ff8a5c'},
    {id:'emote-crown',type:'emote',name:'الملك',glyph:'👑',fx:'royal',price:480,color:'#ffd36b'},
    {id:'emote-diamond',type:'emote',name:'ألماسة',glyph:'💎',fx:'prism',price:520,color:'#7ff0ff'},
    // 33.9.0: faces that laugh and faces that rage, and moves thrown at a player you pick (target)
    {id:'emote-cackle',type:'emote',face:5,name:'هههههه',glyph:'😆',fx:'face-cackle',price:0,color:'#ffd54a'},
    {id:'emote-giggle',type:'emote',face:6,name:'ضحكة مكتومة',glyph:'🤭',fx:'face-giggle',price:0,color:'#ffd54a'},
    {id:'emote-rage',type:'emote',face:7,name:'معصّب',glyph:'😡',fx:'face-rage',price:0,color:'#ff5a4a'},
    {id:'emote-grumpy',type:'emote',face:8,name:'زعلان',glyph:'😒',fx:'face-grumpy',price:0,color:'#ffc35a'},
    {id:'emote-pointlaugh',type:'emote',face:22,name:'أضحك عليك',glyph:'🫵',fx:'face-point',price:200,color:'#ffd166'},
    {id:'emote-fume',type:'emote',face:23,name:'يغلي',glyph:'🥵',fx:'face-fume',price:180,color:'#ff7a4a'},
    {id:'emote-explode',type:'emote',face:24,name:'يتفجّر',glyph:'🤬',fx:'face-explode',price:240,color:'#ff4a3a'},
    {id:'move-hit-tomato',type:'move',name:'طماطم عليه',glyph:'🍅',fx:'duel-tomato',price:0,color:'#f17d69',target:true},
    {id:'move-hit-slipper',sandal:true,majlis:'slipper',hint:'اختر لاعبًا وارمِ النعلة باتجاهه. يقدر يردّها عليك من قائمة التفاعل.',type:'move',name:'نعال طاير',glyph:'🩴',fx:'duel-slipper',price:0,color:'#5ab8ff',target:true},
    {drop:'banter',id:'move-slide',type:'move',target:true,sandal:true,majlis:'slide',name:'نعال الملعب',glyph:'🩴',fx:'duel-slipper',price:500,tier:'common',color:'#85bcff',hint:'رمية سريعة بخط أزرق وارتدادين خفيفين عند الوصول.'},
    {drop:'banter',id:'move-burgundy',type:'move',target:true,sandal:true,majlis:'burgundy',name:'النعال العنّابي',glyph:'🩴',fx:'duel-slipper',price:1650,tier:'rare',color:'#ff977d',hint:'جلد عنّابي يطير بقوس عالٍ وينزل بدقّة جلد ثقيلة.'},
    {drop:'banter',id:'move-polar',type:'move',target:true,sandal:true,majlis:'polar',name:'نعال الصقيع',glyph:'🧊',fx:'duel-slipper',price:3600,tier:'epic',color:'#78eaff',hint:'دوران جليدي ينتهي بشظايا بلّورية ورنّة ثلج.'},
    {drop:'banter',id:'move-sultan',type:'move',target:true,sandal:true,majlis:'sultan',name:'نعال السلطان',glyph:'👑',fx:'duel-slipper',price:8000,tier:'legendary',color:'#ffd582',hint:'مخمل أسود وياقوت، يهبط بهالة ذهبية وصدى معدني.'},
    {id:'move-hit-kiss',type:'move',name:'بوسة',glyph:'💋',fx:'duel-kiss',price:0,color:'#ff6f93',target:true},
    {id:'move-hit-water',type:'move',name:'بالون ماي',glyph:'💦',fx:'duel-water',price:180,color:'#5ec8ff',target:true},
    {id:'move-hit-snow',type:'move',name:'كرة ثلج',glyph:'⛄',fx:'duel-snow',price:200,color:'#cfe6ff',target:true},
    {id:'move-hit-cake',type:'move',name:'كيكة بوجهه',glyph:'🥧',fx:'duel-cake',price:240,color:'#fff1d6',target:true},
    {id:'move-hit-roses',type:'move',name:'ورد له',glyph:'💐',fx:'duel-roses',price:260,color:'#ff5f7a',target:true},
    {id:'move-hit-punch',type:'move',name:'بوكس',glyph:'🥊',fx:'duel-punch',price:300,color:'#e3242c',target:true},
    {id:'phrase-hello',type:'phrase',name:'السلام عليكم',glyph:'👋',text:'السلام عليكم 👋',price:0,color:'#9fd8c7',voice:'p17'},
    {id:'phrase-gg',type:'phrase',name:'لعب نظيف',glyph:'🤝',text:'لعب نظيف 🤝',price:0,color:'#9fd8c7',legacy:'gg',voice:'p20'},
    {id:'phrase-luck',type:'phrase',name:'حظ أوفر',glyph:'🍀',text:'حظ أوفر 🍀',price:0,color:'#9fd8c7',legacy:'luck',voice:'p21'},
    {id:'phrase-fast',type:'phrase',name:'بسرعة شوي',glyph:'⚡',text:'بسرعة شوي ⚡',price:0,color:'#9fd8c7',legacy:'fast',voice:'p22'},
    // 33.8.0: the talk of the Baloot table in every room — free, and spoken in the voice of the voice studio
    {id:'phrase-salam-back',type:'phrase',name:'وعليكم السلام',glyph:'🤝',text:'وعليكم السلام 🤝',price:0,color:'#9fd8c7',voice:'p18'},
    {id:'phrase-kafu',type:'phrase',name:'كفو',glyph:'💪',text:'كفو! 💪',price:0,color:'#9fd8c7',voice:'p19'},
    {id:'phrase-tawfeeq',type:'phrase',name:'بالتوفيق',glyph:'🤝',text:'بالتوفيق 🤝',price:0,color:'#9fd8c7',voice:'p2'},
    {id:'phrase-hilw',type:'phrase',name:'يا حلو اللعب',glyph:'🔥',text:'يا حلو اللعب 🔥',price:0,color:'#9fd8c7',voice:'p3'},
    {id:'phrase-tatawwil',type:'phrase',name:'لا تطوّل',glyph:'😅',text:'لا تطوّل 😅',price:0,color:'#9fd8c7',voice:'p6'},
    {id:'phrase-hadh',type:'phrase',name:'وش ذا الحظ',glyph:'😳',text:'وش ذا الحظ! 😳',price:0,color:'#9fd8c7',voice:'p7'},
    {id:'phrase-gahwa',type:'phrase',name:'قهوة',glyph:'☕',text:'قهوة؟ ☕',price:0,color:'#9fd8c7',voice:'p9'},
    {id:'phrase-alaina',type:'phrase',name:'خلها علينا',glyph:'💪',text:'خلها علينا 💪',price:0,color:'#9fd8c7',voice:'p10'},
    {id:'phrase-halal',type:'phrase',name:'حلال عليكم',glyph:'👏',text:'حلال عليكم 👏',price:0,color:'#9fd8c7',voice:'p12'},
    {id:'phrase-sater',type:'phrase',name:'يا ساتر',glyph:'😬',text:'يا ساتر 😬',price:0,color:'#9fd8c7',voice:'p13'},
    {id:'phrase-abshir',type:'phrase',name:'أبشر بالخير',glyph:'✨',text:'أبشر بالخير ✨',price:0,color:'#9fd8c7',voice:'p15'},
    {id:'phrase-maalesh',type:'phrase',name:'الجاية لنا',glyph:'🙏',text:'معليش، الجاية لنا 🙏',price:0,color:'#9fd8c7',voice:'p16'},
    {id:'phrase-lucky',type:'phrase',name:'يا حظك',glyph:'😏',text:'يا حظك! 😏',price:120,color:'#86c8ff'},
    {id:'phrase-help',type:'phrase',name:'الله يعين',glyph:'😂',text:'الله يعين 😂',price:120,color:'#86c8ff'},
    {id:'phrase-mine',type:'phrase',name:'خلها علي',glyph:'😎',text:'خلها علي 😎',price:140,color:'#86c8ff'},
    {id:'phrase-pro',type:'phrase',name:'ضربة معلّم',glyph:'🎯',text:'ضربة معلّم 🎯',price:160,color:'#8fb4ff'},
    {id:'phrase-focus',type:'phrase',name:'ركّز معي',glyph:'🧠',text:'ركّز معي 🧠',price:160,color:'#8fb4ff'},
    {id:'phrase-wait',type:'phrase',name:'الحلو للآخر',glyph:'⏳',text:'الحلو للآخر ⏳',price:180,color:'#8fb4ff'},
    {id:'phrase-next',type:'phrase',name:'انتظر رميتي',glyph:'🎲',text:'انتظر رميتي الجاية 🎲',price:180,color:'#8fb4ff'},
    {id:'phrase-trap',type:'phrase',name:'ورّطت نفسك',glyph:'😅',text:'تراك ورّطت نفسك 😅',price:200,color:'#a99bff'},
    {id:'phrase-shock',type:'phrase',name:'يا ساتر',glyph:'😳',text:'يا ساتر من حظك 😳',price:200,color:'#a99bff'},
    {id:'phrase-nomercy',type:'phrase',name:'ما فيه رحمة',glyph:'😈',text:'ما فيه رحمة 😈',price:240,color:'#c58bff'},
    {id:'phrase-round',type:'phrase',name:'الجولة لي',glyph:'👑',text:'هذي الجولة لي 👑',price:300,color:'#e3a3ff'},
    {id:'phrase-congrats',type:'phrase',name:'مبروك مقدمًا',glyph:'🏆',text:'مبروك مقدمًا 🏆',price:300,color:'#e3a3ff'},
    {id:'phrase-genius',type:'phrase',name:'أنا العبقري',glyph:'✨',text:'أنا العبقري هنا 🧠✨',price:480,color:'#ffd36b'},
    {id:'move-confetti',type:'move',name:'قصاصات',glyph:'🎉',fx:'confetti',price:0,color:'#ffcf5a'},
    {id:'move-snow',type:'move',name:'ثلج',glyph:'❄️',fx:'snow',price:220,color:'#bfeaff'},
    {id:'move-hearts',type:'move',name:'قلوب',glyph:'💞',fx:'hearts',price:240,color:'#ff7eb6'},
    {id:'move-roses',type:'move',name:'ورد',glyph:'🌹',fx:'roses',price:280,color:'#ff5f7a'},
    {id:'move-lightning',type:'move',name:'صاعقة',glyph:'⚡',fx:'lightning',price:320,color:'#ffe55c'},
    {id:'move-quake',type:'move',name:'زلزال',glyph:'💥',fx:'quake',price:320,color:'#ff9a52'},
    {id:'move-fireworks',type:'move',name:'ألعاب نارية',glyph:'🎆',fx:'fireworks',price:380,color:'#ff6bd6'},
    {id:'move-rocket',type:'move',name:'صاروخ',glyph:'🚀',fx:'rocket',price:420,color:'#ff8a5c'},
    {id:'move-goldrain',type:'move',name:'مطر ذهبي',glyph:'💰',fx:'gold',price:520,color:'#ffd36b'},
    {id:'move-pour-coffee',type:'move',name:'سمّ، قهوتك',glyph:'☕',fx:'duel-qahwa',majlis:'qahwa',price:0,color:'#f8ce83',target:true,hint:'قدّم فنجال قهوة للاعب تختاره على الطاولة. حركة مجانية تقدر تكررها.'},
    {id:'move-crown',target:true,majlis:'coronation',hint:'توّج لاعبًا بعد لقطة مميزة بتاج ذهبي مرصّع وبريق قصير.',type:'move',name:'تتويج',glyph:'👑',fx:'crown',price:600,color:'#ffc94d'},
    {"id":"phrase-desk-wifi","type":"phrase","name":"تعليق ولا تفكير؟","text":"الشبكة عندك ولا القرار؟ 📶","glyph":"📶","price":120,"color":"#ffb7d0"},
    {"id":"phrase-desk-practice","type":"phrase","name":"نسيت التدريب","text":"تبي نرجع للتدريب شوي؟ 🎓","glyph":"🎓","price":140,"color":"#ffe093"},
    {"id":"phrase-desk-spectator","type":"phrase","name":"المدرجات","text":"مكانك في المدرجات محجوز 🍿","glyph":"🍿","price":160,"color":"#88f1e2"},
    {"id":"phrase-desk-alarm","type":"phrase","name":"صحّني","text":"صحّني إذا جاء مستواك ⏰","glyph":"⏰","price":180,"color":"#94baff"},
    {"id":"phrase-desk-receipt","type":"phrase","name":"معك فاتورة؟","text":"معك فاتورة الحظ هذا؟ 🧾","glyph":"🧾","price":120,"color":"#ffb7d0"},
    {"id":"phrase-desk-mirror","type":"phrase","name":"راجع الخطة","text":"غيّر الخطة، عرفناها 🪞","glyph":"🪞","price":140,"color":"#ffe093"},
    {"id":"phrase-desk-parking","type":"phrase","name":"موقف دائم","text":"حجرتك مستأجرة الموقف؟ 🅿️","glyph":"🅿️","price":160,"color":"#88f1e2"},
    {"id":"phrase-desk-taxi","type":"phrase","name":"التوصيلة عليّ","text":"تبي أوصّلك للبيت؟ 🚕","glyph":"🚕","price":180,"color":"#94baff"},
    {"id":"phrase-desk-ticket","type":"phrase","name":"تذكرة رجعة","text":"حجزت لك رجعة للقاعدة 🎟️","glyph":"🎟️","price":120,"color":"#ffb7d0"},
    {"id":"phrase-desk-sixcase","type":"phrase","name":"مفقودات","text":"أحد شاف الستة حقّته؟ 🔎","glyph":"🔎","price":140,"color":"#ffe093"},
    {"id":"phrase-desk-lucky","type":"phrase","name":"مفصول","text":"واضح النرد زعلان منك 🙃","glyph":"🙃","price":160,"color":"#88f1e2"},
    {"id":"phrase-desk-shortcut","type":"phrase","name":"اختصار","text":"اختصرت لك المشوار للبيت 🏠","glyph":"🏠","price":180,"color":"#94baff"},
    {"id":"phrase-desk-auction","type":"phrase","name":"مزاد الحارة","text":"من يشتري أملاكه؟ 🔔","glyph":"🔔","price":120,"color":"#ffb7d0"},
    {"id":"phrase-desk-installments","type":"phrase","name":"على دفعات","text":"تبي الإيجار أقساط؟ 📅","glyph":"📅","price":140,"color":"#ffe093"},
    {"id":"phrase-desk-key","type":"phrase","name":"سلّم المفتاح","text":"سلّم المفتاح وأبشر بالخير 🔑","glyph":"🔑","price":160,"color":"#88f1e2"},
    {"id":"phrase-desk-landlord","type":"phrase","name":"حيّ الله المستأجر","text":"حياك، الإيجار أول الشهر 🏢","glyph":"🏢","price":180,"color":"#94baff"},
    {"id":"phrase-desk-stairsdown","type":"phrase","name":"عكس السير","text":"السلم لفوق يا بطل 🪜","glyph":"🪜","price":120,"color":"#ffb7d0"},
    {"id":"phrase-desk-slide","type":"phrase","name":"زحليقة","text":"شرايك بالإطلالة تحت؟ 🛝","glyph":"🛝","price":140,"color":"#ffe093"},
    {"id":"phrase-desk-signed","type":"phrase","name":"وقّع هنا","text":"وقّع هنا إنك حاولت 🖊️","glyph":"🖊️","price":160,"color":"#88f1e2"},
    {"id":"phrase-desk-sugar","type":"phrase","name":"بدون سكر","text":"قهوتك سادة ولا مع خسارة؟ ☕","glyph":"☕","price":180,"color":"#94baff"},
    {"id":"phrase-desk-cinema","type":"phrase","name":"فيلم قصير","text":"خطة طويلة ونهاية سريعة 🎬","glyph":"🎬","price":120,"color":"#ffb7d0"},
    {"id":"phrase-desk-snowday","type":"phrase","name":"الجو بارد","text":"بردت المنافسة، وينك؟ ❄️","glyph":"❄️","price":140,"color":"#ffe093"},
    {"id":"phrase-desk-podcast","type":"phrase","name":"بودكاست","text":"تشرح أعذارك بحلقة كاملة؟ 🎙️","glyph":"🎙️","price":160,"color":"#88f1e2"},
    {"id":"phrase-desk-like","type":"phrase","name":"عطوه لايك","text":"عطوه لايك على المحاولة 👍","glyph":"👍","price":180,"color":"#94baff"},
    {"id":"move-desk-review","type":"move","name":"الفار","text":"اللّقطة تستاهل مراجعة","glyph":"📺","fx":"desk-review","color":"#95f8ca","price":360},
    {"id":"move-desk-tissue","type":"move","name":"علبة مناديل","text":"منديل ولا العلبة كلها؟","glyph":"🤧","fx":"desk-tissue","color":"#acdfff","price":320},
    {"id":"move-desk-mark","type":"move","name":"تقييم الأداء","text":"١٠ من ١٠ في التصريف","glyph":"💯","fx":"desk-mark","color":"#ffe397","price":400},
    {"id":"move-desk-exit","type":"move","name":"بوابة العودة","text":"رحلة العودة إلى البيت","glyph":"✈️","fx":"desk-exit","color":"#99d7ff","price":380},
    {"id":"move-desk-popcorn","type":"move","name":"مقاعد الجمهور","text":"كمّل، الحماس توّه بدأ","glyph":"🍿","fx":"desk-popcorn","color":"#ffd68a","price":300},
    {"id":"move-desk-delay","type":"move","name":"جاري التحميل","text":"جاري تحميل الخطة…","glyph":"⏳","fx":"desk-delay","color":"#e8b1ff","price":340},
    {id:'move-sovereign',type:'move',name:'هيبة المدير',glyph:'🐍',fx:'sovereign',price:0,color:'#e7c376',source:'owner'}
  ].map(item=>Object.freeze({...item,collection:'reactions-31',description:item.majlis?item.hint:item.type==='emote'?'إيموجي متحرك يظهر فوق اللوحة لكل اللاعبين، مع صوت خفيف.':item.type==='phrase'?'عبارة جاهزة تظهر باسمك في فقاعة داخل الغرفة.':item.source==='owner'?'حركة المدير: هالة ذهبية وثعبان ملكي يلتف حول اللوحة.':item.target?'ترميها على لاعب تختاره: تطير له وتنزل عليه، ووجهه يرد عليك، ويقدر يرد لك.':'حركة استعراضية تملأ اللوحة بمؤثرات وأصوات لكل اللاعبين.',rarity:item.drop==='banter'?(item.tier||'common'):item.source?'exclusive':item.price>=450?'legendary':item.price>=300?'epic':item.price>=150?'rare':'common',retired:false})));
  const LEGACY_REACTIONS=Object.freeze(Object.fromEntries(REACTIONS.filter(item=>item.legacy).map(item=>[item.legacy,item.id])));
  const SIGNATURE_COLLECTION=Object.freeze([{"id":"dice-eclipse","type":"dice","name":"نرد الكسوف","subtitle":"خزف أسود، تطعيم بلاتيني وهالة كسوف","description":"خزف أسود، تطعيم بلاتيني وهالة كسوف، بصوت رنين معدني عميق. مؤثر تجميلي يحترم الكتم وتقليل الحركة.","price":760,"color":"#d8b178","design":"eclipse","collection":"signature-33-11-4","rarity":"legendary","features":["خزف أسود، تطعيم بلاتيني وهالة كسوف","رنين معدني عميق","بريق خاص عند الستة"],"sound":"luxe-eclipse","retired":false},{"id":"frame-eclipse","type":"frame","name":"تاج السلطان","subtitle":"تاج متحرك، اسم بخط خاص ودخول وفوز مميز","description":"إطار مستقل عن النرد: تاج وجواهر متحركة، تنسيق اسم خاص، دخول «ستار البلاط» واحتفال «تتويج السلطان» مع صوتين مستقلين. يعمل في الصورة وبطاقات اللوحات ويحترم الكتم وتقليل الحركة.","price":1100,"color":"#f6cf71","design":"eclipse","collection":"legend-frames-33-11-5","rarity":"legendary","features":["تاج وجواهر متحركة ولمعات","الاسم بخط ملكي مميز","دخول: ستار البلاط","فوز: تتويج السلطان","صوت دخول وصوت فوز مستقلان","سعر وتجهيز مستقلان عن النرد"],"sound":"legend-eclipse-entry","retired":false,"entryEffect":"royal","winEffect":"royal","nameFont":"royal"},{"id":"dice-tide","type":"dice","name":"نرد المدّ","subtitle":"زجاج بحري بخطوط موج محفورة","description":"زجاج بحري بخطوط موج محفورة، بصوت قطرات زجاجية ناعمة. مؤثر تجميلي يحترم الكتم وتقليل الحركة.","price":560,"color":"#7ce6df","design":"tide","collection":"signature-33-11-4","rarity":"legendary","features":["زجاج بحري بخطوط موج محفورة","قطرات زجاجية ناعمة","بريق خاص عند الستة"],"sound":"luxe-tide","retired":false},{"id":"frame-tide","type":"frame","name":"عرش الأعماق","subtitle":"تاج متحرك، اسم بخط خاص ودخول وفوز مميز","description":"إطار مستقل عن النرد: تاج وجواهر متحركة، تنسيق اسم خاص، دخول «بوابة المدّ» واحتفال «لآلئ الانتصار» مع صوتين مستقلين. يعمل في الصورة وبطاقات اللوحات ويحترم الكتم وتقليل الحركة.","price":850,"color":"#68e5df","design":"tide","collection":"legend-frames-33-11-5","rarity":"legendary","features":["تاج وجواهر متحركة ولمعات","الاسم بخط ملكي مميز","دخول: بوابة المدّ","فوز: لآلئ الانتصار","صوت دخول وصوت فوز مستقلان","سعر وتجهيز مستقلان عن النرد"],"sound":"legend-tide-entry","retired":false,"entryEffect":"wave","winEffect":"wave","nameFont":"royal"},{"id":"dice-sakura","type":"dice","name":"نرد زهر اللؤلؤ","subtitle":"خزف لؤلؤي وبتلات وردية","description":"خزف لؤلؤي وبتلات وردية، بصوت رنات لؤلؤية متتابعة. مؤثر تجميلي يحترم الكتم وتقليل الحركة.","price":620,"color":"#d28caa","design":"sakura","collection":"signature-33-11-4","rarity":"legendary","features":["خزف لؤلؤي وبتلات وردية","رنات لؤلؤية متتابعة","بريق خاص عند الستة"],"sound":"luxe-sakura","retired":false},{"id":"frame-sakura","type":"frame","name":"تاج اللؤلؤ","subtitle":"تاج متحرك، اسم بخط خاص ودخول وفوز مميز","description":"إطار مستقل عن النرد: تاج وجواهر متحركة، تنسيق اسم خاص، دخول «تفتّح اللؤلؤ» واحتفال «مطر البتلات» مع صوتين مستقلين. يعمل في الصورة وبطاقات اللوحات ويحترم الكتم وتقليل الحركة.","price":1000,"color":"#efb4cb","design":"sakura","collection":"legend-frames-33-11-5","rarity":"legendary","features":["تاج وجواهر متحركة ولمعات","الاسم بخط ملكي مميز","دخول: تفتّح اللؤلؤ","فوز: مطر البتلات","صوت دخول وصوت فوز مستقلان","سعر وتجهيز مستقلان عن النرد"],"sound":"legend-sakura-entry","retired":false,"entryEffect":"bloom","winEffect":"bloom","nameFont":"royal"},{"id":"dice-forge","type":"dice","name":"نرد جمر التنين","subtitle":"برونز داكن بنقش قشور وجمر","description":"برونز داكن بنقش قشور وجمر، بصوت طرق برونزي مع شرر قصير. مؤثر تجميلي يحترم الكتم وتقليل الحركة.","price":820,"color":"#df713b","design":"forge","collection":"signature-33-11-4","rarity":"legendary","features":["برونز داكن بنقش قشور وجمر","طرق برونزي مع شرر قصير","بريق خاص عند الستة"],"sound":"luxe-forge","retired":false},{"id":"frame-forge","type":"frame","name":"تاج التنين","subtitle":"تاج متحرك، اسم بخط خاص ودخول وفوز مميز","description":"إطار مستقل عن النرد: تاج وجواهر متحركة، تنسيق اسم خاص، دخول «صحوة التنين» واحتفال «عاصفة الجمر» مع صوتين مستقلين. يعمل في الصورة وبطاقات اللوحات ويحترم الكتم وتقليل الحركة.","price":1550,"color":"#ec9850","design":"forge","collection":"legend-frames-33-11-5","rarity":"legendary","features":["تاج وجواهر متحركة ولمعات","الاسم بخط هندسي مميز","دخول: صحوة التنين","فوز: عاصفة الجمر","صوت دخول وصوت فوز مستقلان","سعر وتجهيز مستقلان عن النرد"],"sound":"legend-forge-entry","retired":false,"entryEffect":"fire","winEffect":"fire","nameFont":"geometric"},{"id":"dice-astral","type":"dice","name":"نرد المرصد","subtitle":"حجر بنفسجي ونجوم دقيقة ومدارات","description":"حجر بنفسجي ونجوم دقيقة ومدارات، بصوت جرس فضائي متعدد الطبقات. مؤثر تجميلي يحترم الكتم وتقليل الحركة.","price":900,"color":"#a9baff","design":"astral","collection":"signature-33-11-4","rarity":"legendary","features":["حجر بنفسجي ونجوم دقيقة ومدارات","جرس فضائي متعدد الطبقات","بريق خاص عند الستة"],"sound":"luxe-astral","retired":false},{"id":"frame-astral","type":"frame","name":"إمبراطور المجرّة","subtitle":"تاج متحرك، اسم بخط خاص ودخول وفوز مميز","description":"إطار مستقل عن النرد: تاج وجواهر متحركة، تنسيق اسم خاص، دخول «بوابة المجرّة» واحتفال «انفجار النجوم» مع صوتين مستقلين. يعمل في الصورة وبطاقات اللوحات ويحترم الكتم وتقليل الحركة.","price":1800,"color":"#b8b0ff","design":"astral","collection":"legend-frames-33-11-5","rarity":"legendary","features":["تاج وجواهر متحركة ولمعات","الاسم بخط هندسي مميز","دخول: بوابة المجرّة","فوز: انفجار النجوم","صوت دخول وصوت فوز مستقلان","سعر وتجهيز مستقلان عن النرد"],"sound":"legend-astral-entry","retired":false,"entryEffect":"portal","winEffect":"portal","nameFont":"geometric"},{"id":"dice-arabesque","type":"dice","name":"نرد السدو الملكي","subtitle":"عاج وفيروز بنقوش هندسية ذهبية","description":"عاج وفيروز بنقوش هندسية ذهبية، بصوت خشب منقوش ولمسة رنانة. مؤثر تجميلي يحترم الكتم وتقليل الحركة.","price":680,"color":"#b38b42","design":"arabesque","collection":"signature-33-11-4","rarity":"legendary","features":["عاج وفيروز بنقوش هندسية ذهبية","خشب منقوش ولمسة رنانة","بريق خاص عند الستة"],"sound":"luxe-arabesque","retired":false},{"id":"frame-arabesque","type":"frame","name":"سلطان السدو","subtitle":"تاج متحرك، اسم بخط خاص ودخول وفوز مميز","description":"إطار مستقل عن النرد: تاج وجواهر متحركة، تنسيق اسم خاص، دخول «بوابة المجلس» واحتفال «وسام السدو» مع صوتين مستقلين. يعمل في الصورة وبطاقات اللوحات ويحترم الكتم وتقليل الحركة.","price":1350,"color":"#e8c77d","design":"arabesque","collection":"legend-frames-33-11-5","rarity":"legendary","features":["تاج وجواهر متحركة ولمعات","الاسم بخط هندسي مميز","دخول: بوابة المجلس","فوز: وسام السدو","صوت دخول وصوت فوز مستقلان","سعر وتجهيز مستقلان عن النرد"],"sound":"legend-arabesque-entry","retired":false,"entryEffect":"gate","winEffect":"gate","nameFont":"geometric"}].map(Object.freeze));
  // 33.22.0: six legendary frames, priced independently of their matching dice
  const LEGEND_FRAME_PRICES=Object.freeze({'frame-tide':16000,'frame-sakura':18500,'frame-eclipse':21000,'frame-arabesque':24000,'frame-forge':27500,'frame-astral':32000});
  const SIGNATURE_PRICED=SIGNATURE_COLLECTION.map(item=>LEGEND_FRAME_PRICES[item.id]?Object.freeze({...item,price:LEGEND_FRAME_PRICES[item.id],tier:'legendary',rarity:'legendary'}):item);
  // 33.24.0: the owner's own frame. source:'owner' means it is never sold, never gifted and the server strips it from every other account
  const OWNER_FRAME=Object.freeze({"id": "frame-sovereign", "type": "frame", "name": "عرش المدير", "subtitle": "إطار حصري لحساب المدير فقط — لا يُباع", "description": "إطار المدير الموثّق: تاج ملكي بزمرد وياقوت، جناحان من ذهب، حلقتان تدوران، ودخول «موكب المدير» وفوز «تتويج العرش» مع احتفال كامل. لا يُشترى ولا يُهدى، ويظهر فقط لحساب المدير.", "price": 0, "color": "#ffd86b", "design": "sovereign", "collection": "legend-frames-33-11-5", "rarity": "legendary", "tier": "legendary", "source": "owner", "features": ["تاج وجناحان وحلقات تدور", "الاسم بخط ملكي ذهبي", "دخول: موكب المدير", "فوز: تتويج العرش", "احتفال ألعاب نارية ومطر ذهب", "حصري للمدير — لا يُباع"], "sound": "legend-sovereign-entry", "retired": false, "entryEffect": "sovereign", "winEffect": "sovereign", "nameFont": "royal"});
  // 33.28.0: the seven elemental dice — wind, fire, water, thunder, earth, shadow, light — each with its own sound and effect
  const ELEMENT_DICE=Object.freeze([['wind','نرد الرياح','زجاج ضبابي تلفّه دوّامة رياح',420,'#9fd6f0','#dceef6','#1f4f6e','هبّة رياح'],['fire','نرد النار','حمم بركانية تتوهج بين الشقوق',520,'#ff6a1a','#2b0a04','#ffd27a','طقطقة جمر'],['water','نرد الماء','ماء صافٍ بانعكاسات متموّجة',460,'#6fd8ff','#0c5aa0','#eafcff','رشّة وفقاعات'],['thunder','نرد البرق','عروق برق على سطح ذهبي',560,'#fff36a','#efe08a','#2e2200','شرارة وصاعقة'],['earth','نرد الأرض','حجر عتيق تكسوه الطحالب',420,'#7fae4c','#6b5a45','#f3e7c8','هدير صخور'],['shadow','نرد الظلام','أسود بنقوش سحرية بنفسجية',600,'#9b4dff','#120c1d','#d4a6ff','همس وطنين'],['light','نرد النور','عاج مضيء بشمس ذهبية',600,'#ffd86b','#fff4d6','#a8700f','أجراس وبريق']].map((([k,name,subtitle,price,color,body,pip,sound])=>Object.freeze({id:'dice-'+k,type:'dice',name,subtitle,description:subtitle+'، بصوت خاص ('+sound+') ومؤثر وهو يتقلب.',price,color,design:k,collection:'elements-33-28',rarity:'epic',tier:'epic',features:[subtitle,'صوت خاص: '+sound,'مؤثر عند الرمي وعند الستة'],sound:'luxe-'+k,retired:false,body,pip}))));
  // Separate cosmetics, so a player can use either piece with any existing look.
  const STUDIO_DICE = [
    {"id":"dice-dragon","type":"dice","design":"dragon","name":"تنين الياقوت","subtitle":"ياقوت قرمزي بتنين ذهبي","description":"يلتفّ التنين حول الرمية ويشتعل نقش الذهب مع دوران أوجه الياقوت.","price":48000,"color":"#ffad39","body":"#920b21","pip":"#ffd584","tier":"legendary","jewel":0},
    {"id":"dice-cosmos","type":"dice","design":"cosmos","name":"ألماس المجرّة","subtitle":"دوّامة نجوم داخل الألماس","description":"بلّور بنفسجي بقلب مضيء، تتغيّر زاوية المجرّة خلف النقاط الذهبية مع دوران النرد.","price":42000,"color":"#86e7ff","body":"#28116d","pip":"#ffcf6f","tier":"legendary","jewel":1},
    {"id":"dice-corona","type":"dice","design":"corona","name":"كسوف الذهب","subtitle":"سبج أسود وهالة شمسية","description":"كسوف على سطح أسود مصقول بحواف مذهّبة. تلمع هالة الشمس لحظة الهبوط.","price":36000,"color":"#ffb338","body":"#070913","pip":"#ffcf62","tier":"legendary","jewel":2},
    {"id":"dice-burgundy","type":"dice","design":"burgundy","name":"برغندي ساتان","subtitle":"معدن برغندي مصقول","description":"تتغيّر لمعة المعدن مع زاوية الرمية وتلمع الحواف بلون الذهب الوردي.","body":"#5b102b","color":"#ffb5a0","pip":"#ffe6d4","tier":"legendary","price":18500},
    {"id":"dice-glacier","type":"dice","design":"glacier","name":"التيتانيوم القطبي","subtitle":"فضة باردة ونقاط حبرية","description":"ينعكس الضوء على سطح التيتانيوم بين خطين من الأزرق القطبي.","body":"#9ab7cb","color":"#cef5ff","pip":"#061f40","tier":"epic","price":480},
    {"id":"dice-sandstone","type":"dice","design":"sandstone","name":"شمبانيا الصحراء","subtitle":"ذهب رملي ونقاط قهوة","description":"سبائك رملية بخطوط دقيقة، تتوهّج بلون العسل عند الهبوط.","body":"#b57c45","color":"#ffe4ae","pip":"#35180e","tier":"epic","price":540},
    {id:'dice-sapphire',type:'dice',design:'sapphire',name:'الياقوت الكحلي',subtitle:'ياقوت أزرق وذهب محفور',description:'يلتقط ضوءًا أزرق بين زوايا الذهب، ويستقر على رنّة بلورية.',price:22000,color:'#ffd37a',body:'#051d54',pip:'#ffc45b',tier:'legendary'},
    {id:'dice-malachite',type:'dice',design:'malachite',name:'حجر الملكيت',subtitle:'عروق خضراء وحواف بلاتينية',description:'تموّجات الحجر الأخضر تعكس الضوء مع دوران النرد وصوت القطع الفضية.',price:520,color:'#89ffdd',body:'#07573f',pip:'#fff8db',tier:'epic'},
    {id:'dice-pomegranate',type:'dice',design:'pomegranate',name:'عقيق الرمان',subtitle:'عقيق خمري ونحاس وردي',description:'أوجه بلون الرمان ونقاط وردية مصقولة مع طرق رخامي هادئ.',price:520,color:'#ffbcaa',body:'#750d31',pip:'#ffe2c6',tier:'epic'},
    {id:'dice-pearl', type:'dice', design:'pearl', name:'نرد اللؤلؤ', subtitle:'صدف فيروزي ورنّة بلورية', description:'يتلوّن الصدف مع دوران النرد وتنتشر دوائر ضوء عند هبوطه.', price:480, color:'#8cf4df', body:'#218a98', pip:'#fffbe9', tier:'epic'},
    {id:'dice-dune', type:'dice', design:'dune', name:'نرد الكثبان', subtitle:'رمال نحاسية وطرق خشبي', description:'خطوط ذهبية تعبر الرمل المحروق وتتناثر أشعة بلون الغروب عند الهبوط.', price:480, color:'#ffca73', body:'#8f391d', pip:'#fff5d0', tier:'epic'}
  ];
  const STUDIO_FRAMES = [
    {"id":"frame-burgundy","type":"frame","design":"burgundy","name":"سوار البرغندي","subtitle":"طوق بلون الكرز وحواف ذهب وردي","description":"طوق بلون الكرز وحواف ذهب وردي يحيط بصورتك في الملف والغرف.","color":"#ffb5a0","tier":"epic","price":900},
    {"id":"frame-glacier","type":"frame","design":"glacier","name":"هالة القطب","subtitle":"شظايا فضة وقوس شفق أزرق","description":"شظايا فضة وقوس شفق أزرق يحيط بصورتك في الملف والغرف.","color":"#cef5ff","tier":"rare","price":720},
    {"id":"frame-sandstone","type":"frame","design":"sandstone","name":"تاج الرمال","subtitle":"شمس ذهبية وأضلاع بلون العنبر","description":"شمس ذهبية وأضلاع بلون العنبر يحيط بصورتك في الملف والغرف.","color":"#ffe4ae","tier":"rare","price":820},
    {id:'frame-wingjade',type:'frame',design:'wingjade',name:'جناح الزمرد',subtitle:'زمرد أخضر وأجنحة ذهبية',description:'جناحان من الذهب حول صورتك وحجر زمرد يتلألأ أعلى الإطار.',price:1350,color:'#38eabd',tier:'epic'},
    {id:'frame-pearl', type:'frame', design:'pearl', name:'عقد اللؤلؤ', subtitle:'حبات لؤلؤ على طوق فيروزي', description:'تدور لمعة خفيفة حول صورتك بين حبات اللؤلؤ.', price:950, color:'#78edd8', tier:'rare'},
    {id:'frame-dune', type:'frame', design:'dune', name:'شمس الرمال', subtitle:'زخرفة نحاسية بحواف ذهبية', description:'يرسم الضوء أشعة ذهبية على حافة الإطار وتبقى صورتك واضحة في الوسط.', price:1200, color:'#ffbc65', tier:'rare'}
  ];
  const ENTRIES=Object.freeze([
    {"id":"entry-none","type":"entry","name":"دخول هادئ","subtitle":"دخول الطاولة","description":"بدون مؤثر دخول يظهر عند بداية مباراة الطاولة أونلاين.","color":"#b0c8de","price":0},
    {"id":"entry-regent","type":"entry","name":"موكب الملوك","subtitle":"دخول الطاولة","description":"تاج ذهب مرصّع بالياقوت مع مسارات ضوء ونغمة تتويج. يظهر عند بداية مباراة الطاولة أونلاين.","color":"#ffcc88","price":12500},
    {"id":"entry-soar","type":"entry","name":"هيبة الصقر","subtitle":"دخول الطاولة","description":"صقر أبيض تحت ضوء القمر مع ريش فضي وصوت الريح. يظهر عند بداية مباراة الطاولة أونلاين.","color":"#96eaff","price":10000},
    {"id":"entry-diwan","type":"entry","name":"ديوان الزمرد","subtitle":"دخول الطاولة","description":"بوابتان تفتحان على قصر من الزمرد وتموّجات الماء. يظهر عند بداية مباراة الطاولة أونلاين.","color":"#8effca","price":17500},
    {"id":"entry-steed","type":"entry","name":"جواد الليل","subtitle":"دخول الطاولة","description":"جواد عربي أسود وسط برق بنفسجي مع إيقاع الحوافر. يظهر باسمك عند بداية مباراة الطاولة أونلاين.","color":"#e0b0ff","price":20000},
    {"id":"entry-rose","type":"entry","name":"تاج الورد","subtitle":"مجموعة الأميرات","description":"بتلات ورد تتهادى حول تاج من الذهب الوردي مع نغمة عود. يظهر اسمك في بداية مباراة الطاولة أونلاين.","color":"#ffabcd","price":15000,"series":"princess"},
    {"id":"entry-iris","type":"entry","name":"فراشة الليل","subtitle":"مجموعة الأميرات","description":"فراشات مضيئة ترسم مسارات بنفسجية مع نغمات كريستالية. يظهر اسمك في بداية مباراة الطاولة أونلاين.","color":"#decaff","price":11000,"series":"princess"},
    {"id":"entry-swan","type":"entry","name":"بجعة القمر","subtitle":"مجموعة الأميرات","description":"بجعة بيضاء مع تموّجات فضية وصوت قطرات الماء. يظهر اسمك في بداية مباراة الطاولة أونلاين.","color":"#b6ddff","price":13500,"series":"princess"},
    {"id":"entry-lulu","type":"entry","name":"لولو","subtitle":"مجموعة الأميرات","description":"قطة بقلادة زمردية، حولها قلوب ذهبية ونغمة مرحة. يظهر اسمك في بداية مباراة الطاولة أونلاين.","color":"#87ffcf","price":9000,"series":"princess"},
  ]);
  const LEGACY_P=RP(LEGACY_CATALOG),COLLECTION_P=RP(COLLECTION),REACTIONS_P=RP(REACTIONS),SIGNATURE_P=RP(SIGNATURE_PRICED),ELEMENT_P=RP(ELEMENT_DICE),STUDIO_DICE_P=RP(STUDIO_DICE),STUDIO_FRAMES_P=RP(STUDIO_FRAMES);
  const CATALOG=Object.freeze([...ENTRIES,...LEGACY_P,...COLLECTION_P,...REACTIONS_P,...SIGNATURE_P,OWNER_FRAME,...ELEMENT_P,...STUDIO_DICE_P,...STUDIO_FRAMES_P]);
  // 33.22.0: frames shelved by tier, cheapest first inside each tier
  const FRAME_TIERS=Object.freeze(['common','rare','epic','legendary']);
  const FRAME_ORDER=Object.freeze(CATALOG.filter(i=>i.type==='frame').sort((a,b)=>FRAME_TIERS.indexOf(a.tier||a.rarity)-FRAME_TIERS.indexOf(b.tier||b.rarity)||a.price-b.price).map(i=>i.id));
  // 33.9.10: the identity colours left the shelves (what you own still works);
  // frames, carrom strikers and billiards cues came in.
  // What the 31.0.0 storefront shows: every design with its own look, no
  // retired pieces and no second copy of an identical shape or material.
  // 33.24.0: the shelves were tidied: look-alike dice, a second «يا ساتر», a second tomato, a second grinning devil
  // and the six plain «✦» phrases left the shop. Whoever owns them keeps them in «خزانتي».
  const OFF_SHELF=Object.freeze(['dice-porcelain','dice-smoke','dice-milled','phrase-club-1','phrase-club-2','phrase-club-3','phrase-club-4','phrase-club-5','phrase-club-6','phrase-shock','move-tomato','emote-devil']);
  const STOREFRONT=Object.freeze([
    ...ENTRIES.map(i=>i.id),
    ...STUDIO_DICE.map(i=>i.id),
    ...SIGNATURE_COLLECTION.filter(i=>i.type!=='frame').map(i=>i.id),
    ...ELEMENT_DICE.map(i=>i.id),
    ...FRAME_ORDER,
    'ludo-royal','ludo-crystal','ludo-gold','ludo-onyx',
    // 33.22.0: «رص البلوكات» left the home page for «احتكار»; its block looks stay with whoever owns them
    'striker-classic','striker-ruby','striker-ocean','striker-gold','striker-galaxy','striker-falcon',
    'cue-classic','cue-ebony','cue-desert','cue-neon','cue-dragon','cue-royal',
    'pawn-classic','pawn-character','pawn-atlas','pawn-rook','pawn-lance','pawn-amethyst','pawn-orb','pawn-orbit','pawn-lotus','pawn-crown','pawn-monolith',
    'character-fox','character-cat','character-racer','character-robot','character-diver','character-princess','character-viking','character-gladiator','character-fairy','character-astronaut','character-cyber','character-samurai',
    'deck-classic','deck-four','deck-night','deck-emerald','deck-royal',
    'dice-studio','dice-porcelain','dice-smoke','dice-nebula','dice-oxblood','dice-milled','dice-crystal','dice-obsidian','dice-gold',
    'table-club','table-gallery','table-nocturne','table-botanic','table-royal','table-majlis',
    'jboard-neon','jboard-gold','jboard-emerald','jboard-marble','jboard-carbon','jboard-royal','jboard-majlis',
    'board-forest','board-cyber','board-lava','board-galaxy','board-royal',
    'snake-wild','snake-aurora','snake-ice','snake-toxic','snake-gold','snake-plasma','snake-sovereign',
    ...REACTIONS.map(item=>item.id),
    'trail-pencil','trail-ripple','trail-comet','trail-meteor','trail-echo','trail-plasma',
    'victory-studio','victory-aurora','victory-nova','victory-bloom','victory-royal','victory-orbit',
    'title-player','title-fazaa','title-quick','title-puzzles','title-tactician','title-virtuoso','title-legend','title-starfinder','title-pathmaster','title-manager'
  ].filter(id=>!OFF_SHELF.includes(id)));
  const isReaction=item=>Boolean(item)&&REACTION_TYPES.includes(item.type);
  const reactionOf=value=>{const id=LEGACY_REACTIONS[value]||value;return REACTIONS_P.find(item=>item.id===id)||null;};
  const SLOTS=['entry','character','pawn','dice','board','table','jboard','deck','snake','trail','victory','title','stage','frame','striker','cue','ludoset','blockset'];
  // A full royal look uses five distinct slots. Frames and dice in the regular offers stay independent.
  const REGALIA=Object.freeze([
    {"id":"crown-regent","name":"عرش الياقوت","collection":"regalia","color":"#83b5ff","items":["entry-regent","dice-sapphire","frame-crown","ludo-gold","victory-royal"],"description":"دخول ملكي مع نرد وإطار وقطع لودو واحتفال فوز."},
    {"id":"crown-steed","name":"فارس الظل","collection":"regalia","color":"#c2a8ff","items":["entry-steed","dice-shadow","frame-eclipse","ludo-onyx","victory-nova"],"description":"دخول ملكي مع نرد وإطار وقطع لودو واحتفال فوز."},
    {"id":"crown-soar","name":"صقر الرمال","collection":"regalia","color":"#ffce86","items":["entry-soar","dice-sandstone","frame-sandstone","ludo-gold","victory-orbit"],"description":"دخول ملكي مع نرد وإطار وقطع لودو واحتفال فوز."},
    {"id":"crown-diwan","name":"عزّ الدار","collection":"regalia","color":"#ffbc85","items":["entry-diwan","dice-dune","frame-dune","ludo-royal","victory-royal"],"description":"دخول ملكي مع نرد وإطار وقطع لودو واحتفال فوز."},
    {"id":"crown-rose","name":"تاج الجوري","collection":"regalia","color":"#ff84a5","items":["entry-rose","dice-burgundy","frame-burgundy","ludo-crystal","victory-bloom"],"description":"دخول ملكي مع نرد وإطار وقطع لودو واحتفال فوز."},
    {"id":"crown-iris","name":"فراشة النجوم","collection":"regalia","color":"#bd95ff","items":["entry-iris","dice-astral","frame-astral","ludo-onyx","victory-nova"],"description":"دخول ملكي مع نرد وإطار وقطع لودو واحتفال فوز."},
    {"id":"crown-lulu","name":"لؤلؤة الزمرد","collection":"regalia","color":"#78efc6","items":["entry-lulu","dice-malachite","frame-wingjade","ludo-gold","victory-orbit"],"description":"دخول ملكي مع نرد وإطار وقطع لودو واحتفال فوز."},
    {"id":"crown-swan","name":"بجعة الصقيع","collection":"regalia","color":"#9fd9ff","items":["entry-swan","dice-glacier","frame-glacier","ludo-crystal","victory-aurora"],"description":"دخول ملكي مع نرد وإطار وقطع لودو واحتفال فوز."},
  ].map(b=>Object.freeze({...b,items:Object.freeze(b.items),discount:.25})));
  // Alternating Riyadh calendar months. Only the featured pair and its signature gift go on sale.
  const MONTHLY=Object.freeze([
    {id:'edition-frost',name:'ليالي البلّور',items:['move-tribute-frost','move-tribute-emerald']},
    {id:'edition-orbit',name:'مدار الذهب',items:['move-tribute-orbit','move-tribute-oud']}
  ].map(set=>Object.freeze({...set,discount:.12,items:Object.freeze(set.items)})));
  function edition(now=Date.now()){
    const key=riyadhDay(now).slice(0,7),[year,month]=key.split('-').map(Number);
    return {...MONTHLY[month%2],key,endsAt:Date.UTC(year,month,1)-10800000};
  }
  function forSale(id,now=Date.now()){
    if(id!=='move-tribute-frost'&&id!=='move-tribute-orbit')return true;
    return edition(now).items[0]===id;
  }
  function findSet(id,now){
    const regular=REGALIA.find(b=>b.id===id)||BUNDLES.find(b=>b.id===id);
    if(regular)return regular;
    const set=edition(now);
    if(set.id===id)return set;
    if(MONTHLY.some(s=>s.id===id))throw new Error('season_closed');
  }
  const BUNDLES=Object.freeze([
    {"id":"desk-berry","name":"البرغندي","description":"نرد برغندي ساتان مع تقييم الأداء وعبارة وقّع هنا.","color":"#ffadc7","collection":"desk","items":["dice-burgundy","move-desk-mark","phrase-desk-signed"]},
    {"id":"desk-polar","name":"ليلة قطبية","description":"نرد التيتانيوم مع حركة التحميل وعبارة صحّني.","color":"#bdeeff","collection":"desk","items":["dice-glacier","move-desk-delay","phrase-desk-alarm"]},
    {"id":"desk-oasis","name":"ذهب الصحراء","description":"نرد شمبانيا الصحراء مع حركة الجمهور وعبارة المدرجات.","color":"#ffe093","collection":"desk","items":["dice-sandstone","move-desk-popcorn","phrase-desk-spectator"]},
    {"id":"desk-ruby","name":"سوار البرغندي","description":"إطار برغندي وعبارتان للقهوة وطول الأعذار.","color":"#ffadc7","collection":"desk","items":["frame-burgundy","phrase-desk-sugar","phrase-desk-podcast"]},
    {"id":"desk-ice","name":"هالة القطب","description":"إطار قطبي وعبارتان عن المنافسة والخطة.","color":"#bdeeff","collection":"desk","items":["frame-glacier","phrase-desk-snowday","phrase-desk-mirror"]},
    {"id":"desk-gold","name":"تاج الرمال","description":"إطار ذهبي وعبارتان عن التدريب والمحاولة.","color":"#ffe093","collection":"desk","items":["frame-sandstone","phrase-desk-like","phrase-desk-practice"]},
    {"id":"desk-tease","name":"غرفة الفار","description":"مراجعة اللقطة ومناديل وعبارتان للطقطقة.","color":"#83f5d3","collection":"desk","items":["move-desk-review","move-desk-tissue","phrase-desk-wifi","phrase-desk-receipt"]},
    {"id":"desk-back","name":"عودة للقاعدة","description":"بوابة العودة وثلاث عبارات لجلسات لودو.","color":"#a0ccff","collection":"desk","items":["move-desk-exit","phrase-desk-ticket","phrase-desk-taxi","phrase-desk-sixcase"]},
    {id:'studio-dunes',name:'رمال الذهب',description:'أحجار لودو ذهبية ونرد الضوء مع احتفال ملكي.',color:'#f4bb58',collection:'studio',items:['ludo-gold','dice-light','victory-royal']},
    {id:'studio-lagoon',name:'خليج اللؤلؤ',description:'أحجار الكريستال ونرد الماء وأثر التموج.',color:'#4cd9ef',collection:'studio',items:['ludo-crystal','dice-water','trail-ripple']},
    {id:'studio-midnight',name:'ليلة الكسوف',description:'أحجار الأونيكس ونرد الظل واحتفال نوفا.',color:'#bb96ff',collection:'studio',items:['ludo-onyx','dice-shadow','victory-nova']},
    {id:'club-banter',name:'جلسة طقطقة',description:'ميت ضحك، طقطقة، كانت قريبة وتحية الحلبة.',color:'#ffd166',items:['emote-wheeze','emote-troll','phrase-nice-try','move-wave']},
    {id:'club-spotlight',name:'دخول البطل',description:'هوية الشفق، تحت الأضواء وسلام يا بطل.',color:'#bda0f4',items:['stage-aurora','move-spotlight','move-salute']},

    {id:'atelier-club',name:'مجموعة النادي',description:'جوز داكن، حجر الحصن، نرد العقيق وأثر الشهاب.',color:'#bb865a',collection:'atelier-30',items:['pawn-rook','dice-oxblood','table-club','trail-meteor']},
    {id:'atelier-gallery',name:'مجموعة المعرض',description:'لوحة عاجية، حجر المدار، نرد مشغول واحتفال نوفا.',color:'#d4c4a3',collection:'atelier-30',items:['pawn-orbit','dice-milled','table-gallery','victory-nova']},
    {id:'atelier-botanic',name:'مجموعة الحديقة',description:'يشم وزجاج اللوتس وتموّج الضوء وبتلات الفوز.',color:'#77b7a1',collection:'atelier-30',items:['pawn-lotus','table-botanic','trail-ripple','victory-bloom']},
    {id:'reactor-set',name:'مجموعة المفاعل',description:'ثعابين ونرد وحلبة وأثر حركة بهوية كهربائية واحدة.',color:'#57d9ff',items:['snake-toxic','dice-nebula','board-cyber','trail-comet']},
    {id:'aurora-set',name:'مجموعة الكريستال',description:'أفعى شفقية وحجر جمشت ونرد كريستالي مع احتفال خاص.',color:'#88daca',items:['snake-aurora','pawn-amethyst','dice-crystal','victory-aurora']},
    {id:'royal-set',name:'مجموعة التتويج',description:'حجر ونرد وحلبة وطاولة ملكية مع نجوم الفوز.',color:'#f4cb79',items:['pawn-gold','dice-gold','board-royal','table-royal','victory-royal']},
    {id:'react-fans',name:'باقة المشجّع',description:'رايق، انفجر مخي، طيران وعبارة ضربة معلّم.',color:'#5ec8ff',collection:'reactions-31',items:['emote-cool','emote-mind','emote-rocket','phrase-pro']},
    {id:'react-banter',name:'باقة الطقطقة',description:'يا حظك، ورّطت نفسك، ما فيه رحمة مع اسكت وشرير.',color:'#b16bff',collection:'reactions-31',items:['phrase-lucky','phrase-trap','phrase-nomercy','emote-shh','emote-devil']},
    {id:'heroes-set',name:'مجموعة المحاربين',description:'الساموراي والفايكنج والمصارع: ثلاث خوذ أسطورية للسلم والثعبان والبلوت.',color:'#d9b25a',collection:'heroes-32',items:['character-samurai','character-viking','character-gladiator']},
    {id:'baloot-set',name:'مجموعة المجلس',description:'ورق الذهب الأسود والزمرد وأربعة ألوان لطاولة البلوت.',color:'#e3b450',collection:'baloot-32',items:['deck-royal','deck-emerald','deck-four']},
    {id:'react-show',name:'باقة الاستعراض',description:'ألعاب نارية وصاعقة ومطر ذهبي مع إيموجي الملك.',color:'#ffc94d',collection:'reactions-31',items:['move-fireworks','move-lightning','move-goldrain','emote-crown']}
  ].map(b=>Object.freeze({...b,items:Object.freeze(b.items),discount:.25})));
  const OBJECTIVES=Object.freeze([
    {id:'daily-play',kind:'daily',name:'ثلاث جولات اليوم',description:'أكمل 3 جولات من أي لعبة.',metric:'games',goal:3,coins:30},
    {id:'daily-win',kind:'daily',name:'ثلاث انتصارات',description:'اربح 3 جولات اليوم.',metric:'wins',goal:3,coins:40},
    {id:'daily-variety',kind:'daily',name:'غيّر الحلبة',description:'أكمل جولة في لعبتين مختلفتين اليوم.',metric:'variety',goal:2,coins:40},
    {id:'weekly-play',kind:'weekly',name:'أسبوع من التحدّي',description:'أكمل 12 جولة هذا الأسبوع.',metric:'games',goal:12,coins:130},
    {id:'weekly-win',kind:'weekly',name:'سلسلة الانتصارات',description:'اربح 8 جولات هذا الأسبوع.',metric:'wins',goal:8,coins:120},
    {id:'weekly-online',kind:'weekly',name:'خصوم حقيقيون',description:'أكمل 3 مباريات أونلاين بنتائج موثّقة.',metric:'online',goal:3,coins:160},
    {id:'first-win',kind:'achievement',name:'الانتصار الأول',description:'حقق أول فوز لك.',metric:'wins',goal:1,coins:25},
    {id:'ten-games',kind:'achievement',name:'بداية المشوار',description:'أكمل 10 جولات.',metric:'games',goal:10,coins:60},
    {id:'fifty-games',kind:'achievement',name:'أسطورة النيون',description:'أكمل 50 جولة وافتح اللقب الحصري.',metric:'games',goal:50,coins:180,item:'title-legend'},
    {id:'hundred-games',kind:'achievement',name:'مئة تحدٍّ',description:'أكمل 100 جولة.',metric:'games',goal:100,coins:350},
    {id:'collector',kind:'achievement',name:'خزانة الكنوز',description:'امتلك 10 إضافات مدفوعة مختلفة.',metric:'collection',goal:10,coins:150},
    {id:'online-winner',kind:'achievement',name:'بطل المنافسة',description:'اربح 5 مباريات أونلاين موثّقة.',metric:'rankedWins',goal:5,coins:150}
  ].map(Object.freeze));
  const GAME_IDS=['fest-derby','fest-auction','fest-sketch','fest-market','fest-spy','snakes','monopoly','jackaroo','quiz','memory','reaction','logic','puzzle','accuracy','dice','zahra','serpent','jewels','paths','sudoku','baloot','focus','cipher','wordbomb','chaos','hockey','billiards','carrom','tanks','pegs','domino'];
  // 33.2.0: a Baloot mission every day and one more game that changes daily
  const GAME_MISSIONS=Object.freeze([
    ['baloot','games',2,60,'جلسة بلوت','العب صكّتين بلوت كاملة اليوم.'],['baloot','wins',1,80,'صكّة لك','اربح صكّة بلوت اليوم.'],
    ['snakes','games',2,50,'الثعابين والسلالم','العب جولتين في الثعابين والسلالم اليوم.'],['zahra','games',2,50,'طاولة لودو','العب جولتين لودو اليوم.'],
    ['quiz','games',2,50,'تحدي الأسئلة','العب مباراتين في تحدي الأسئلة اليوم.'],['jackaroo','games',2,50,'جاكارو','العب جولتين جاكارو اليوم.'],
    ['dice','wins',1,70,'سباق النرد','اربح جولة في تحدي النرد اليوم.'],['serpent','games',3,50,'حلبة الثعابين','العب 3 جولات في حلبة الثعابين اليوم.'],
    ['snakes','wins',1,70,'أول من يوصل','اربح جولة في الثعابين والسلالم اليوم.'],['sudoku','games',1,50,'سودوكو أونلاين','العب مباراة سودوكو أونلاين اليوم.'],
    // 33.6.0: the new games have missions too
    ['chaos','games',2,50,'طاولة أونو','أكمل مباراتين أونو اليوم.'],['wordbomb','games',2,50,'صيد الكلمات','العب مباراتين في صيد الكلمات اليوم.'],['cipher','wins',1,70,'فك الشفرة','افُز بمباراة في ساحة الشفرات اليوم.']
    ,['hockey','games',2,50,'موعد الهوكي','أكمل مواجهتي هوكي اليوم.'],['focus','games',2,50,'تركيزك يصنع الفارق','أكمل مواجهتي تركيز اليوم.']
    // 33.9.0: billiards
    ,['billiards','games',2,50,'طاولة البلياردو','العب مباراتين بلياردو اليوم.']
  ].map(([game,metric,goal,coins,name,description])=>Object.freeze({id:'day-'+game+(metric==='wins'?'-win':'-play'),game,metric,goal,coins,name,description})));
  function gameMissionsFor(day){
    const n=Math.floor(Date.parse(day+'T00:00:00Z')/86400000)||0,baloot=GAME_MISSIONS.filter(m=>m.game==='baloot'),others=GAME_MISSIONS.filter(m=>m.game!=='baloot');
    return [baloot[n%baloot.length],others[n%others.length]];
  }
  const COSMETIC_STYLES=Object.freeze({
    ...Object.fromEntries([...ELEMENT_DICE,...STUDIO_DICE].map(i=>[i.id,{'--die-color':i.body,'--die-highlight':i.color,'--die-shade':i.body,'--die-pip':i.pip,'--die-pip-light':i.color,'--die-edge':i.color,'--die-radius':'14%','--die-pip-radius':'50%'}])),
    'dice-eclipse':{"--die-color": "#111c2c", "--die-highlight": "#657a93", "--die-shade": "#050912", "--die-pip": "#f4dab0", "--die-pip-light": "#d8b178", "--die-edge": "#d8b178", "--die-radius": "10%", "--die-pip-radius": "17%"},
    'dice-tide':{"--die-color": "#124d70", "--die-highlight": "#79d6e4", "--die-shade": "#062132", "--die-pip": "#d5fff3", "--die-pip-light": "#7ce6df", "--die-edge": "#7ce6df", "--die-radius": "17%", "--die-pip-radius": "50%"},
    'dice-sakura':{"--die-color": "#efe1e0", "--die-highlight": "#fffaf7", "--die-shade": "#a27387", "--die-pip": "#843b63", "--die-pip-light": "#d28caa", "--die-edge": "#d28caa", "--die-radius": "19%", "--die-pip-radius": "50%"},
    'dice-forge':{"--die-color": "#2c1b1a", "--die-highlight": "#a36847", "--die-shade": "#110b0c", "--die-pip": "#ffdb9a", "--die-pip-light": "#df713b", "--die-edge": "#df713b", "--die-radius": "7%", "--die-pip-radius": "12%"},
    'dice-astral':{"--die-color": "#302653", "--die-highlight": "#a095d3", "--die-shade": "#100e26", "--die-pip": "#f3eaff", "--die-pip-light": "#a9baff", "--die-edge": "#a9baff", "--die-radius": "13%", "--die-pip-radius": "20%"},
    'dice-arabesque':{"--die-color": "#e8dfc7", "--die-highlight": "#fff9e8", "--die-shade": "#9c855b", "--die-pip": "#165b60", "--die-pip-light": "#b38b42", "--die-edge": "#b38b42", "--die-radius": "10%", "--die-pip-radius": "15%"},
    'stage-club':{'--club-accent':'#78d6bf','--club-surface':'#112c35'},
    'stage-aurora':{'--club-accent':'#bda0f4','--club-surface':'#292043'},
    'stage-oasis':{'--club-accent':'#7ed6ac','--club-surface':'#143b31'},
    'stage-solar':{'--club-accent':'#e7bd78','--club-surface':'#382d1b'},

    'dice-studio':{'--die-color':'#eee8da','--die-highlight':'#fffdf4','--die-shade':'#b9aa8f','--die-pip':'#182027','--die-pip-light':'#465158','--die-edge':'#b8a484','--die-radius':'18%','--die-pip-radius':'50%'},
    'dice-smoke':{'--die-color':'#39454c','--die-highlight':'#a8b8ba','--die-shade':'#10191f','--die-pip':'#f2dfb9','--die-pip-light':'#fff9e9','--die-edge':'#94a9ae','--die-radius':'12%','--die-pip-radius':'50%'},
    'dice-oxblood':{'--die-color':'#842c39','--die-highlight':'#d98489','--die-shade':'#300f1b','--die-pip':'#fff3dc','--die-pip-light':'#fff','--die-edge':'#d29b78','--die-radius':'21%','--die-pip-radius':'50%'},
    'dice-milled':{'--die-color':'#aab7bb','--die-highlight':'#f5fbf9','--die-shade':'#3f535b','--die-pip':'#1b252b','--die-pip-light':'#56686d','--die-edge':'#d0d7d3','--die-radius':'7%','--die-pip-radius':'20%'},
    'table-club':{'--table-look':'none'},'table-majlis':{'--table-look':'none'},'table-gallery':{'--table-look':'none'},'table-nocturne':{'--table-look':'none'},'table-botanic':{'--table-look':'none'},
    'trail-pencil':{'--trail-color':'#e5d6b8'},'trail-ripple':{'--trail-color':'#7bd0be'},'trail-meteor':{'--trail-color':'#f4b36c'},'trail-echo':{'--trail-color':'#94b4e5'},
    'dice-porcelain':{'--die-color':'#eee8d9','--die-highlight':'#fffef9','--die-shade':'#b7a37c','--die-pip':'#24313b','--die-pip-light':'#546575','--die-edge':'#d8bd82','--die-radius':'21%','--die-pip-radius':'50%'},
    'dice-crystal':{'--die-color':'#208b7b','--die-highlight':'#a5f1d9','--die-shade':'#0b3b3b','--die-pip':'#d6fff1','--die-pip-light':'#ffffff','--die-edge':'#85ebd0','--die-radius':'7%','--die-pip-radius':'12%'},
    'dice-obsidian':{'--die-color':'#17212b','--die-highlight':'#566573','--die-shade':'#080d14','--die-pip':'#ebc677','--die-pip-light':'#fff0bb','--die-edge':'#bd9860','--die-radius':'11%','--die-pip-radius':'22%'},
    'dice-ivory':{'--die-color':'#f3eee3','--die-highlight':'#ffffff','--die-shade':'#c7bda8','--die-pip':'#08101f','--die-pip-light':'#344257'},
    'dice-midnight':{'--die-color':'#202c40','--die-highlight':'#526982','--die-shade':'#101a2a','--die-pip':'#f6ecd9','--die-pip-light':'#ffffff'},
    'dice-copper':{'--die-color':'#ce9564','--die-highlight':'#ffe0b5','--die-shade':'#744122','--die-pip':'#23150c','--die-pip-light':'#50331d'},
    'dice-aurora':{'--die-color':'#a78bdd','--die-highlight':'#eadfff','--die-shade':'#68528e','--die-pip':'#241537','--die-pip-light':'#463255'},
    'dice-gold':{'--die-color':'#e3b65e','--die-highlight':'#fff2bc','--die-shade':'#8c611f','--die-pip':'#291c05','--die-pip-light':'#4e3b0d'},
    'dice-nebula':{'--die-color':'#245797','--die-highlight':'#73b8eb','--die-shade':'#123353','--die-pip':'#f3f4e7','--die-pip-light':'#ffffff'},
    'dice-ruby':{'--die-color':'#a32f50','--die-highlight':'#ef94af','--die-shade':'#542036','--die-pip':'#fff3e0','--die-pip-light':'#ffffff'},
    'board-forest':{'--arena-board-filter':'none'},'board-ocean':{'--arena-board-filter':'hue-rotate(-18deg) saturate(1.4)'},
    'board-sand':{'--arena-board-filter':'hue-rotate(145deg) saturate(.7) sepia(.22)'},'board-twilight':{'--arena-board-filter':'hue-rotate(35deg) saturate(1.35)'},
    'board-royal':{'--arena-board-filter':'hue-rotate(150deg) saturate(.75) brightness(1.12)'},'board-cyber':{'--arena-board-filter':'hue-rotate(-32deg) saturate(1.7)'},
    'table-walnut':{'--table-look':'none'},'table-slate':{'--table-look':'saturate(.25) brightness(.85)'},'table-emerald':{'--table-look':'hue-rotate(70deg)'},
    'table-midnight':{'--table-look':'hue-rotate(170deg) brightness(.72)'},'table-royal':{'--table-look':'hue-rotate(260deg) saturate(1.15)'},'table-cyber':{'--table-look':'hue-rotate(195deg) saturate(.8)'},
    'pawn-classic':{'--pawn-look':'none'},'pawn-jade':{'--pawn-look':'drop-shadow(0 0 7px #55ffbc) brightness(1.15)'},
    'pawn-amethyst':{'--pawn-look':'drop-shadow(0 0 7px #d17cff) brightness(1.22)'},'pawn-gold':{'--pawn-look':'drop-shadow(0 0 7px #ffd15a) brightness(1.3)'},
    'pawn-onyx':{'--pawn-look':'drop-shadow(0 0 5px #e7b363) brightness(.7)'},'pawn-prism':{'--pawn-look':'drop-shadow(0 0 7px #b7f8ff) hue-rotate(32deg) brightness(1.25)'},
    'pawn-orb':{'--pawn-look':'none'},'pawn-crown':{'--pawn-look':'none'},
    'trail-none':{'--trail-color':'#20ccff'},'trail-comet':{'--trail-color':'#4ce6ff'},'trail-plasma':{'--trail-color':'#e777ff'}
  });
  const finite=n=>Math.max(0,Math.min(100000000,Math.floor(Number(n)||0)));
  function period(raw={}){raw=raw&&typeof raw==='object'?raw:{};const byGame={};for(const game of GAME_IDS){const row=raw.byGame?.[game];if(row&&typeof row==='object'&&(row.g||row.w))byGame[game]={g:finite(row.g),w:finite(row.w)}}return {key:String(raw.key||'').slice(0,10),games:finite(raw.games),wins:finite(raw.wins),online:finite(raw.online),variety:[...new Set(Array.isArray(raw.variety)?raw.variety:[])].filter(x=>GAME_IDS.includes(x)),byGame,claimed:[...new Set(Array.isArray(raw.claimed)?raw.claimed:[])].filter(x=>OBJECTIVES.some(o=>o.id===x)||GAME_MISSIONS.some(o=>o.id===x))}}
  // 33.9.4: games and wins of each game, for the trophies
  function cleanStats(raw){const out={};if(raw&&typeof raw==='object')for(const id of GAME_IDS){const r=raw[id];if(Array.isArray(r))out[id]=[finite(r[0]),Math.min(finite(r[0]),finite(r[1]))]}return out}
  function normalize(raw={}){
    raw=raw&&typeof raw==='object'?raw:{};
    const free=CATALOG.filter(i=>i.price===0&&!i.source).map(i=>i.id);
    const owned=[...new Set([...free,...(Array.isArray(raw.owned)?raw.owned:[])])].filter(id=>CATALOG.some(i=>i.id===id));
    const equipped={entry:'entry-none',character:'character-fox',pawn:'pawn-classic',dice:'dice-ivory',board:'board-forest',table:'table-walnut',jboard:'jboard-neon',deck:'deck-classic',snake:'snake-wild',trail:'trail-none',victory:'victory-classic',title:'title-player',stage:'stage-club',frame:'frame-none',striker:'striker-classic',cue:'cue-classic',ludoset:'ludo-royal',blockset:'blocks-jewel'};
    // 33.7.0: a table that used to dress the Jackaroo board brings its Jackaroo board along
    for(const [table,board] of [['table-royal','jboard-royal'],['table-majlis','jboard-majlis'],['table-cyber','jboard-carbon']])if(owned.includes(table)&&!owned.includes(board))owned.push(board);
    for(const [type,id] of Object.entries(raw.equipped||{}))if(SLOTS.includes(type)&&owned.includes(id)&&CATALOG.some(i=>i.id===id&&i.type===type))equipped[type]=id;
    const xp=finite(raw.xp),rankedXP=finite(raw.rankedXP);
    return {version:12,dailyDay:String(raw.dailyDay||''),dailyStreak:Math.min(7,finite(raw.dailyStreak)),name:String(raw.name||'لاعب العباقرة').replace(/[<>\u0000-\u001f]/g,'').trim().slice(0,24)||'لاعب العباقرة',xp,rankedXP,coins:raw.coins==null?100:finite(raw.coins),gems:raw.gems==null?3:Math.min(100000,finite(raw.gems)),wins:finite(raw.wins),losses:finite(raw.losses),games:finite(raw.games),stats:cleanStats(raw.stats),rankedWins:finite(raw.rankedWins),rankedLosses:finite(raw.rankedLosses),level:Math.floor(xp/1000)+1,rank:rankedXP>=20000?'Diamond':rankedXP>=8000?'Gold':rankedXP>=2500?'Silver':'Bronze',owned,equipped,receipts:Array.isArray(raw.receipts)?raw.receipts.filter(x=>typeof x==='string').slice(-300):[],checkouts:Array.isArray(raw.checkouts)?raw.checkouts.slice(-60).filter(row=>row&&typeof row.id==='string'&&/^[a-zA-Z0-9_-]{16,80}$/.test(row.id)&&Array.isArray(row.ids)&&row.ids.length>0&&row.ids.length<=12&&row.ids.every(id=>CATALOG.some(item=>item.id===id))&&Number.isSafeInteger(row.price)&&row.price>=0).map(row=>({id:row.id,ids:[...row.ids],price:row.price})):[],practiceDay:String(raw.practiceDay||''),practiceCount:finite(raw.practiceCount),missions:{daily:period(raw.missions?.daily),weekly:period(raw.missions?.weekly)},achievements:[...new Set(Array.isArray(raw.achievements)?raw.achievements:[])].filter(x=>OBJECTIVES.some(o=>o.id===x&&o.kind==='achievement')),stakes:cleanStakes(raw.stakes),stakeDay:String(raw.stakeDay||''),stakeNet:Number.isSafeInteger(raw.stakeNet)?raw.stakeNet:0};
  }
  // 33.43.0: «مبلغ اللعب» — a player puts coins on a match. Prizes go by place, in whole coins:
  // the first takes double the stake, the second gets the stake back, the third 40% of it (with four
  // players or more). The last place takes nothing. Coins only; they never leave the game.
  const STAKES=Object.freeze([0,50,100,250,500,1000]),STAKE_PRIZES=Object.freeze([2,1,0.4]),STAKE_MIN_MS=15000,STAKE_DAY_CAP=20000,STAKE_OPEN_MAX=3;
  const STAKE_ID=/^stake:[a-zA-Z0-9:_.-]{6,120}$/;
  function stakePrizes(stake,seats){const n=Math.max(2,Math.min(8,Math.floor(Number(seats)||2))),s=Math.max(0,Math.floor(Number(stake)||0));return STAKE_PRIZES.slice(0,Math.min(STAKE_PRIZES.length,n-1)).map(m=>Math.round(s*m))}
  function cleanStakes(list){return Array.isArray(list)?list.filter(t=>t&&typeof t.id==='string'&&STAKE_ID.test(t.id)&&GAME_IDS.includes(t.game)&&STAKES.includes(t.stake)&&t.stake>0&&Number.isSafeInteger(t.seats)&&t.seats>=2&&t.seats<=8&&Number.isFinite(t.at)).slice(-STAKE_OPEN_MAX).map(t=>({id:t.id,game:t.game,stake:t.stake,seats:t.seats,at:t.at})):[]}
  function openStake(raw,{id,game,stake,seats,now=Date.now()}={}){
    const p=normalize(raw),ticket='stake:'+String(id||'').slice(0,120),s=Number(stake),n=Number(seats);
    if(!STAKE_ID.test(ticket)||!GAME_IDS.includes(game)||!STAKES.includes(s)||s<=0||!Number.isSafeInteger(n)||n<2||n>8)throw new Error('invalid_stake');
    if(p.receipts.includes(ticket)||p.stakes.some(t=>t.id===ticket))return p;
    if(p.coins<s)throw new Error('رصيدك ما يكفي لهذا المبلغ');
    p.coins-=s;p.stakes=[...p.stakes,{id:ticket,game,stake:s,seats:n,at:now}].slice(-STAKE_OPEN_MAX);
    return normalize(p);
  }
  function closeStake(raw,{id,place,win=false,draw=false,now=Date.now()}={}){
    const p=normalize(raw),ticket='stake:'+String(id||'').slice(0,120);
    if(p.receipts.includes(ticket))return p;
    const open=p.stakes.find(t=>t.id===ticket);if(!open)throw new Error('stake_missing');
    const at=Number.isSafeInteger(Number(place))&&Number(place)>=1&&Number(place)<=open.seats?Number(place):win===true?1:open.seats;
    let award=draw===true?open.stake:stakePrizes(open.stake,open.seats)[at-1]||0; // a draw gives the stake back
    if(now-open.at<STAKE_MIN_MS)award=Math.min(award,open.stake); // too quick for a real match: the stake comes back, nothing more
    const day=riyadhDay(now);if(p.stakeDay!==day){p.stakeDay=day;p.stakeNet=0}
    if(award>open.stake)award=open.stake+Math.min(award-open.stake,Math.max(0,STAKE_DAY_CAP-p.stakeNet));
    p.stakeNet+=award-open.stake;p.coins+=award;p.stakes=p.stakes.filter(t=>t.id!==ticket);p.receipts.push(ticket);
    return normalize(p);
  }
  function reward(raw,{id,game,win=false,draw=false,verified=false,now=Date.now()}={}){
    const p=normalize(raw),receipt=String(id||'').slice(0,160);
    if(!receipt||!GAME_IDS.includes(game))throw new Error('invalid_result');
    if(p.receipts.includes(receipt))return p;
    const day=riyadhDay(now);
    if(!verified){if(p.practiceDay!==day){p.practiceDay=day;p.practiceCount=0}if(p.practiceCount>=20)return p;p.practiceCount++}
    const gain=verified?(win?250:80):(win?100:40);
    const tied=game==='jewels'&&draw===true&&!win;
    {const r=p.stats[game]||(p.stats[game]=[0,0]);r[0]++;if(win)r[1]++}p.xp+=gain;p.coins+=verified?(win?50:15):(win?20:8);if(verified&&win)p.gems=(p.gems||0)+1;p.games++;if(!tied)p[win?'wins':'losses']++;
    if(verified){p.rankedXP+=gain;if(!tied)p[win?'rankedWins':'rankedLosses']++}
    for(const kind of ['daily','weekly']){const key=kind==='daily'?riyadhDay(now):riyadhWeek(now);if(p.missions[kind].key!==key)p.missions[kind]=period({key});const m=p.missions[kind];m.games++;if(win)m.wins++;if(verified)m.online++;if(!m.variety.includes(game))m.variety.push(game);const row=m.byGame[game]||(m.byGame[game]={g:0,w:0});row.g++;if(win)row.w++}
    p.receipts.push(receipt);return normalize(p);
  }
  // 33.2.0: a server prize (the weekly Baloot cup), paid once per receipt
  function grant(raw,{id,coins=0,item=null}={}){
    const p=normalize(raw),receipt=String(id||'').slice(0,160),amount=finite(coins);
    if(!/^prize:[a-z0-9:_-]{3,150}$/.test(receipt)||amount>100000)throw new Error('invalid_prize');
    if(p.receipts.includes(receipt))return p;
    p.coins+=amount;if(item&&CATALOG.some(i=>i.id===item)&&!p.owned.includes(item))p.owned.push(item);
    p.receipts.push(receipt);return normalize(p);
  }
  function purchase(raw,id,{now=Date.now(),expectedPrice}={}){const p=normalize(raw),item=CATALOG.find(i=>i.id===id);if(!item)throw new Error('item_not_found');if(!p.owned.includes(id)){if(!forSale(id,now))throw new Error('season_closed');if(item.source)throw new Error('item_locked');if(item.retired)throw new Error('item_retired');const price=itemPrice(id,now);if(expectedPrice!=null&&expectedPrice!==price)throw new Error('price_changed');if(p.coins<price)throw new Error('insufficient_coins');p.coins-=price;p.owned.push(id)}if(!isReaction(item))p.equipped[item.type]=id;return normalize(p)}
  function equip(raw,id){const p=normalize(raw),item=CATALOG.find(i=>i.id===id);if(!item||!p.owned.includes(id))throw new Error('item_not_owned');if(!isReaction(item))p.equipped[item.type]=id;return normalize(p)}
  const DAILY_GIFTS=Object.freeze([30,40,50,60,75,90,120]);
  // 33.22.0: gems (الجواهر). A gem re-rolls the Ludo die once in a turn. They come from the daily
  // gift (more on day seven), from every online win, or as packs bought with coins.
  const DAILY_GEMS=Object.freeze([1,1,1,2,2,2,5]);
  const GEM_PACKS=Object.freeze([
    Object.freeze({id:'gems-5',gems:5,price:600,name:'حفنة جواهر'}),
    Object.freeze({id:'gems-15',gems:15,price:1600,name:'كيس جواهر'}),
    Object.freeze({id:'gems-40',gems:40,price:4000,name:'صندوق جواهر'})
  ]);
  const REROLL_GEMS=1;
  function buyGems(raw,id,{expectedPrice,requestId}={}){const p=normalize(raw),pack=GEM_PACKS.find(x=>x.id===id);if(!pack)throw new Error('item_not_found');if(expectedPrice!=null&&expectedPrice!==pack.price)throw new Error('price_changed');
    if(requestId!=null){
      if(typeof requestId!=='string'||!/^[a-zA-Z0-9_-]{16,80}$/.test(requestId))throw Error('invalid_request_id');
      const prefix='gemshop:'+requestId+':',old=p.receipts.find(r=>r.startsWith(prefix));
      if(old&&old!==prefix+id)throw Error('checkout_conflict');
      if(old)return p;
      p.receipts.push(prefix+id);
    }
    if(p.coins<pack.price)throw new Error('insufficient_coins');
    if(p.gems+pack.gems>100000)throw Error('gem_limit');
    p.coins-=pack.price;p.gems+=pack.gems;return normalize(p)}
  // spends gems once per receipt (a second call with the same receipt changes nothing)
  function spendGems(raw,{id,amount=REROLL_GEMS}={}){const p=normalize(raw),receipt='gems:'+String(id||'').slice(0,150),n=Number(amount);if(!/^gems:[a-zA-Z0-9:_.-]{3,150}$/.test(receipt)||!Number.isSafeInteger(n)||n<1||n>10)throw new Error('invalid_spend');if(p.receipts.includes(receipt))return p;if(p.gems<n)throw new Error('insufficient_gems');p.gems-=n;p.receipts.push(receipt);return normalize(p)}
  function riyadhDay(now=Date.now()){return new Date(now+10800000).toISOString().slice(0,10)}
  function riyadhWeek(now=Date.now()){const date=new Date(riyadhDay(now)+'T00:00:00Z');date.setUTCDate(date.getUTCDate()-(date.getUTCDay()+6)%7);return date.toISOString().slice(0,10)}
  // Keep the 33.39.1 offer calendar stable for open clients and saved price quotes.
  const dailyPool=CATALOG.filter(i=>i.drop!=='banter'&&!i.seal&&i.jewel==null&&STOREFRONT.includes(i.id)&&(i.basePrice??i.price)>=300&&!i.source&&!i.retired
    &&!ENTRIES.includes(i)&&!i.id.startsWith('move-tribute-')&&!STUDIO_DICE_P.includes(i)&&!STUDIO_FRAMES_P.includes(i)&&!i.id.startsWith('move-desk-'));
  function dailyOffer(now=Date.now()){
    const items=dailyPool,day=riyadhDay(now),index=Math.floor(Date.parse(day)/86400000)%items.length,item=items[index];
    return {id:item.id,price:Math.floor(item.price*.8),originalPrice:item.price,day};
  }
  function itemPrice(id,now=Date.now()){const item=CATALOG.find(i=>i.id===id);if(!item)throw new Error('item_not_found');const offer=dailyOffer(now);return offer.id===id?offer.price:item.price}
  function dailyStatus(raw,{now=Date.now()}={}){
    const p=normalize(raw),day=riyadhDay(now),claimed=p.dailyDay===day,consecutive=Date.parse(day)-Date.parse(p.dailyDay)===86400000;
    const streak=claimed?p.dailyStreak:consecutive?Math.min(7,p.dailyStreak+1):1;
    return {day,claimed,streak,coins:DAILY_GIFTS[streak-1],gems:DAILY_GEMS[streak-1],gifts:DAILY_GIFTS,gemGifts:DAILY_GEMS};
  }
  function claimDaily(raw,{now=Date.now()}={}){
    const p=normalize(raw),status=dailyStatus(p,{now});if(status.claimed)return p;
    return normalize({...p,coins:p.coins+status.coins,gems:(p.gems||0)+DAILY_GEMS[status.streak-1],dailyDay:status.day,dailyStreak:status.streak});
  }
  function objectives(raw,{now=Date.now()}={}){
    const p=normalize(raw);
    const rows=OBJECTIVES.map(o=>{const key=o.kind==='daily'?riyadhDay(now):o.kind==='weekly'?riyadhWeek(now):'lifetime',stored=p.missions[o.kind],m=stored?.key===key?stored:period(),claimed=o.kind==='achievement'?p.achievements.includes(o.id):m.claimed.includes(o.id);const current=o.kind==='achievement'?(o.metric==='collection'?p.owned.filter(id=>CATALOG.find(i=>i.id===id)?.price>0).length:p[o.metric]||0):o.metric==='variety'?m.variety.length:m[o.metric]||0;return {...o,key,current,claimed,ready:current>=o.goal&&!claimed}});
    const day=riyadhDay(now),today=p.missions.daily?.key===day?p.missions.daily:period();
    const games=gameMissionsFor(day).map(o=>{const row=today.byGame[o.game]||{g:0,w:0},current=o.metric==='wins'?row.w:row.g,claimed=today.claimed.includes(o.id);return {...o,kind:'daily',key:day,current,claimed,ready:current>=o.goal&&!claimed}});
    const at=rows.findIndex(o=>o.kind!=='daily');rows.splice(at<0?rows.length:at,0,...games);return rows;
  }
  function claimObjective(raw,id,{now=Date.now()}={}){
    const p=normalize(raw),o=objectives(p,{now}).find(o=>o.id===id);if(!o)throw new Error('objective_not_found');if(o.claimed)return p;if(!o.ready)throw new Error('objective_incomplete');
    if(o.kind==='achievement')p.achievements.push(id);else{if(p.missions[o.kind].key!==o.key)p.missions[o.kind]=period({key:o.key});p.missions[o.kind].claimed.push(id)}
    p.coins+=o.coins;if(o.item&&!p.owned.includes(o.item))p.owned.push(o.item);return normalize(p);
  }
  function bundleQuote(raw,id,{now=Date.now()}={}){
    const p=normalize(raw),bundle=findSet(id,now);if(!bundle)throw new Error('bundle_not_found');
    const missing=bundle.items.filter(id=>!p.owned.includes(id)),originalPrice=missing.reduce((total,id)=>total+itemPrice(id,now),0),price=Math.floor(originalPrice*(1-bundle.discount));
    return {id,missing,price,originalPrice,saving:originalPrice-price};
  }
  function purchaseBundle(raw,id,{now=Date.now(),expectedPrice}={}){
    const p=normalize(raw),quote=bundleQuote(p,id,{now}),bundle=findSet(id,now);if(expectedPrice!=null&&expectedPrice!==quote.price)throw new Error('price_changed');if(p.coins<quote.price)throw new Error('insufficient_coins');p.coins-=quote.price;p.owned.push(...quote.missing);for(const id of bundle.items){const item=CATALOG.find(i=>i.id===id);if(!isReaction(item))p.equipped[item.type]=id}return normalize(p);
  }
  function cartQuote(raw,ids,{now=Date.now()}={}){
    const p=normalize(raw);
    if(!Array.isArray(ids)||ids.length<1||ids.length>12||new Set(ids).size!==ids.length)throw new Error('invalid_cart');
    const items=ids.map(id=>{const item=CATALOG.find(item=>item.id===id);if(!item)throw new Error('item_not_found');const owned=p.owned.includes(id);if(!owned&&!forSale(id,now))throw new Error('season_closed');if(item.source&&!owned)throw new Error('item_locked');if(item.retired&&!owned)throw new Error('item_retired');return {id,type:item.type,price:owned?0:itemPrice(id,now),owned};});
    return {items,price:items.reduce((sum,item)=>sum+item.price,0),missing:items.filter(item=>!item.owned).map(item=>item.id)};
  }
  function purchaseCart(raw,ids,{now=Date.now(),expectedPrice,requestId}={}){
    const p=normalize(raw);
    if(typeof requestId!=='string'||!/^[a-zA-Z0-9_-]{16,80}$/.test(requestId))throw new Error('invalid_checkout_id');
    const previous=p.checkouts.find(row=>row.id===requestId);
    if(previous){if(JSON.stringify(previous.ids)!==JSON.stringify(ids)||previous.price!==expectedPrice)throw new Error('checkout_conflict');return p;}
    const quote=cartQuote(p,ids,{now});
    if(!Number.isSafeInteger(expectedPrice)||expectedPrice<0||expectedPrice!==quote.price)throw new Error('price_changed');
    if(p.coins<quote.price)throw new Error('insufficient_coins');
    p.coins-=quote.price;p.owned.push(...quote.missing);
    for(const item of quote.items)if(!REACTION_TYPES.includes(item.type))p.equipped[item.type]=item.id;
    p.checkouts.push({id:requestId,ids:[...ids],price:quote.price});
    return normalize(p);
  }
  function unlockJourney(raw,stars){const p=normalize(raw);for(const item of CATALOG)if(item.source==='journey'&&Number.isSafeInteger(stars)&&stars>=item.unlockStars&&!p.owned.includes(item.id))p.owned.push(item.id);return normalize(p);}
  // Hero characters by their short id (the value rooms exchange), the picture
  // in assets/heroes and the small face used as an avatar at card tables.
  const HERO_SIGNATURES=Object.freeze({"fox":{"id":"fox","entry":"السدو الذهبي","trail":"رمال المجلس","victory":"تحية الملثّم","effect":"dust","color":"#e8ba67","notes":[196,247,294,392],"cashPrice":0},"cat":{"id":"cat","entry":"ظل النينجا","trail":"شفرات الظل","victory":"تحية الظل","effect":"shuriken","color":"#e66e7c","notes":[440,330,660,880],"cashPrice":499},"robot":{"id":"robot","entry":"نبض المفاعل","trail":"دوائر كهربائية","victory":"نبض الانتصار","effect":"circuit","color":"#69e7ff","notes":[220,440,554,880],"cashPrice":699},"princess":{"id":"princess","entry":"قسم الفارس","trail":"بريق الدرع","victory":"رفعة النصر","effect":"shield","color":"#b9d5ea","notes":[262,330,392,523],"cashPrice":799},"fairy":{"id":"fairy","entry":"جناح الشمس","trail":"ريش ذهبي","victory":"تحليق الصقر","effect":"feather","color":"#ffce66","notes":[392,494,587,784],"cashPrice":999},"astronaut":{"id":"astronaut","entry":"بوابة النجوم","trail":"مدارات نجمية","victory":"مدار النصر","effect":"orbit","color":"#c8dbff","notes":[196,294,440,587],"cashPrice":1199},"racer":{"id":"racer","entry":"خط الانطلاق","trail":"شرر السرعة","victory":"احتفال خط النهاية","effect":"streak","color":"#ff756d","notes":[147,220,330,440],"cashPrice":699},"diver":{"id":"diver","entry":"لؤلؤ الأعماق","trail":"فقاعات مضيئة","victory":"موجة الأعماق","effect":"bubble","color":"#79ead7","notes":[330,494,659,988],"cashPrice":699},"viking":{"id":"viking","entry":"صاعقة الشمال","trail":"شرر البرق","victory":"ضربة الاحتفال","effect":"thunder","color":"#bed9f2","notes":[110,165,220,330],"cashPrice":899},"gladiator":{"id":"gladiator","entry":"دائرة المجد","trail":"شرارات برونزية","victory":"تحية المصارع","effect":"ember","color":"#ffbc7c","notes":[196,262,392,523],"cashPrice":899},"cyber":{"id":"cyber","entry":"اختراق النيون","trail":"أطياف رقمية","victory":"موجة النصر","effect":"prism","color":"#9fe5ff","notes":[277,415,554,831],"cashPrice":1499},"samurai":{"id":"samurai","entry":"قمر الساموراي","trail":"قوس القمر","victory":"قوس الانتصار","effect":"slash","color":"#ffe1a0","notes":[294,440,587,880],"cashPrice":1799}});
  const HEROES=Object.freeze(CATALOG.filter(i=>i.type==='character').map(i=>Object.freeze({id:i.id.slice(10),item:i.id,name:i.name,art:i.asset})));
  const heroOf=value=>{const id=String(value||'').replace(/^character-/,'');return HEROES.find(h=>h.id===id)||null;};
  // 33.29.0: characters are game pieces (snakes & ladders) only, never faces. Wherever a face has no photo it gets
  // a neutral avatar: a colour taken from the seat or name, with the first letter of the name or a plain silhouette.
  const avatarArt=(seed='',name='')=>{let h=7;for(const c of String(seed||name||'x'))h=h*31+c.codePointAt(0)>>>0;const t=['6a3fd8','e0486e','1f8fd0','d98a10','1aa56a','e0602e'][h%6],l=([...String(name).trim()][0]||'').replace(/[&<>"']/g,'');return'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#${t}"/><circle cx="20" cy="10" r="70" fill="#fff" opacity=".14"/>${l?`<text x="50" y="67" text-anchor="middle" font-family="Tajawal,sans-serif" font-weight="900" font-size="48" fill="#fff">${l}</text>`:'<circle cx="50" cy="40" r="17" fill="#fff"/><path d="M17 90c4-21 18-31 33-31s29 10 33 31z" fill="#fff"/>'}</svg>`);};
  // the character's own art (a game piece: snakes & ladders, the shop and the gallery); faces are never characters
  const heroArt=value=>{const h=heroOf(value);return h?'/assets/heroes/'+h.art+'.webp':'';},pieceArt=heroArt;
  const heroPoster=(value,name)=>heroOf(value)?avatarArt(value,name):'',heroFace=heroPoster;
  const BOT_HEROES=['robot','princess','samurai','viking','cyber','diver','racer','gladiator'];
  const botHeroFace=seat=>avatarArt('bot'+Math.abs(Math.floor(Number(seat)||0)));
  // 33.35.0: the names the computer players of the practice tables use, one list for every game (bot-people keeps the same)
  const PEOPLE=Object.freeze(['سلطان','نورة','فيصل','ريم','تركي','لمى','بدر','هيا','عبدالله','دانة','فهد','جود','ماجد','شهد','نايف','سارة','خالد','العنود','ريان','لولوة','مشعل','غلا','سعود','رهف','بندر','أبو فهد','أم سعود','ذيب','نجمة','فارس']);
  const botPeople=(count=1,exclude=[])=>{const skip=new Set([].concat(exclude).map(n=>String(n||'').trim())),pool=PEOPLE.filter(n=>!skip.has(n)),out=[];while(out.length<count&&pool.length)out.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);return out;};
  root.BS_CAREER_CORE=Object.freeze({STAKES,STAKE_PRIZES,STAKE_MIN_MS,STAKE_DAY_CAP,stakePrizes,openStake,closeStake,GEM_PACKS,REROLL_GEMS,DAILY_GEMS,buyGems,spendGems,FRAME_TIERS,FRAME_ORDER,HERO_SIGNATURES,HEROES,heroOf,heroArt,heroPoster,avatarArt,pieceArt,heroFace,botHeroFace,PEOPLE,botPeople,unlockJourney,CATALOG,COLLECTION:COLLECTION_P,REACTIONS:REACTIONS_P,REACTION_TYPES,LEGACY_REACTIONS,STOREFRONT,SLOTS,isReaction,reactionOf,edition,forSale,REGALIA,BUNDLES,OBJECTIVES,COSMETIC_STYLES,normalize,reward,purchase,equip,DAILY_GIFTS,riyadhDay,riyadhWeek,dailyOffer,itemPrice,dailyStatus,claimDaily,objectives,claimObjective,GAME_MISSIONS,gameMissionsFor,grant,bundleQuote,purchaseBundle,cartQuote,purchaseCart});
})(globalThis);
