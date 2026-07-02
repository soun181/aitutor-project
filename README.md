# AITUTOR 🎯🧩🕹️
ინტერაქტიული პლატფორმა მანქანური სწავლების შესასწავლად — ქართულ ენაზე.
ფინალური პროექტი, ფრონტ-ენდ დეველოპმენტის კურსი.

## სტრუქტურა

```
aitutor/
├── index.html          → შესვლა / რეგისტრაცია (entry point)
├── dashboard.html       → სტუდენტის დაფა (თემები, პროგრესი, ლიდერბორდი)
├── lesson.html          → დინამიური გაკვეთილის გვერდი (?topic=supervised|unsupervised|reinforcement|tools)
├── quiz.html            → ქვიზის სისტემა (ტაიმერი, ქულები, სერტიფიკატი)
├── admin.html           → ლექტორის პანელი (მხოლოდ sounarbalet@gmail.com)
├── css/
│   ├── variables.css    → დიზაინ-ტოკენები (ფერები, ტიპოგრაფია, spacing)
│   ├── base.css         → reset + ფონის ფენები (particles/mesh/grid)
│   ├── components.css   → ღილაკები, ბარათები, ფორმები, ნავიგაცია, მოდალი...
│   ├── animations.css   → cursor glow, 3D tilt, matrix rain, entrance ანიმაციები
│   └── auth/dashboard/lesson/quiz/admin.css → გვერდ-სპეციფიკური სტილები
├── js/
│   ├── utils.js         → localStorage/cookie helpers, toast, confetti
│   ├── api.js            → FakeAPI (Promise+setTimeout) + LiveAPI (რეალური fetch)
│   ├── lessons-data.js   → გაკვეთილების საწყისი შიგთავსი (localStorage-ში რედაქტირებადი)
│   ├── quiz-data.js      → ქვიზის კითხვების ბანკი
│   ├── particles.js      → ნაწილაკების ქსელი (თვითკლასტერიზაცია) + matrix rain
│   ├── theme.js           → dark/light mode
│   ├── nav.js             → burger, header-on-scroll, cookie banner, scroll-reveal, tilt
│   ├── simulations.js     → 4 ინტერაქტიული ML დემო (იხ. ქვემოთ)
│   └── auth/dashboard/lesson/quiz/admin.js → გვერდის ლოგიკა
└── assets/favicon.svg
```

## გაშვება

უბრალოდ გახსენი `index.html` ბრაუზერში, ან ატვირთე მთლიანი ფოლდერი GitHub Pages-ზე:

1. შექმენი repo და აატვირთე ეს ფაილები root-ში (ან `/docs` საქაღალდეში).
2. Settings → Pages → აირჩიე branch/საქაღალდე → Save.
3. საიტი ხელმისაწვდომი გახდება `https://<username>.github.io/<repo>/` მისამართზე.

მონაცემები (მომხმარებლები, პროგრესი, ლექტორის რედაქტირებული თემები) ინახება **localStorage**-ში — ანუ თითოეული ბრაუზერი/მოწყობილობა ინდივიდუალურია, backend არ არსებობს (განზრახ — დავალება ითხოვდა Fake API-ს Promise+setTimeout-ით).

## დემო წვდომა

- **ლექტორი:** `sounarbalet@gmail.com` / პაროლი: `lecturer123` (თესლად ავტომატურად იქმნება პირველივე გახსნაზე). ლექტორის ანგარიშით შესვლა პირდაპირ გადაგიყვანთ `admin.html`-ზე.
- **სტუდენტი:** დარეგისტრირდი ნებისმიერი `@gmail.com` მისამართით — ვალიდაცია რეალურ დროშია.

## ოთხი ინტერაქტიული დემო (`js/simulations.js`)

| თემა | დემო | რას აკეთებს |
|---|---|---|
| ზედამხედველობითი — კლასიფიკაცია | `Simulations.classification` | ლოგისტიკური რეგრესია gradient descent-ით; დააკლიკე წერტილები 2 კლასში და დააკვირდი, როგორ „სწავლობს" გამყოფ ხაზს რეალურ დროში |
| ზედამხედველობითი — რეგრესია | `Simulations.regression` | უმცირეს კვადრატთა მეთოდი (closed-form); ცოცხალი R² და განტოლება |
| არაზედამხედველობითი — კლასტერიზაცია | `Simulations.clustering` | K-means ნაბიჯ-ნაბიჯ ან ავტომატურად, ცენტრების ცოცხალი მოძრაობა |
| განმტკიცებითი | `Simulations.rl` | Q-learning grid-world, ε-greedy პოლიტიკა, Q-მნიშვნელობების heat-map ვიზუალიზაცია |

