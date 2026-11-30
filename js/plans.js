// Fertige Trainingspläne. Jeder Plan hat einen oder mehrere Trainingstage,
// jeder Trainingstag hat Aufwärmen (warm), Hauptteil (main) und Cooldown (cool).
// Hauptübung: M(id, Sätze, Wiederholungen oder "45s", { pct: % vom Maximum, rest: Pause in s, kg })
// Orientierung: Kraft 1–5 Wdh. (>80 % 1RM), Muskelaufbau 6–12 Wdh. (ca. 67–85 % 1RM),
// Explosivkraft wenige Wdh. so schnell wie möglich mit langen Pausen.

const M = (id, sets, reps, o = {}) => ({ id, sets, reps, ...o });
const N = (de, en, ar, tr) => ({ de, en, ar, tr });

export const PLANS = [
  {
    key: "sl5x5", lvl: "beg", goal: "strength",
    name: N("Einsteiger-Kraft 5×5", "Beginner Strength 5×5", "قوة المبتدئين ٥×٥", "Başlangıç Kuvvet 5×5"),
    desc: N("Klassischer Ganzkörperplan nach dem Vorbild von StrongLifts 5×5: wenige Grundübungen, jedes Mal etwas mehr Gewicht.",
      "Classic full-body plan modelled on StrongLifts 5×5: a few big lifts, a little more weight each session.",
      "خطة كلاسيكية للجسم كله على نمط StrongLifts 5×5: تمارين أساسية قليلة وزيادة بسيطة في الوزن كل مرة.",
      "StrongLifts 5×5 tarzında klasik tüm vücut planı: az sayıda temel hareket, her seferinde biraz daha ağırlık."),
    workouts: [
      { key: "A", name: N("Training A", "Workout A", "التمرين أ", "Antrenman A"), days: [0, 4],
        warm: ["1g5bPpA", "QChZi3x", "gMyx3Qn", "DFGXwZr"],
        main: [M("iYzB0Cz", 5, 5, { pct: 75, rest: 180 }), M("EIeI8Vf", 5, 5, { pct: 75, rest: 180 }), M("eZyBC3j", 5, 5, { pct: 75, rest: 180 })],
        cool: ["99rWm7w", "xifhB5W", "LzX8YEz"] },
      { key: "B", name: N("Training B", "Workout B", "التمرين ب", "Antrenman B"), days: [2],
        warm: ["1g5bPpA", "TV87DNB", "QChZi3x", "gMyx3Qn"],
        main: [M("iYzB0Cz", 5, 5, { pct: 75, rest: 180 }), M("Kyd9Rz5", 5, 5, { pct: 75, rest: 180 }), M("ila4NZS", 1, 5, { pct: 80, rest: 180 })],
        cool: ["0mB6wHO", "GSDioYu", "uOV3Itw"] }
    ]
  },
  {
    key: "ppl", lvl: "int", goal: "muscle",
    name: N("Push / Pull / Beine", "Push / Pull / Legs", "دفع / سحب / أرجل", "İtme / Çekme / Bacak"),
    desc: N("Beliebter Muskelaufbau-Split: Drücken, Ziehen und Beine an getrennten Tagen, 8–12 Wiederholungen.",
      "Popular muscle-building split: pushing, pulling and legs on separate days, 8–12 reps.",
      "تقسيم شائع لبناء العضلات: الدفع والسحب والأرجل في أيام منفصلة، ٨–١٢ تكرارًا.",
      "Popüler kas yapma bölünmesi: itme, çekme ve bacak ayrı günlerde, 8–12 tekrar."),
    workouts: [
      { key: "push", name: N("Push (Brust, Schultern, Trizeps)", "Push (chest, shoulders, triceps)", "دفع (صدر، أكتاف، ترايسبس)", "İtme (göğüs, omuz, triseps)"), days: [0, 3],
        warm: ["1g5bPpA", "3uj0Ozg", "gMyx3Qn"],
        main: [M("EIeI8Vf", 4, 8, { pct: 72, rest: 120 }), M("B3Rxp6L", 3, 10), M("znQUdHY", 3, 10), M("DsgkuIt", 3, 12, { rest: 60 }), M("3ZflifB", 3, 12, { rest: 60 }), M("1xHyxys", 3, 12, { rest: 60 })],
        cool: ["iDGtjyi", "uOV3Itw", "xifhB5W"] },
      { key: "pull", name: N("Pull (Rücken, Bizeps)", "Pull (back, biceps)", "سحب (ظهر، بايسبس)", "Çekme (sırt, biseps)"), days: [1, 4],
        warm: ["RJgzwny", "SP3hUez", "TV87DNB"],
        main: [M("LEprlgG", 4, 10), M("eZyBC3j", 4, 8, { pct: 72, rest: 120 }), M("A3P4O0R", 3, 10), M("aqvSOQE", 3, 15, { rest: 60 }), M("NbVPDMW", 3, 12, { rest: 60 }), M("2NpxjC1", 3, 12, { rest: 60 })],
        cool: ["f38OEuO", "GSDioYu", "chfnQnM"] },
      { key: "legs", name: N("Beine", "Legs", "أرجل", "Bacak"), days: [2, 5],
        warm: ["ealLwvX", "QChZi3x", "J9zIWig"],
        main: [M("iYzB0Cz", 4, 8, { pct: 72, rest: 150 }), M("o6LqKKP", 3, 10, { rest: 120 }), M("10Z2DXU", 3, 12), M("17lJ1kr", 3, 12, { rest: 60 }), M("my33uHU", 3, 12, { rest: 60 }), M("bOOdeyc", 4, 15, { rest: 45 })],
        cool: ["99rWm7w", "LzX8YEz", "qOKcgVP"] }
    ]
  },
  {
    key: "phul", lvl: "int", goal: "strength",
    name: N("Oberkörper / Unterkörper (PHUL)", "Upper / Lower (PHUL)", "علوي / سفلي (PHUL)", "Üst / Alt Vücut (PHUL)"),
    desc: N("4 Tage: zwei schwere Krafttage (3–6 Wdh.) und zwei Muskelaufbautage (8–12 Wdh.). Für Kraft und Masse.",
      "4 days: two heavy strength days (3–6 reps) and two hypertrophy days (8–12 reps). For strength and size.",
      "٤ أيام: يومان للقوة بأوزان ثقيلة (٣–٦ تكرارات) ويومان لبناء العضلات (٨–١٢ تكرارًا).",
      "4 gün: iki ağır kuvvet günü (3–6 tekrar) ve iki kas günü (8–12 tekrar). Güç ve kütle için."),
    workouts: [
      { key: "up", name: N("Oberkörper Kraft", "Upper power", "قوة الجزء العلوي", "Üst vücut kuvvet"), days: [0],
        warm: ["1g5bPpA", "3uj0Ozg", "gMyx3Qn"],
        main: [M("EIeI8Vf", 4, 5, { pct: 82, rest: 180 }), M("eZyBC3j", 4, 5, { pct: 82, rest: 180 }), M("Kyd9Rz5", 3, 6, { pct: 80, rest: 150 }), M("LEprlgG", 3, 8, { rest: 120 }), M("25GPyDY", 3, 8), M("EMpUwRI", 3, 8)],
        cool: ["iDGtjyi", "f38OEuO"] },
      { key: "lp", name: N("Unterkörper Kraft", "Lower power", "قوة الجزء السفلي", "Alt vücut kuvvet"), days: [1],
        warm: ["ealLwvX", "QChZi3x", "GibBPPg"],
        main: [M("iYzB0Cz", 4, 5, { pct: 82, rest: 180 }), M("ila4NZS", 3, 5, { pct: 82, rest: 180 }), M("10Z2DXU", 3, 10), M("Zg3XY7P", 3, 8), M("7B4F5nZ", 4, 8, { rest: 60 })],
        cool: ["99rWm7w", "DeDThfG"] },
      { key: "uh", name: N("Oberkörper Muskelaufbau", "Upper hypertrophy", "تضخيم الجزء العلوي", "Üst vücut kas"), days: [3],
        warm: ["1g5bPpA", "3uj0Ozg", "TV87DNB"],
        main: [M("B3Rxp6L", 4, 10), M("0CXGHya", 3, 12, { rest: 60 }), M("A3P4O0R", 4, 10), M("DsgkuIt", 3, 12, { rest: 60 }), M("F3xgbjF", 3, 12, { rest: 60 }), M("3ZflifB", 3, 12, { rest: 60 })],
        cool: ["iDGtjyi", "uOV3Itw"] },
      { key: "lh", name: N("Unterkörper Muskelaufbau", "Lower hypertrophy", "تضخيم الجزء السفلي", "Alt vücut kas"), days: [4],
        warm: ["ealLwvX", "J9zIWig", "QChZi3x"],
        main: [M("zG0zs85", 4, 10, { pct: 65, rest: 120 }), M("RRWFUcw", 3, 10), M("my33uHU", 3, 12, { rest: 60 }), M("17lJ1kr", 3, 12, { rest: 60 }), M("bOOdeyc", 4, 15, { rest: 45 })],
        cool: ["0mB6wHO", "qOKcgVP"] }
    ]
  },
  {
    key: "max", lvl: "adv", goal: "strength",
    name: N("Maximalkraft 5×3", "Max Strength 5×3", "القوة القصوى ٥×٣", "Maksimum Kuvvet 5×3"),
    desc: N("Wenige Wiederholungen mit viel Gewicht (85–90 % vom Maximum) und langen Pausen. Für Fortgeschrittene.",
      "Few reps with heavy weight (85–90% of max) and long rests. For experienced lifters.",
      "تكرارات قليلة بأوزان ثقيلة (٨٥–٩٠٪ من الحد الأقصى) مع راحة طويلة. للمتقدمين.",
      "Ağır ağırlıkla az tekrar (maksimumun %85–90'ı) ve uzun dinlenme. Deneyimliler için."),
    workouts: [
      { key: "A", name: N("Kniebeuge & Bankdrücken", "Squat & bench", "القرفصاء وضغط البنش", "Squat ve Bench"), days: [0, 3],
        warm: ["1g5bPpA", "QChZi3x", "gMyx3Qn", "DFGXwZr"],
        main: [M("iYzB0Cz", 5, 3, { pct: 87, rest: 240 }), M("EIeI8Vf", 5, 3, { pct: 87, rest: 240 }), M("r0z6xzQ", 4, 5, { pct: 80, rest: 150 })],
        cool: ["99rWm7w", "iDGtjyi"] },
      { key: "B", name: N("Kreuzheben & Drücken", "Deadlift & press", "الرفعة الميتة والضغط", "Deadlift ve Press"), days: [1, 4],
        warm: ["1g5bPpA", "TV87DNB", "GibBPPg", "gMyx3Qn"],
        main: [M("ila4NZS", 4, 3, { pct: 87, rest: 240 }), M("Kyd9Rz5", 5, 3, { pct: 85, rest: 210 }), M("lBDjFxJ", 4, 5, { rest: 150 })],
        cool: ["0mB6wHO", "f38OEuO"] }
    ]
  },
  {
    key: "power", lvl: "int", goal: "power",
    name: N("Explosivkraft (Power)", "Explosive Power", "القوة الانفجارية", "Patlayıcı Güç"),
    desc: N("Schnellkraft für Sport und Kampfsport: schwere Sätze mit wenigen Wiederholungen, kombiniert mit Sprüngen, Würfen und Umsetzen.",
      "Speed-strength for sports and martial arts: heavy low-rep sets combined with jumps, throws and cleans.",
      "قوة سريعة للرياضة والفنون القتالية: مجموعات ثقيلة بتكرارات قليلة مع القفز والرمي والكلين.",
      "Spor ve dövüş sporları için çabuk kuvvet: ağır, az tekrarlı setler; sıçrama, atış ve clean ile."),
    workouts: [
      { key: "lower", name: N("Beine & Sprungkraft", "Legs & jumping power", "الأرجل وقوة القفز", "Bacak ve Sıçrama Gücü"), days: [0, 3],
        warm: ["1g5bPpA", "zfNHMN9", "QChZi3x", "J9zIWig"],
        main: [M("SiWCcTN", 5, 3, { kg: 30, rest: 150 }), M("iYzB0Cz", 4, 3, { pct: 85, rest: 180 }), M("1gFNTZV", 4, 5, { kg: 20, rest: 120 }), M("uZKq7lo", 3, 5, { rest: 90 }), M("UHJlbu3", 3, 10, { rest: 90 })],
        cool: ["99rWm7w", "LzX8YEz", "DeDThfG"] },
      { key: "upper", name: N("Oberkörper & Schnellkraft", "Upper body speed-strength", "الجزء العلوي والقوة السريعة", "Üst Vücut Çabuk Kuvvet"), days: [1, 4],
        warm: ["1g5bPpA", "3uj0Ozg", "gMyx3Qn"],
        main: [M("EIeI8Vf", 5, 3, { pct: 85, rest: 180 }), M("wigSg76", 4, 5, { rest: 90 }), M("FS63wTN", 4, 5, { rest: 120 }), M("r0z6xzQ", 4, 5, { pct: 75, rest: 120 }), M("oHg8eop", 4, 6, { rest: 90 })],
        cool: ["iDGtjyi", "xifhB5W"] }
    ]
  },
  {
    key: "rr", lvl: "beg", goal: "fit",
    name: N("Körpergewicht Grundprogramm", "Bodyweight Basics", "أساسيات وزن الجسم", "Vücut Ağırlığı Temel Program"),
    desc: N("Ganzkörper mit eigenem Körpergewicht nach dem Vorbild der Reddit-Routine: 3 Sätze à 5–8 Wiederholungen, 3× pro Woche.",
      "Full-body bodyweight training modelled on the Reddit Recommended Routine: 3 sets of 5–8 reps, 3× per week.",
      "تمرين للجسم كله بوزن الجسم على نمط روتين Reddit: ٣ مجموعات من ٥–٨ تكرارات، ٣ مرات أسبوعيًا.",
      "Reddit rutinini örnek alan vücut ağırlığı tüm vücut programı: 3×5–8 tekrar, haftada 3 kez."),
    workouts: [
      { key: "full", name: N("Ganzkörper", "Full body", "الجسم كله", "Tüm Vücut"), days: [0, 2, 4],
        warm: ["1g5bPpA", "RJgzwny", "gMyx3Qn", "QChZi3x", "GibBPPg"],
        main: [M("lBDjFxJ", 3, 6, { rest: 120 }), M("9E25EOx", 3, 8, { rest: 90 }), M("9WTm7dq", 3, 6, { rest: 120 }), M("u0cNiij", 3, 10, { rest: 60 }), M("1YUWDNZ", 3, 8, { rest: 90 }), M("I4hDWkc", 3, 8, { rest: 90 }), M("RKjH6Lt", 3, "30s", { rest: 45 }), M("nCU1Ekp", 3, 10, { rest: 45 })],
        cool: ["99rWm7w", "f38OEuO", "iDGtjyi"] }
    ]
  },
  {
    key: "homedb", lvl: "beg", goal: "muscle",
    name: N("Kurzhanteln zuhause A/B", "Dumbbells at home A/B", "الدمبلز في المنزل أ/ب", "Evde Dambıl A/B"),
    desc: N("Ganzkörper mit zwei Kurzhanteln, abwechselnd Training A und B. Ideal für zuhause.",
      "Full body with a pair of dumbbells, alternating workout A and B. Ideal for home.",
      "الجسم كله بزوج من الدمبلز، بالتناوب بين التمرين أ و ب. مثالي للمنزل.",
      "Bir çift dambılla tüm vücut, A ve B dönüşümlü. Ev için ideal."),
    workouts: [
      { key: "A", name: N("Training A", "Workout A", "التمرين أ", "Antrenman A"), days: [0, 4],
        warm: ["1g5bPpA", "QChZi3x", "TV87DNB"],
        main: [M("yn8yg1r", 3, 10), M("I4hDWkc", 3, 12, { rest: 60 }), M("BJ0Hz5L", 3, 10), M("A6wtbuL", 3, 10), M("rR0LJzx", 3, 10), M("NbVPDMW", 3, 12, { rest: 60 })],
        cool: ["99rWm7w", "GSDioYu", "xifhB5W"] },
      { key: "B", name: N("Training B", "Workout B", "التمرين ب", "Antrenman B"), days: [2],
        warm: ["1g5bPpA", "DFGXwZr", "3uj0Ozg"],
        main: [M("SSsBDwB", 3, 10), M("8DiFDVA", 3, 12, { rest: 60 }), M("eOrFCnx", 3, 10), M("aXtJhlg", 3, 10), M("PdmaD0N", 3, 12, { rest: 60 }), M("hCjGsRQ", 3, "45s", { rest: 45 })],
        cool: ["0mB6wHO", "uOV3Itw", "1jXLYEw"] }
    ]
  },
  {
    key: "gymbeg", lvl: "beg", goal: "fit",
    name: N("Fitnessstudio Einsteiger (Maschinen)", "Gym Starter (machines)", "مبتدئ الصالة (أجهزة)", "Salon Başlangıç (Makineler)"),
    desc: N("Sicherer Einstieg an Maschinen und Kabelzug: alle großen Muskelgruppen, 3 Sätze à 12 Wiederholungen.",
      "Safe start on machines and cables: all major muscle groups, 3 sets of 12 reps.",
      "بداية آمنة على الأجهزة والكابل: كل مجموعات العضلات الكبيرة، ٣ مجموعات من ١٢ تكرارًا.",
      "Makine ve kabloyla güvenli başlangıç: tüm büyük kas grupları, 3×12 tekrar."),
    workouts: [
      { key: "full", name: N("Ganzkörper", "Full body", "الجسم كله", "Tüm Vücut"), days: [0, 2, 4],
        warm: ["oLrKqDH", "1g5bPpA", "3uj0Ozg"],
        main: [M("10Z2DXU", 3, 12), M("DOoWcnA", 3, 12), M("7I6LNUG", 3, 12), M("7F1DVzn", 3, 12), M("67n3r98", 3, 12), M("Zg3XY7P", 3, 12, { rest: 60 }), M("eXFXCY0", 3, 15, { rest: 45 })],
        cool: ["99rWm7w", "iDGtjyi", "f38OEuO"] }
    ]
  },
  {
    key: "kb", lvl: "int", goal: "fit",
    name: N("Kettlebell Ganzkörper", "Kettlebell Full Body", "الكيتل بل للجسم كله", "Kettlebell Tüm Vücut"),
    desc: N("Kraft und Kondition mit einer Kettlebell: Swings, Kniebeugen, Drücken und Rudern.",
      "Strength and conditioning with one kettlebell: swings, squats, presses and rows.",
      "قوة ولياقة بكيتل بل واحدة: أرجحة وقرفصاء وضغط وتجديف.",
      "Tek kettlebell ile güç ve kondisyon: swing, squat, press ve kürek."),
    workouts: [
      { key: "full", name: N("Ganzkörper", "Full body", "الجسم كله", "Tüm Vücut"), days: [1, 4],
        warm: ["1g5bPpA", "DFGXwZr", "QChZi3x"],
        main: [M("UHJlbu3", 4, 15, { rest: 60 }), M("ZA8b5hc", 3, 10), M("g9AsZ8P", 3, 10), M("kuXhl0o", 3, 8), M("WKMQzCD", 3, 10), M("9Tkqa9O", 3, 6, { rest: 60 })],
        cool: ["0mB6wHO", "GSDioYu"] }
    ]
  },
  {
    key: "band", lvl: "beg", goal: "fit",
    name: N("Widerstandsband Ganzkörper", "Resistance Band Full Body", "حبل المقاومة للجسم كله", "Direnç Bandı Tüm Vücut"),
    desc: N("Training überall mit einem Band: schonend für die Gelenke, gut für zuhause und auf Reisen.",
      "Train anywhere with a band: easy on the joints, great at home and when travelling.",
      "تدرّب في أي مكان بحبل مقاومة: لطيف على المفاصل ومناسب للمنزل والسفر.",
      "Bir bantla her yerde antrenman: eklemlere nazik, ev ve seyahat için ideal."),
    workouts: [
      { key: "full", name: N("Ganzkörper", "Full body", "الجسم كله", "Tüm Vücut"), days: [0, 2, 4],
        warm: ["1g5bPpA", "3uj0Ozg", "QChZi3x"],
        main: [M("TUZLh71", 3, 15), M("4x5Okof", 3, 12), M("Nu7jqFE", 3, 12), M("peAeMR3", 3, 12), M("kuMiR2T", 3, 12), M("3omWx6P", 3, 12), M("9pa4H5m", 3, 10)],
        cool: ["GSDioYu", "99rWm7w"] }
    ]
  },
  {
    key: "hiit", lvl: "int", goal: "lose",
    name: N("HIIT-Zirkel 20 Minuten", "20-minute HIIT circuit", "دائرة HIIT لمدة ٢٠ دقيقة", "20 Dakikalık HIIT Devresi"),
    desc: N("Intervalltraining ohne Geräte: 40 Sekunden Belastung, 20 Sekunden Pause. Gut zum Abnehmen.",
      "Interval training without equipment: 40 seconds work, 20 seconds rest. Great for fat loss.",
      "تمرين متقطع بدون معدات: ٤٠ ثانية جهد و٢٠ ثانية راحة. ممتاز لخسارة الدهون.",
      "Ekipmansız interval antrenmanı: 40 saniye çalışma, 20 saniye dinlenme. Yağ yakımı için ideal."),
    workouts: [
      { key: "full", name: N("Zirkel", "Circuit", "الدائرة", "Devre"), days: [1, 3],
        warm: ["oLrKqDH", "1g5bPpA", "QChZi3x"],
        main: [M("dK9394r", 3, "40s", { rest: 20 }), M("RJgzwny", 3, "40s", { rest: 20 }), M("LIlE5Tn", 3, "40s", { rest: 20 }), M("zfNHMN9", 3, "40s", { rest: 20 }), M("PM1PZjg", 3, "40s", { rest: 20 }), M("hCjGsRQ", 3, "40s", { rest: 20 })],
        cool: ["0mB6wHO", "99rWm7w"] }
    ]
  },
  {
    key: "core", lvl: "beg", goal: "fit",
    name: N("Bauch & Rumpf", "Core", "البطن والجذع", "Karın ve Gövde"),
    desc: N("Starke Körpermitte für bessere Haltung und weniger Rückenschmerzen.",
      "A strong core for better posture and less back pain.",
      "جذع قوي لوضعية أفضل وآلام ظهر أقل.",
      "Daha iyi duruş ve daha az bel ağrısı için güçlü gövde."),
    workouts: [
      { key: "full", name: N("Bauch & Rumpf", "Core", "البطن والجذع", "Karın ve Gövde"), days: [],
        warm: ["RJgzwny", "SP3hUez"],
        main: [M("TFqbd8t", 3, 15, { rest: 45 }), M("nCU1Ekp", 3, 12, { rest: 45 }), M("XVDdcoj", 3, 20, { rest: 45 }), M("UVo2Qs2", 3, "30s", { rest: 30 }), M("RKjH6Lt", 3, "30s", { rest: 30 }), M("hCjGsRQ", 3, "45s", { rest: 30 }), M("iny3m5y", 3, 10, { rest: 45 })],
        cool: ["JbC2iaV", "1jXLYEw"] }
    ]
  },
  {
    key: "mobility", lvl: "beg", goal: "fit",
    name: N("Mobilität & Dehnen", "Mobility & Stretching", "المرونة والإطالة", "Mobilite ve Esneme"),
    desc: N("10–15 Minuten für bewegliche Hüften, Schultern und Rücken. Ideal an Ruhetagen.",
      "10–15 minutes for mobile hips, shoulders and back. Ideal on rest days.",
      "١٠–١٥ دقيقة لمرونة الورك والأكتاف والظهر. مثالي في أيام الراحة.",
      "Esnek kalça, omuz ve sırt için 10–15 dakika. Dinlenme günleri için ideal."),
    workouts: [
      { key: "full", name: N("Mobilität", "Mobility", "المرونة", "Mobilite"), days: [],
        warm: ["2zNKRUB", "uL9CsKm", "5BZHW9s"],
        main: [],
        cool: ["DFGXwZr", "bWlZvXh", "2Dk4xQV", "f38OEuO", "QY39eBr", "sU5BrfP", "p5v6rdT", "iDGtjyi", "x2chWLO"] }
    ]
  },
  // ===== Weitere bekannte Programme =====
  {
    key: "ss", lvl: "beg", goal: "strength",
    name: N("Starting Strength 3×5", "Starting Strength 3×5", "ستارتنج سترنث ٣×٥", "Starting Strength 3×5"),
    desc: N("Der Klassiker für Einsteiger an der Langhantel: 3 Sätze à 5 Wiederholungen, A und B im Wechsel, jedes Training etwas schwerer.",
      "The classic barbell starter: 3 sets of 5, alternating A and B, a little heavier every session.",
      "الكلاسيكي للمبتدئين بالبار: ٣ مجموعات × ٥، بالتناوب بين أ و ب، مع زيادة بسيطة كل مرة.",
      "Halterde başlangıcın klasiği: 3×5, A ve B dönüşümlü, her antrenman biraz daha ağır."),
    workouts: [
      { key: "A", name: N("Training A", "Workout A", "التمرين أ", "Antrenman A"), days: [0, 4],
        warm: ["1g5bPpA", "QChZi3x", "gMyx3Qn"],
        main: [M("iYzB0Cz", 3, 5, { pct: 80, rest: 180 }), M("EIeI8Vf", 3, 5, { pct: 80, rest: 180 }), M("ila4NZS", 1, 5, { pct: 85, rest: 180 })],
        cool: ["99rWm7w", "iDGtjyi"] },
      { key: "B", name: N("Training B", "Workout B", "التمرين ب", "Antrenman B"), days: [2],
        warm: ["1g5bPpA", "TV87DNB", "QChZi3x"],
        main: [M("iYzB0Cz", 3, 5, { pct: 80, rest: 180 }), M("Kyd9Rz5", 3, 5, { pct: 80, rest: 180 }), M("SiWCcTN", 5, 3, { kg: 30, rest: 120 })],
        cool: ["0mB6wHO", "xifhB5W"] }
    ]
  },
  {
    key: "gzclp", lvl: "int", goal: "strength",
    name: N("GZCLP", "GZCLP", "GZCLP", "GZCLP"),
    desc: N("Beliebter Plan zwischen Einsteiger und Fortgeschritten: schwere Hauptübung (5×3), mittlere Zweitübung (3×10) und leichte Ergänzung (3×15).",
      "Popular bridge from beginner to intermediate: heavy main lift (5×3), medium second lift (3×10) and light accessory (3×15).",
      "خطة شائعة بين المبتدئ والمتوسط: تمرين رئيسي ثقيل (٥×٣)، تمرين ثانٍ متوسط (٣×١٠) وتمرين مساعد خفيف (٣×١٥).",
      "Başlangıçtan ortaya geçiş için popüler plan: ağır ana hareket (5×3), orta ikinci hareket (3×10), hafif yardımcı (3×15)."),
    workouts: [
      { key: "A1", name: N("Tag A1", "Day A1", "اليوم A1", "Gün A1"), days: [0],
        warm: ["1g5bPpA", "QChZi3x", "gMyx3Qn"],
        main: [M("iYzB0Cz", 5, 3, { pct: 85, rest: 180 }), M("EIeI8Vf", 3, 10, { pct: 65, rest: 120 }), M("LEprlgG", 3, 15, { rest: 60 })],
        cool: ["99rWm7w", "f38OEuO"] },
      { key: "B1", name: N("Tag B1", "Day B1", "اليوم B1", "Gün B1"), days: [1],
        warm: ["1g5bPpA", "TV87DNB", "3uj0Ozg"],
        main: [M("Kyd9Rz5", 5, 3, { pct: 85, rest: 180 }), M("ila4NZS", 3, 10, { pct: 65, rest: 120 }), M("BJ0Hz5L", 3, 15, { rest: 60 })],
        cool: ["0mB6wHO", "xifhB5W"] },
      { key: "A2", name: N("Tag A2", "Day A2", "اليوم A2", "Gün A2"), days: [3],
        warm: ["1g5bPpA", "3uj0Ozg", "gMyx3Qn"],
        main: [M("EIeI8Vf", 5, 3, { pct: 85, rest: 180 }), M("iYzB0Cz", 3, 10, { pct: 65, rest: 120 }), M("LEprlgG", 3, 15, { rest: 60 })],
        cool: ["iDGtjyi", "LzX8YEz"] },
      { key: "B2", name: N("Tag B2", "Day B2", "اليوم B2", "Gün B2"), days: [4],
        warm: ["1g5bPpA", "GibBPPg", "TV87DNB"],
        main: [M("ila4NZS", 5, 3, { pct: 85, rest: 180 }), M("Kyd9Rz5", 3, 10, { pct: 65, rest: 120 }), M("A3P4O0R", 3, 15, { rest: 60 })],
        cool: ["99rWm7w", "GSDioYu"] }
    ]
  },
  {
    key: "bbb", lvl: "int", goal: "strength",
    name: N("5/3/1 Boring But Big (vereinfacht)", "5/3/1 Boring But Big (simplified)", "٥/٣/١ Boring But Big (مبسط)", "5/3/1 Boring But Big (basitleştirilmiş)"),
    desc: N("Nach Jim Wendler: pro Tag eine Hauptübung schwer, danach 5×10 leicht mit derselben Übung für Masse. 4 Tage.",
      "After Jim Wendler: one heavy main lift per day, then 5×10 light with the same lift for size. 4 days.",
      "على طريقة جيم ويندلر: تمرين رئيسي ثقيل يوميًا ثم ٥×١٠ خفيف بنفس التمرين للحجم. ٤ أيام.",
      "Jim Wendler'e göre: her gün bir ağır ana hareket, ardından aynı hareketle hafif 5×10. 4 gün."),
    workouts: [
      { key: "ohp", name: N("Schulterdrücken", "Overhead press", "ضغط الكتف", "Omuz press"), days: [0],
        warm: ["1g5bPpA", "3uj0Ozg", "gMyx3Qn"],
        main: [M("Kyd9Rz5", 3, 5, { pct: 80, rest: 180 }), M("Kyd9Rz5", 5, 10, { pct: 50, rest: 90 }), M("LEprlgG", 5, 10, { rest: 60 })],
        cool: ["iDGtjyi", "f38OEuO"] },
      { key: "dl", name: N("Kreuzheben", "Deadlift", "الرفعة الميتة", "Deadlift"), days: [1],
        warm: ["1g5bPpA", "GibBPPg", "TV87DNB"],
        main: [M("ila4NZS", 3, 5, { pct: 80, rest: 180 }), M("ila4NZS", 5, 10, { pct: 50, rest: 90 }), M("I3tsCnC", 5, 10, { rest: 60 })],
        cool: ["99rWm7w", "QFmz6ch"] },
      { key: "bp", name: N("Bankdrücken", "Bench press", "ضغط البنش", "Bench press"), days: [3],
        warm: ["1g5bPpA", "3uj0Ozg", "gMyx3Qn"],
        main: [M("EIeI8Vf", 3, 5, { pct: 80, rest: 180 }), M("EIeI8Vf", 5, 10, { pct: 50, rest: 90 }), M("BJ0Hz5L", 5, 10, { rest: 60 })],
        cool: ["iDGtjyi", "uOV3Itw"] },
      { key: "sq", name: N("Kniebeuge", "Squat", "القرفصاء", "Squat"), days: [4],
        warm: ["ealLwvX", "QChZi3x", "J9zIWig"],
        main: [M("iYzB0Cz", 3, 5, { pct: 80, rest: 180 }), M("iYzB0Cz", 5, 10, { pct: 50, rest: 90 }), M("17lJ1kr", 5, 10, { rest: 60 })],
        cool: ["LzX8YEz", "DeDThfG"] }
    ]
  },
  {
    key: "gvt", lvl: "adv", goal: "muscle",
    name: N("German Volume Training 10×10", "German Volume Training 10×10", "التدريب الألماني ١٠×١٠", "German Volume Training 10×10"),
    desc: N("Sehr hohes Volumen für Muskelaufbau: 10 Sätze à 10 Wiederholungen mit 60 % vom Maximum und kurzen Pausen.",
      "Very high volume for muscle: 10 sets of 10 reps at 60% of max with short rests.",
      "حجم عالٍ جدًا لبناء العضلات: ١٠ مجموعات × ١٠ تكرارات بنسبة ٦٠٪ من الحد الأقصى وراحة قصيرة.",
      "Kas için çok yüksek hacim: maksimumun %60'ıyla 10×10, kısa dinlenme."),
    workouts: [
      { key: "cb", name: N("Brust & Rücken", "Chest & back", "الصدر والظهر", "Göğüs ve Sırt"), days: [0],
        warm: ["1g5bPpA", "3uj0Ozg", "gMyx3Qn"],
        main: [M("EIeI8Vf", 10, 10, { pct: 60, rest: 90 }), M("eZyBC3j", 10, 10, { pct: 60, rest: 90 }), M("yz9nUhF", 3, 12, { rest: 60 })],
        cool: ["iDGtjyi", "f38OEuO"] },
      { key: "legs", name: N("Beine & Bauch", "Legs & core", "الأرجل والبطن", "Bacak ve Karın"), days: [2],
        warm: ["ealLwvX", "QChZi3x", "J9zIWig"],
        main: [M("iYzB0Cz", 10, 10, { pct: 60, rest: 90 }), M("17lJ1kr", 10, 10, { rest: 90 }), M("TFqbd8t", 3, 15, { rest: 45 })],
        cool: ["99rWm7w", "LzX8YEz"] },
      { key: "arms", name: N("Arme & Schultern", "Arms & shoulders", "الذراعان والأكتاف", "Kol ve Omuz"), days: [4],
        warm: ["1g5bPpA", "2zNKRUB", "3uj0Ozg"],
        main: [M("J6Dx1Mu", 10, 10, { pct: 60, rest: 90 }), M("6TG6x2w", 10, 10, { rest: 90 }), M("DsgkuIt", 3, 12, { rest: 60 })],
        cool: ["uOV3Itw", "xifhB5W"] }
    ]
  },
  {
    key: "arnold", lvl: "adv", goal: "muscle",
    name: N("Arnold-Split", "Arnold Split", "تقسيم أرنولد", "Arnold Bölünmesi"),
    desc: N("Der Split von Arnold Schwarzenegger: Brust & Rücken, Schultern & Arme, Beine – jeweils zweimal pro Woche.",
      "Arnold Schwarzenegger's split: chest & back, shoulders & arms, legs – each twice a week.",
      "تقسيم أرنولد شوارزنيغر: صدر وظهر، أكتاف وذراعان، أرجل – كل منها مرتين أسبوعيًا.",
      "Arnold Schwarzenegger'in bölünmesi: göğüs ve sırt, omuz ve kol, bacak – her biri haftada iki kez."),
    workouts: [
      { key: "cb", name: N("Brust & Rücken", "Chest & back", "الصدر والظهر", "Göğüs ve Sırt"), days: [0, 3],
        warm: ["1g5bPpA", "3uj0Ozg", "gMyx3Qn"],
        main: [M("EIeI8Vf", 4, 10, { pct: 70 }), M("3TZduzM", 4, 10), M("yz9nUhF", 3, 12, { rest: 60 }), M("lBDjFxJ", 4, 8), M("eZyBC3j", 4, 10), M("9XjtHvS", 3, 12, { rest: 60 })],
        cool: ["iDGtjyi", "f38OEuO"] },
      { key: "sa", name: N("Schultern & Arme", "Shoulders & arms", "الأكتاف والذراعان", "Omuz ve Kol"), days: [1, 4],
        warm: ["1g5bPpA", "2zNKRUB", "3uj0Ozg"],
        main: [M("Kyd9Rz5", 4, 10, { pct: 65 }), M("DsgkuIt", 4, 12, { rest: 60 }), M("8DiFDVA", 3, 12, { rest: 60 }), M("25GPyDY", 4, 10), M("gvsWLQw", 3, 12, { rest: 60 }), M("EMpUwRI", 4, 10), M("3ZflifB", 3, 12, { rest: 60 })],
        cool: ["uOV3Itw", "xifhB5W"] },
      { key: "legs", name: N("Beine", "Legs", "أرجل", "Bacak"), days: [2, 5],
        warm: ["ealLwvX", "QChZi3x", "J9zIWig"],
        main: [M("iYzB0Cz", 4, 10, { pct: 70, rest: 120 }), M("o6LqKKP", 4, 10), M("my33uHU", 3, 12, { rest: 60 }), M("17lJ1kr", 3, 12, { rest: 60 }), M("8ozhUIZ", 4, 15, { rest: 45 }), M("TFqbd8t", 3, 20, { rest: 45 })],
        cool: ["99rWm7w", "qOKcgVP"] }
    ]
  },
  {
    key: "bro", lvl: "int", goal: "muscle",
    name: N("5er-Split (Bodybuilding)", "5-Day Bro Split", "التقسيم الخماسي (كمال الأجسام)", "5'li Bölünme (Vücut Geliştirme)"),
    desc: N("Klassischer Bodybuilding-Split: jeden Tag eine Muskelgruppe – Brust, Rücken, Schultern, Beine, Arme.",
      "Classic bodybuilding split: one muscle group per day – chest, back, shoulders, legs, arms.",
      "تقسيم كمال الأجسام الكلاسيكي: مجموعة عضلية واحدة يوميًا – صدر، ظهر، أكتاف، أرجل، ذراعان.",
      "Klasik vücut geliştirme bölünmesi: her gün bir kas grubu – göğüs, sırt, omuz, bacak, kol."),
    workouts: [
      { key: "chest", name: N("Brust", "Chest", "الصدر", "Göğüs"), days: [0],
        warm: ["1g5bPpA", "3uj0Ozg", "gMyx3Qn"],
        main: [M("EIeI8Vf", 4, 8, { pct: 72 }), M("B3Rxp6L", 3, 10), M("0CXGHya", 3, 12, { rest: 60 }), M("9WTm7dq", 3, 10)],
        cool: ["iDGtjyi", "chfnQnM"] },
      { key: "back", name: N("Rücken", "Back", "الظهر", "Sırt"), days: [1],
        warm: ["RJgzwny", "SP3hUez", "TV87DNB"],
        main: [M("LEprlgG", 4, 10), M("eZyBC3j", 4, 8, { pct: 72 }), M("A3P4O0R", 3, 12), M("x69MAlq", 3, 12, { rest: 60 }), M("rUXfn3R", 3, 12, { rest: 60 })],
        cool: ["f38OEuO", "GSDioYu"] },
      { key: "sh", name: N("Schultern", "Shoulders", "الأكتاف", "Omuz"), days: [2],
        warm: ["1g5bPpA", "2zNKRUB", "3uj0Ozg"],
        main: [M("znQUdHY", 4, 10), M("DsgkuIt", 4, 12, { rest: 60 }), M("3eGE2JC", 3, 12, { rest: 60 }), M("myfUsKf", 3, 15, { rest: 60 }), M("NJzBsGJ", 3, 12, { rest: 60 })],
        cool: ["xifhB5W", "x2chWLO"] },
      { key: "legs", name: N("Beine", "Legs", "أرجل", "Bacak"), days: [3],
        warm: ["ealLwvX", "QChZi3x", "J9zIWig"],
        main: [M("iYzB0Cz", 4, 8, { pct: 72, rest: 150 }), M("10Z2DXU", 3, 12), M("17lJ1kr", 3, 12, { rest: 60 }), M("my33uHU", 3, 12, { rest: 60 }), M("bOOdeyc", 4, 15, { rest: 45 })],
        cool: ["99rWm7w", "LzX8YEz"] },
      { key: "arms", name: N("Arme", "Arms", "الذراعان", "Kol"), days: [4],
        warm: ["1g5bPpA", "2zNKRUB", "3uj0Ozg"],
        main: [M("25GPyDY", 3, 10), M("2NpxjC1", 3, 12, { rest: 60 }), M("P2lNrGL", 3, 12, { rest: 60 }), M("EMpUwRI", 3, 10), M("3ZflifB", 3, 12, { rest: 60 }), M("1xHyxys", 3, 12, { rest: 60 })],
        cool: ["uOV3Itw", "Z5YStHW"] }
    ]
  },
  {
    key: "fbh", lvl: "beg", goal: "muscle",
    name: N("Ganzkörper Muskelaufbau 3×", "Full-Body Hypertrophy 3×", "بناء العضلات للجسم كله ٣×", "Tüm Vücut Kas 3×"),
    desc: N("Drei verschiedene Ganzkörpertage pro Woche mit 8–12 Wiederholungen. Effektiv und gut für Einsteiger im Studio.",
      "Three different full-body days per week with 8–12 reps. Effective and great for gym beginners.",
      "ثلاثة أيام مختلفة للجسم كله أسبوعيًا مع ٨–١٢ تكرارًا. فعّال ومناسب لمبتدئي الصالة.",
      "Haftada üç farklı tüm vücut günü, 8–12 tekrar. Etkili ve salon başlangıcı için ideal."),
    workouts: [
      { key: "A", name: N("Tag A", "Day A", "اليوم أ", "Gün A"), days: [0],
        warm: ["1g5bPpA", "QChZi3x", "3uj0Ozg"],
        main: [M("iYzB0Cz", 3, 8, { pct: 70, rest: 120 }), M("EIeI8Vf", 3, 8, { pct: 70, rest: 120 }), M("A3P4O0R", 3, 10), M("DsgkuIt", 3, 12, { rest: 60 }), M("NbVPDMW", 3, 12, { rest: 60 })],
        cool: ["99rWm7w", "iDGtjyi"] },
      { key: "B", name: N("Tag B", "Day B", "اليوم ب", "Gün B"), days: [2],
        warm: ["1g5bPpA", "GibBPPg", "TV87DNB"],
        main: [M("o6LqKKP", 3, 10), M("A6wtbuL", 3, 10), M("LEprlgG", 3, 10), M("10Z2DXU", 3, 12), M("3ZflifB", 3, 12, { rest: 60 })],
        cool: ["0mB6wHO", "f38OEuO"] },
      { key: "C", name: N("Tag C", "Day C", "اليوم ج", "Gün C"), days: [4],
        warm: ["1g5bPpA", "J9zIWig", "3uj0Ozg"],
        main: [M("B3Rxp6L", 3, 10), M("RRWFUcw", 3, 10), M("aaXr7ld", 3, 10), M("Zg3XY7P", 3, 12, { rest: 60 }), M("hCjGsRQ", 3, "45s", { rest: 45 })],
        cool: ["LzX8YEz", "GSDioYu"] }
    ]
  },
  {
    key: "fight", lvl: "int", goal: "power",
    name: N("Kampfsport: Kraft & Kondition", "Combat Sports: Strength & Conditioning", "الفنون القتالية: قوة ولياقة", "Dövüş Sporları: Kuvvet ve Kondisyon"),
    desc: N("Für Judo, Ringen und andere Kampfsportarten: Griffkraft, Zugkraft, Hüftkraft und Kondition.",
      "For judo, wrestling and other combat sports: grip, pulling strength, hip power and conditioning.",
      "للجودو والمصارعة والفنون القتالية: قوة القبضة والسحب والورك واللياقة.",
      "Judo, güreş ve diğer dövüş sporları için: kavrama, çekme gücü, kalça gücü ve kondisyon."),
    workouts: [
      { key: "str", name: N("Kraft", "Strength", "القوة", "Kuvvet"), days: [1],
        warm: ["1g5bPpA", "GibBPPg", "gMyx3Qn", "DFGXwZr"],
        main: [M("ila4NZS", 4, 5, { pct: 80, rest: 180 }), M("lBDjFxJ", 4, 6, { rest: 120 }), M("zG0zs85", 3, 5, { pct: 75, rest: 150 }), M("BJ0Hz5L", 3, 8), M("qPEzJjA", 3, "40s", { kg: 24, rest: 60 })],
        cool: ["99rWm7w", "f38OEuO"] },
      { key: "cond", name: N("Schnellkraft & Kondition", "Power & conditioning", "القوة السريعة واللياقة", "Patlayıcılık ve Kondisyon"), days: [3],
        warm: ["oLrKqDH", "1g5bPpA", "zfNHMN9"],
        main: [M("UHJlbu3", 4, 15, { rest: 60 }), M("oHg8eop", 4, 8, { rest: 60 }), M("dK9394r", 4, 10, { rest: 60 }), M("b9kqlBy", 3, 8, { rest: 60 }), M("LIlE5Tn", 3, 8, { rest: 60 }), M("hCjGsRQ", 3, "45s", { rest: 30 })],
        cool: ["0mB6wHO", "GSDioYu"] }
    ]
  },
  {
    key: "cali", lvl: "adv", goal: "strength",
    name: N("Calisthenics Fortgeschritten", "Advanced Calisthenics", "كاليسثنكس متقدم", "İleri Kalistenik"),
    desc: N("Schwere Körpergewicht-Varianten: Archer-Liegestütz, einbeinige Kniebeuge, breite Klimmzüge, Klatsch-Liegestütz.",
      "Hard bodyweight progressions: archer push-ups, single-leg squats, wide pull-ups, clap push-ups.",
      "تمارين وزن جسم صعبة: ضغط الرامي، قرفصاء على ساق واحدة، عقلة واسعة، ضغط مع تصفيق.",
      "Zor vücut ağırlığı varyasyonları: okçu şınavı, tek bacak squat, geniş barfiks, alkışlı şınav."),
    workouts: [
      { key: "full", name: N("Ganzkörper", "Full body", "الجسم كله", "Tüm Vücut"), days: [0, 2, 4],
        warm: ["1g5bPpA", "gMyx3Qn", "RJgzwny", "QChZi3x"],
        main: [M("Qqi7bko", 4, 6, { rest: 150 }), M("A9qxk2F", 4, 6, { rest: 120 }), M("C31LMnP", 4, 5, { rest: 120 }), M("9WTm7dq", 4, 8, { rest: 120 }), M("VnfUNW7", 3, 8, { rest: 120 }), M("wigSg76", 3, 5, { rest: 90 }), M("4Ml7QFO", 3, 10, { rest: 60 })],
        cool: ["f38OEuO", "iDGtjyi", "99rWm7w"] }
    ]
  },
  {
    key: "kbss", lvl: "int", goal: "fit",
    name: N("Kettlebell Swing & Squat (S&S-Stil)", "Kettlebell Swing & Squat (S&S style)", "أرجحة وقرفصاء الكيتل بل (نمط S&S)", "Kettlebell Swing ve Squat (S&S tarzı)"),
    desc: N("Inspiriert von „Simple & Sinister“: 10×10 Swings plus Kniebeuge und Windmühle. Kurz, einfach, fast täglich machbar.",
      "Inspired by “Simple & Sinister”: 10×10 swings plus squats and windmills. Short, simple, doable almost daily.",
      "مستوحى من «Simple & Sinister»: ١٠×١٠ أرجحة مع القرفصاء والطاحونة. قصير وبسيط ويمكن أداؤه يوميًا تقريبًا.",
      "“Simple & Sinister”dan esinlenildi: 10×10 swing, squat ve windmill. Kısa, basit, neredeyse her gün yapılabilir."),
    workouts: [
      { key: "full", name: N("Swing & Squat", "Swing & squat", "أرجحة وقرفصاء", "Swing ve Squat"), days: [0, 2, 4],
        warm: ["1g5bPpA", "DFGXwZr", "GibBPPg"],
        main: [M("UHJlbu3", 10, 10, { rest: 30 }), M("ZA8b5hc", 3, 10, { rest: 60 }), M("9Tkqa9O", 3, 5, { rest: 60 })],
        cool: ["0mB6wHO", "p5v6rdT"] }
    ]
  },
  {
    key: "dbburn", lvl: "beg", goal: "lose",
    name: N("Fettverbrennung mit Kurzhanteln", "Dumbbell Fat-Burn Circuit", "حرق الدهون بالدمبلز", "Dambılla Yağ Yakımı"),
    desc: N("Zirkel mit Kurzhanteln: 40 Sekunden Arbeit, 20 Sekunden Pause. Viel Bewegung, wenig Zeit.",
      "Dumbbell circuit: 40 seconds work, 20 seconds rest. Lots of movement in little time.",
      "دائرة بالدمبلز: ٤٠ ثانية عمل و٢٠ ثانية راحة. حركة كثيرة في وقت قليل.",
      "Dambıl devresi: 40 saniye çalışma, 20 saniye dinlenme. Kısa sürede çok hareket."),
    workouts: [
      { key: "full", name: N("Zirkel", "Circuit", "الدائرة", "Devre"), days: [1, 3, 5],
        warm: ["oLrKqDH", "1g5bPpA", "QChZi3x"],
        main: [M("HsvHqgf", 3, "40s", { rest: 20 }), M("FS63wTN", 3, "40s", { rest: 20 }), M("BJ0Hz5L", 3, "40s", { rest: 20 }), M("SSsBDwB", 3, "40s", { rest: 20 }), M("dK9394r", 3, "40s", { rest: 20 }), M("RJgzwny", 3, "40s", { rest: 20 })],
        cool: ["0mB6wHO", "99rWm7w"] }
    ]
  },
  {
    key: "glutes", lvl: "beg", goal: "muscle",
    name: N("Po & Beine", "Glutes & Legs", "المؤخرة والأرجل", "Kalça ve Bacak"),
    desc: N("Fokus auf Gesäß und Beine: Hüftstoß, rumänisches Kreuzheben, Ausfallschritte und Abduktoren.",
      "Glute and leg focus: hip thrusts, Romanian deadlifts, lunges and abductors.",
      "تركيز على المؤخرة والأرجل: دفع الورك والرفعة الرومانية والطعن والعضلات المبعدة.",
      "Kalça ve bacak odaklı: hip thrust, Romanian deadlift, lunge ve abdüktörler."),
    workouts: [
      { key: "full", name: N("Po & Beine", "Glutes & legs", "المؤخرة والأرجل", "Kalça ve Bacak"), days: [1, 4],
        warm: ["GibBPPg", "QChZi3x", "J9zIWig"],
        main: [M("qKBpF7I", 4, 10, { kg: 40, rest: 90 }), M("o6LqKKP", 3, 10), M("SSsBDwB", 3, 10), M("aXtJhlg", 3, 10), M("CHpahtl", 3, 15, { rest: 60 }), M("Pjbc0Kt", 3, 15, { rest: 45 })],
        cool: ["DeDThfG", "QY39eBr", "99rWm7w"] }
    ]
  },
  {
    key: "nobeg", lvl: "beg", goal: "fit",
    name: N("Zuhause ohne Geräte (Einsteiger)", "At Home, No Equipment (Beginner)", "في المنزل بدون معدات (مبتدئ)", "Evde Ekipmansız (Başlangıç)"),
    desc: N("Sanfter Start ohne jedes Gerät: Kniebeugen, Liegestütz auf den Knien, Brücke, Ausfallschritte und Plank.",
      "Gentle start without any equipment: squats, knee push-ups, bridges, lunges and plank.",
      "بداية لطيفة بدون أي معدات: قرفصاء، ضغط على الركبتين، جسر، طعن وبلانك.",
      "Hiç ekipman olmadan nazik başlangıç: squat, diz üstü şınav, köprü, lunge ve plank."),
    workouts: [
      { key: "full", name: N("Ganzkörper", "Full body", "الجسم كله", "Tüm Vücut"), days: [0, 2, 4],
        warm: ["oLrKqDH", "1g5bPpA", "QChZi3x"],
        main: [M("6YUfHPL", 3, 12, { rest: 60 }), M("ZOuKWir", 3, 10, { rest: 60 }), M("u0cNiij", 3, 12, { rest: 45 }), M("iqH55N8", 3, 10, { rest: 60 }), M("hCjGsRQ", 3, "30s", { rest: 30 }), M("SP3hUez", 3, "30s", { rest: 30 }), M("TFqbd8t", 3, 12, { rest: 45 })],
        cool: ["99rWm7w", "GSDioYu", "1jXLYEw"] }
    ]
  },
  {
    key: "back", lvl: "beg", goal: "fit",
    name: N("Gesunder Rücken", "Healthy Back", "ظهر صحي", "Sağlıklı Sırt"),
    desc: N("Kräftigt Rumpf und Gesäß und lockert die Wirbelsäule. Gut bei Bürojobs und leichten Rückenbeschwerden.",
      "Strengthens core and glutes and loosens the spine. Good for desk jobs and mild back discomfort.",
      "يقوي الجذع والألوية ويرخي العمود الفقري. مفيد لأصحاب المكاتب وآلام الظهر الخفيفة.",
      "Gövdeyi ve kalçayı güçlendirir, omurgayı rahatlatır. Masa başı işler ve hafif bel ağrısı için iyi."),
    workouts: [
      { key: "full", name: N("Rücken & Rumpf", "Back & core", "الظهر والجذع", "Sırt ve Gövde"), days: [1, 3, 5],
        warm: ["GibBPPg", "gMyx3Qn", "SP3hUez"],
        main: [M("iny3m5y", 3, 10, { rest: 45 }), M("RKjH6Lt", 3, "30s", { rest: 30 }), M("u0cNiij", 3, 12, { rest: 45 }), M("hCjGsRQ", 3, "30s", { rest: 30 }), M("SP3hUez", 3, "30s", { rest: 30 })],
        cool: ["JbC2iaV", "f38OEuO", "QFmz6ch", "QY39eBr"] }
    ]
  }
];