## დავალების კრიტერიუმების checklist

- ✅ სემანტიკური HTML5 ტეგები — `header / nav / main / section / article / aside / footer / figure`
- ✅ Hover ეფექტები და transitions — ყველა ღილაკზე, ბარათზე, ბმულზე
- ✅ Responsive 320px–4K — `clamp()` ტიპოგრაფია + media queries (`980px/860px/768px/480px/320px`)
- ✅ GitHub Pages-ready — მხოლოდ სტატიკური ფაილები, ფარდობითი ბმულები
- ✅ Google Fonts — Noto Sans/Serif Georgian (ქართული დამწერლობის მხარდაჭერით) + JetBrains Mono
- ✅ ბურგერის ფუნქციონალი — `js/nav.js`, ყველა შიდა გვერდზე
- ✅ fetch/async — `LiveAPI.fetchAvatars` (randomuser.me) და `LiveAPI.fetchDiscussions` (jsonplaceholder), `js/api.js`
- ✅ დამატებითი JS ლოგიკა — dropdown/tabs, FAQ accordion, scroll-to-top, header-on-scroll, scroll-reveal (IntersectionObserver), search+filter დაფაზე — რამდენიმე ერთდროულად
- ✅ localStorage + cookies — პროგრესი/მომხმარებლები localStorage-ში, cookie-თანხმობა namely `document.cookie`-ით
- ✅ 5 HTML გვერდი (მინიმუმ 3-4 იყო საჭირო)
- 🚫 jQuery/Bootstrap JS — არ გამოყენებულა (სუფთა vanilla JS + საკუთარი CSS სისტემა)

## პრეზენტაციისთვის — მოკლე სტრუქტურა

1. **რატომ ეს თემა** — ML საკუთარი ქართულენოვანი რესურსის ნაკლებობა; პლატფორმა აერთიანებს თეორიას + პრაქტიკულ ინტერაქციას ერთ ადგილას.
2. **დიზაინის გადაწყვეტილებები** — "neon tech + glassmorphism" კონცეფცია აკავშირებს მონაცემის/სიგნალის ვიზუალურ ენას (ნათება, ნაწილაკები) საკუთრივ ML-ის შინაარსთან; ტიპოგრაფიაში Noto Serif Georgian (ძველი ქართული დამწერლობა) შეგნებულად შეხვდა JetBrains Mono-ს (თანამედროვე კოდი/ალგორითმი) — ესთეტიკური თანხვედრა თემასთან.
3. **ინსპირაცია** — ნეირონული ქსელის ვიზუალიზაცია → ფონის ნაწილაკების ქსელი არ არის მხოლოდ დეკორაცია: ის თავად უტარებს მარტივ k-means-ს საკუთარ წერტილებზე (იხ. `particles.js` → `kmeansStep()`).
4. **Breakpoints დემო** — გახსენი DevTools responsive mode-ში, აჩვენე 320/480/768/1024px.
5. **JS კოდის ახსნა** — კარგი კანდიდატები ასახსნელად: `simulations.js`-ში `train()` (გრადიენტული დაშვება ცოცხლად), `particles.js`-ში `kmeansStep()`, ან `api.js`-ში `FakeAPI.login` (Promise/setTimeout).

## იდეები დამატებით (თუ დრო/სურვილი გექნება)

- **პროგრესის expport/import** — ღილაკი, რომელიც `user`-ის localStorage ობიექტს გადმოწერს JSON ფაილად და ატვირთვისას აღადგენს — გამოსადეგია დემოსთვის სხვადასხვა მოწყობილობაზე.
- **„საუკეთესო გზის" overlay** RL დემოში — Q-learning-ის დაკონვერგირების შემდეგ დახაზე greedy-policy-ის მიხედვით საუკეთესო მარშრუტი, რომ ცხადად ჩანდეს რას ისწავლა აგენტმა.
- **ორენოვანი toggle** (ქართული/ინგლისური) — `data-i18n` ატრიბუტებით და პატარა JSON dictionary-ით; კარგად ჩანს პრეზენტაციაზე როგორც „დამატებითი ღირებულება".
- **სერტიფიკატის gallery** — ლექტორის პანელში სტუდენტების მიღებული სერტიფიკატების overview.
- **სირთულის რეჟიმი ქვიზში** — "იოლი/საშუალო/რთული" ტაბი, რომელიც ტაიმერს და კითხვების სირთულეს არეგულირებს.

---
© 2026 AITUTOR — შექმნილია ფრონტ-ენდ დეველოპმენტის ფინალური პროექტისთვის.
