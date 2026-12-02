# Sleep, Time-of-Day, Reminders and Motivation for a Daily Spaced-Repetition App (ChunkUp)

Scope: evaluating ChunkUp's reminder and motivation layer (study day starts 04:00; "golden hours" notifications at 07:30 / 12:30 / 21:00 when cards are due, max 3/day, none within 60 min after studying; streak with 2 "leave days"/month; XP Good +10 / Easy +12 / Hard +6 / Again +2; daily goal ring + confetti; "memory garden"; no punishment). One Vietnamese adult learner, ~30 min/day.

Evidence labels used: **Strong** = meta-analysis or several converging controlled studies; **Moderate** = one or a few controlled studies, or a meta-analysis with caveats; **Weak** = single small study, subgroup or exploratory analysis, correlational data; **Industry** = company blog or company-run experiment, not peer reviewed (Duolingo blog posts are not peer reviewed; the Duolingo KDD paper is peer reviewed but company-run).

## Q1. Sleep and consolidation of new vocabulary: is evening study of new items better, and does spacing across sleep matter more than within-day spacing?

### Takeaway
Sleep after learning reliably helps declarative/episodic memory (moderate-size meta-analytic effect), and a few controlled vocabulary studies show that a spacing gap that contains a night of sleep beats an equal-length gap spent awake. Evidence that "study new words in the evening" is better is real but rests on small studies with time-of-day confounds; the more robust design rule is "make sure there is a sleep period between first learning and the first real review".

### Cited Findings
- **Review (Strong as theory, narrative review):** Rasch & Born (2013), *Physiological Reviews* 93(2):681–766, argue sleep plays an *active* role (system consolidation: memories are redistributed from temporary hippocampal stores to long-term neocortical stores), not merely passive protection from interference; slow-wave sleep (SWS) is emphasised for declarative memory. — [Rasch & Born 2013, PMC](https://pmc.ncbi.nlm.nih.gov/articles/3768102)
- **Meta-analysis (Strong):** Berres & Erdfelder (2021), "The sleep benefit in episodic memory: An integrative review and a meta-analysis", *Psychological Bulletin* 147(12):1309–1353 (doi 10.1037/bul0000350). Per the first author's dissertation summary: a robust sleep benefit of *moderate* size, significantly moderated by the retrieval mode (the exact moderator values were not retrieved). — [Univ. Mannheim record](https://madoc.bib.uni-mannheim.de/61150); [Berres dissertation PDF](https://madoc.bib.uni-mannheim.de/64706/1/SabrinaBerres_Dissertation.pdf)
- **Controlled study, word learning (Moderate):** Dumay & Gaskell (2007), *Psychological Science* 18(1):35–39. Adults learned novel spoken words overlapping real words (e.g., "cathedruke" vs "cathedral"). After a 12-h delay, the new words started to *compete* with real words in recognition (sign of integration into the mental lexicon) only if participants had slept; no competition immediately after training. Recall of the novel words at 12 h was also better after sleep. — [White Rose eprint](https://eprints.whiterose.ac.uk/7437); [later replication/fMRI context, PMC2832742](https://pmc.ncbi.nlm.nih.gov/articles/PMC2832742)
- **Controlled study, vocabulary (Moderate, but adolescents):** Gais, Lucas & Born (2006), *Learning & Memory* 13(3):259–262. High-school students learning English–German vocabulary: learning in the evening shortly before sleep led to better retention than learning in the morning followed by >14 h of wake; in a second experiment, sleep deprivation in the first night after evening learning reduced recall tested 48 h later. Retention interval (24 vs 36 h) and time of day of testing did not significantly change results. — [search summary of Gais et al. 2006; PMC list](https://pmc.ncbi.nlm.nih.gov/articles/PMC4568164)
- **Controlled study, spacing x sleep (Moderate):** Bell, Kawadri, Simone & Wiseheart (2014), *Memory* 22(3):276–283. Swahili–English pairs; spacing gaps: massed, 12 h same-day, 12 h overnight, 24 h. A 12-h gap that *includes sleep* produced long-term retention similar to a 24-h gap; authors conclude the benefit of a one-day spacing gap may come largely from the intervening sleep. — [Bell et al. 2014 PDF (York U)](https://www.yorku.ca/ncepeda/publications/BKSW2014.pdf); [Santa Clara record](https://scholarcommons.scu.edu/psych/113)
- **Controlled study, spacing x sleep (Moderate/Weak):** Mazza et al. (2016), "Relearn Faster and Retain Longer: Along With Practice, Sleep Makes Perfect", *Psychological Science*. 40 French adults (main comparison) learned French–Swahili pairs, relearned 12 h later with either a night of sleep or a day awake in between. The sleep group needed fewer relearning trials, showed virtually no forgetting at 1 week (wake group forgot significantly), and was still better at 6 months; not explained by sleep quality, sleepiness or memory capacity. **Caveats:** small sample; sleep and wake groups learned at different times of day (9 pm vs 9 am design), so time-of-day is confounded with sleep; popular claims like "relearn twice as fast, 3x more effective" come from media framing (Scientific American), not the abstract. — [Mazza 2016 PDF (gwern mirror)](https://Www.Gwern.net/doc/psychology/spaced-repetition/2016-mazza.pdf); [APS press release](https://www.psychologicalscience.org/news/releases/sleep-makes-relearning-faster-and-longer-lasting.html); [Scientific American coverage](https://www.scientificamerican.com/article/a-study-power-move-sleep-between-sessions/)

### Inferences
- For ChunkUp, the practically important unit of spacing is **"one night of sleep"**, not "N hours". FSRS already schedules graduated cards in whole days, which aligns well with this. Same-day re-exposures (learning steps of minutes/hours) help initial encoding but the literature above suggests the first cross-sleep review is what produces the durable gain.
- The 04:00 day boundary is sensible: a 23:30 session and a 07:30 session fall on different "days" only if separated by the boundary — 04:00 approximates "a sleep has happened" for a normal sleeper. It would misfire for someone who studies at 03:00 and then sleeps (rare for this user).
- "New items in the evening" has some support (Gais 2006; Mazza 2016 design), but effects are from small samples, partly adolescent, and confounded with time of day. It is reasonable as a *soft default* (suggest introducing new chunks in the evening session), not as a hard rule. Reviews of already-known cards can be done any time.
- Risk to flag: a mid-day introduction followed by the user's late bedtime still gets sleep within the same night; the important thing is not to *only* do within-day repetitions and then skip the next day.

### Recommendation for ChunkUp
1. Keep the 04:00 day boundary; keep FSRS whole-day intervals for graduated cards.
2. Soft rule: if the user has a choice of when to do the "new chunks" part of the session, nudge it toward the evening slot (e.g., the 21:00 golden hour shows "new chunks + due reviews"; morning/noon slots show "due reviews only"). Do not block new learning in the morning.
3. Prioritise the **first next-day review** of newly learned chunks: the morning-after reminder should be the most important reminder of the day for cards learned the previous evening (do not let those slip to day 3).
4. Do not add extra intraday "golden hour" re-reviews of the same new items beyond FSRS learning steps; the evidence favours cross-sleep spacing over packing more same-day repetitions.

### Gaps
- Exact effect size and moderators (recall vs recognition, delay length, age) of Berres & Erdfelder 2021 were not retrieved; only "moderate, robust, moderated by retrieval".
- No study found comparing evening-new-items vs morning-new-items *within a long-term spaced-repetition regime* over weeks/months in adults; existing studies are 1–2 session lab designs.
- Search surfaced a claim that a 2020 *Sleep* study found an initial overnight boost for factual knowledge but no clear benefit for relearning, and a 2016 *Sleep* study that sleep restriction impaired vocabulary learning in cramming adolescents; neither was verified at source here.
- A separate 2021 *Psychological Bulletin* meta-analysis on sleep deprivation and memory (doi 10.1037/bul0000348) reportedly found larger effects for procedural than declarative tasks; not verified at source.

## Q2. Time-of-day / circadian effects on learning in adults: strength of evidence

### Takeaway
Time-of-day effects exist mainly as **synchrony effects** (performing better at one's chronotype-preferred time) and are inconsistent in young/middle-aged adults (under half of studies find them) but more consistent in older adults. There is no strong evidence for a universal "best hour" to study vocabulary.

### Cited Findings
- **Systematic review (Moderate as a review; no pooled effect):** a 2025 PROSPERO-registered systematic review in *Chronobiology International* ("Chronotype and synchrony effects in human cognitive performance") included 65 studies; about 45% of studies in adults aged 18–45 showed a synchrony effect (mainly attention, inhibition, memory), versus 10 of 12 (83%) studies in older adults, especially for fluid-ability tasks. Study counts in summaries differ slightly (53 vs 64 young-adult studies), so the exact percentage should be checked. — [Chronobiology International 2025](https://tandfonline.com/doi/full/10.1080/07420528.2025.2490495); [Brunel full text](https://bura.brunel.ac.uk/bitstream/2438/31067/6/FullText.pdf); [Kingston record](https://researchinnovation.kingston.ac.uk/en/publications/chronotype-and-synchrony-effects-in-human-cognitive-performance-a/)
- Reviews note declarative memory tasks tend to show synchrony effects, while several implicit-memory studies show *asynchrony* effects (better at off-peak times). — [May, Hasher & Healey 2023](https://blogs.cofc.edu/mayc/files/2023/06/May-Hasher-Healey-2023.pdf); [PMC10723745](https://pmc.ncbi.nlm.nih.gov/articles/PMC10723745)
- In Gais et al. 2006 the time of day of the *test* did not significantly change results, i.e., the evening-learning advantage was attributed to sleep, not to circadian performance at test. — [PMC4568164 (summary context)](https://pmc.ncbi.nlm.nih.gov/articles/PMC4568164)

### Inferences
- For one adult user, chronotype-matched timing might give small gains, but the evidence does not justify algorithmically choosing hours. Consistency (same time daily, Q4) almost certainly matters more for a 30-min/day habit than circadian optimisation.
- Mazza 2016's sleep advantage cannot be fully separated from time-of-day (Q1), which is another reason not to over-interpret "evening is better".

### Recommendation for ChunkUp
- Do not market or design "golden hours" as circadian-optimal. Treat them as **habit anchors** chosen by the user. Optionally ask once "are you a morning or evening person?" and pre-select the main study slot accordingly (low cost, weak evidence).

### Gaps
- No pooled meta-analytic effect size for time-of-day effects on vocabulary/declarative learning in adults was found.
- No evidence found specific to second-language vocabulary and chronotype.

## Q3. "Golden hour" reminders: is reviewing exactly when predicted recall hits target optimal, and do micro-sessions spread through the day help? What does notification research (Duolingo, mHealth) show?

### Takeaway
There is no evidence that reviewing at the *exact hour* recall crosses the target matters when intervals are measured in days; what matters is not missing the due *day*. Notifications have real but small effects (a few percent), their effect decays with repetition of the same message (novelty effect), and timing-specific findings are exploratory. Spreading reviews into 2–3 micro-sessions per day has no direct evidence of memory benefit over one session for the same set of due cards.

### Cited Findings
- **Peer-reviewed, industry-run large field experiment (Moderate for engagement, Industry):** Yancey & Settles (2020), "A Sleeping, Recovering Bandit Algorithm for Optimizing Recurring Notifications", KDD '20 (doi 10.1145/3394486.3403351). Duolingo optimised the *content/template* of the daily practice reminder (goal: at least one lesson per day). Reward = lesson completed within 2 h of the reminder (to separate notification-driven from organic activity). Results after 2 weeks online: +0.5% DAU, +0.4% lessons, new-user D1 retention +2.2%, new-user D7 +2.0%, existing users D1 +0.5% (D7 +0.2%, n.s.). After 5 months, bandit rounds had 2.5% higher reward than a 5% random holdout. — [Yancey & Settles 2020 PDF](https://research.Duolingo.com/papers/yancey.kdd20.pdf)
- Same paper: **novelty effect** — "fresh" templates outperform recently seen ones; new templates in prior A/B tests boosted conversion even when not better long-term; always reusing the last template reduced reward by 0.5%; without varying templates "the bandit will converge to using the same template ... which will get repetitive, desensitize users". They model recovery of novelty with an exponential decay (memory-inspired). Scores of most templates differ only within about ±3.4%. — [Yancey & Settles 2020 PDF](https://research.Duolingo.com/papers/yancey.kdd20.pdf)
- Same paper: the authors suggest new users may be more sensitive to reminder optimisation "while their daily interaction with the app is still establishing habitual routines". — [Yancey & Settles 2020 PDF](https://research.Duolingo.com/papers/yancey.kdd20.pdf)
- **Micro-randomised trial (Moderate):** Bidargaddi et al. (2018), *JMIR mHealth uHealth* 6(11):e10123. 1,255 users of a workplace well-being app over 89 days; at one of 6 random daily times (08:30, 12:30, 17:30, 18:30, 19:30, 20:30) users were randomised to receive or not a tailored push message. Sending raised the chance of engaging in the next 24 h by 3.9% (RR 1.039, 95% CI 1.01–1.08). Weekend effect 8.7% vs weekday 2.5% (difference n.s., P=.18); largest estimate at 12:30 on weekends (+11.8%, 90% CI) — exploratory subgroup. Effect attenuated over the study but not significantly (P=.84). Authors affiliated with the app company. — [JMIR 2018](https://mhealth.jmir.org/2018/11/e10123); [PMC6293241](https://pmc.ncbi.nlm.nih.gov/articles/PMC6293241)
- **Industry (Weak):** Duolingo's streak-wager post says learners who "binge" lessons were much more likely to abandon than those who pace themselves (no figures verified). — [Duolingo Making blog](https://making.duolingo.com/how-streaks-keep-duolingo-learners-committed-to-their-language-goals)

### Inferences
- FSRS intervals for mature cards are days to months; the predicted recall at 07:30 vs 21:00 on the due day differs by a negligible amount. "Cards about to be forgotten — review 5 minutes" is motivational framing, not a precise claim; it is fine as copy as long as it is not used to justify many reminders per day.
- Three reminders per day for a single, already-motivated learner is more than the evidence supports. Effects per notification are a few percent, and repetition desensitises (novelty decay). One well-placed reminder at the user's habitual time, plus at most one "rescue" reminder later in the day only if nothing has been done yet, captures most of the benefit.
- Micro-sessions: splitting the *same* due cards into 3 sessions does not add spacing benefit (the spacing that matters is across days/sleep, Q1). Micro-sessions may help *compliance* (easier to start a 5-minute session), which is a motivation benefit, not a memory one.
- The existing rule "not within 60 min after studying" is good; better is "no further reminder today once the daily goal is met / due queue is cleared".

### Recommendation for ChunkUp
1. Reframe "golden hours" as **one primary reminder** at the user's chosen anchor time (default: the time they most often studied in the last 7–14 days, editable) + **one optional rescue reminder** (e.g., 21:00) only if no review has happened that study day. Keep the absolute cap at 2; make 3 an opt-in.
2. Suppress all reminders once the day's due queue is cleared or the daily goal is reached (not only 60 min after studying).
3. Rotate 5–10 Vietnamese message templates (varied wording; no repeat of yesterday's template), per Duolingo's novelty finding. Avoid guilt/fear wording; the "about to be forgotten" frame can be one of several templates.
4. Show the number of due cards and an estimate in minutes ("12 cụm, ~4 phút") — concrete, small asks lower the barrier.
5. Priority order inside a reminder-triggered session: overdue cards learned yesterday (first cross-sleep review) first, then other due cards.

### Gaps
- No controlled study found showing that reviewing at the exact predicted-recall threshold *hour* improves retention versus any time on the due day.
- No peer-reviewed study found on the optimal *number* of reminders per day for learning apps; Duolingo's paper optimises content of one daily reminder, not frequency.
- Duolingo's reported practice of reducing/stopping reminders after several days of inactivity (seen in secondary commentary) was not verified at a primary source.
- Mobile-learning "micro-learning" meta-analyses comparing distributed micro-sessions vs one daily session for the same content were not retrieved in this pass.

## Q4. Habit formation: how long, how fragile, and what helps (Lally et al. 2010; implementation intentions; cue-based routines)

### Takeaway
Daily habits take a long and highly variable time to become automatic (median ~66 days, range 18 to an extrapolated 254), and a single missed day does not derail habit formation. Specific "if-then" plans tied to a stable cue have a medium-to-large effect on goal attainment. This supports a fixed daily anchor plus forgiveness for occasional misses.

### Cited Findings
- **Field study (Moderate):** Lally et al. (2010), *European Journal of Social Psychology*. 96 participants (mean age 27) repeated a self-chosen health behaviour daily in the same context for 84 days; time to reach 95% of the automaticity plateau averaged ~66 days, range 18 to a *predicted* 254 days (upper bound extrapolated, not observed). A single missed opportunity had little effect on later automaticity gains; but there was some evidence that many missed repetitions, even spread out, had a cumulative effect lowering the plateau. — [BPS Research Digest](https://bps.org.uk/research-digest/how-form-habit); [UCL blog](https://blogs.ucl.ac.uk/bsh/2012/06/29); [James Clear summary (popular)](https://jamesclear.com/new-habit)
- **Meta-analysis (Strong):** Gollwitzer & Sheeran (2006), *Advances in Experimental Social Psychology* 38:69–119. 94 independent tests (>8,000 participants): implementation intentions ("If situation X, then I will do Y") had a medium-to-large effect on goal attainment, d = .65, over and above goal intentions alone. — [Konstanz record](https://www.socmot.uni-konstanz.de/publications/implementation-intentions-and-goal-achievement-meta-analysis-effects-and-processes); [NCI summary](https://cancercontrol.cancer.gov/brp/research/constructs/implementation-intentions)
- **Industry (Weak):** Duolingo blog cites research that repeating an action in the same context makes it automatic (no effect sizes given). — [Duolingo blog: streak builds habit](https://blog.duolingo.com/how-duolingo-streak-builds-habit)
- **Industry (Weak):** Duolingo reports that decoupling the streak from a daily XP goal (goal-setting appeared to be a barrier to forming the daily habit) raised D14 retention by 3.3% and daily active learners by 1% (figures from search summary of Duolingo's blog; not page-verified). — [Duolingo blog: streak research](https://blog.duolingo.com/duolingo-streak-research/); [Duolingo blog: improving the streak](https://blog.duolingo.com/improving-the-streak)

### Inferences
- Expect ~2–3 months before ChunkUp feels automatic; the app should be most supportive (reminders, small wins) in that window, and can become quieter after.
- Implementation intentions are cheap to implement: an onboarding/settings screen where the user writes "Sau khi [cue, e.g., pha cà phê sáng / ăn trưa / đánh răng tối], tôi sẽ mở ChunkUp ôn 5 phút". The reminder text can then quote the user's own plan.
- The minimum to "count the day" should be tiny (e.g., 1 review or 2 minutes), because the habit is about showing up; the 30-min target is a separate, flexible goal (Duolingo's decoupling result, industry-only, points the same way).

### Recommendation for ChunkUp
1. Add an implementation-intention setup: user picks a cue (existing routine) + time; reminders echo it ("Đến giờ sau bữa trưa rồi — 5 phút ôn 12 cụm nhé").
2. Define two levels: "giữ chuỗi" (keep streak) = a very small minimum (e.g., ≥ 5 reviews or ≥ 3 minutes); "đạt mục tiêu" (goal ring) = the user's daily target. Do not make streak depend on hitting the full goal.
3. Keep the 2 leave days/month (see Q5 for evidence); after ~66 days of consistent use consider auto-reducing reminders to 1/day (habit is likely established), with the user's consent.

### Gaps
- Lally et al. studied health behaviours, not study apps; transfer to a 30-min study session is assumed.
- No study found specifically testing implementation intentions inside spaced-repetition or language apps.

## Q5. Gamification: which elements help or backfire (meta-analyses, streaks/loss aversion, overjustification, SDT, goal gradient, progress visualisation)

### Takeaway
Gamification has small-to-medium positive effects on learning outcomes on average (g ≈ 0.36–0.50), but motivational effects are less stable and shorter interventions show larger effects (novelty). Expected, contingent tangible rewards undermine intrinsic motivation, and rewards scaled to performance undermine it most; informational positive feedback enhances it. Slack in goals ("emergency reserves") improves persistence. For ChunkUp the biggest concrete risk is XP that varies with the self-rated grade, which both acts as a performance-contingent reward and gives an incentive to mis-rate cards, corrupting FSRS.

### Cited Findings
- **Meta-analysis (Moderate-Strong):** Sailer & Homner (2020), "The Gamification of Learning: a Meta-analysis", *Educational Psychology Review* 32:77–112. Cognitive outcomes g = .49 (95% CI .30–.69, k=19, N=1,686); motivational outcomes g = .36 (CI .18–.54, k=16, N=2,246); behavioural outcomes also positive (value not captured). Cognitive effect stable in high-rigour subset; motivational and behavioural effects less stable. Game fiction and social interaction moderated behavioural outcomes. — [Springer](https://link.springer.com/article/10.1007/s10648-019-09498-w); [Augsburg OA PDF](https://opus.bibliothek.uni-augsburg.de/opus4/files/109056/109056.pdf)
- **Meta-analysis (Moderate):** Bai, Hew & Huang (2020), "Does gamification improve student learning outcome?", *Educational Research Review*. 30 interventions from 24 studies; g = 0.504 (95% CI 0.284–0.723), no publication bias detected; shorter gamified interventions showed larger average effects (consistent with novelty). Per-element (points/badges/leaderboards) breakdown not confirmed. — [UZH reference entry](https://www.gbl.uzh.ch/quartz/references/Bai-et-al.-(2020)); [Frontiers 2023 review citing it](https://www.frontiersin.org/articles/10.3389/fpsyg.2023.1253549/full)
- **Meta-analysis (Strong), overjustification:** Deci, Koestner & Ryan (1999), *Psychological Bulletin* (128 studies); figures from the authors' 2001 *Review of Educational Research* restatement:
  - Verbal rewards (positive feedback) *enhanced* intrinsic motivation: free-choice d = 0.33, self-report d = 0.31; for college students d = 0.43 (children d = 0.11, n.s.).
  - Informationally delivered positive feedback d = +0.66; controllingly delivered d = −0.44.
  - Unexpected tangible rewards: no undermining (free-choice d = 0.01). Expected tangible rewards: undermining (free-choice d = −0.36, k=92).
  - Engagement-contingent rewards: free-choice d = −0.40 (k=55). Completion-contingent: d = −0.44 (k=19). Task-noncontingent: n.s.
  - Performance-contingent rewards where not everyone gets the maximum: d = −0.88, the largest undermining in the analysis.
  - Undermining with interesting tasks (d = −0.68) but not with dull tasks (d = 0.18).
  - Undermining stronger for children than college students. — [Deci, Koestner & Ryan 2001 PDF (SDT site)](https://selfdeterminationtheory.org/SDT/documents/2001_DeciKoestnerRyan.pdf); [1999 PubMed record](https://pubmed.ncbi.nlm.nih.gov/10589297/)
- **Field experiment (Moderate), slack/"leave days":** Sharif & Shu (2021), "Nudging persistence after failure through emergency reserves", *OBHDP* 163:17–29. Goals with a few emergency reserves (allowed skips) produced better long-term goal performance; reserves turned a sense of failure into perceived progress and commitment. In a step-count field experiment, participants with reserves took up to 20% more steps and hit their goal up to 40% more days. A student dietary replication (thesis) did not find the effect, so it is context-dependent. — [UCLA Anderson PDF](https://anderson-review.ucla.edu/wp-content/uploads/2021/03/Sharif-Shu_EmergencyReserveFailure_OBHDP2019.pdf); [CHIBE record](https://chibe.upenn.edu/publications/nudging-persistence-after-failure-through-emergency-reserves/); [Utrecht thesis (null replication)](https://studenttheses.uu.nl/handle/20.500.12932/44466)
- **Industry (Weak):** Duolingo cites this "slack" research for its Streak Freeze; learners can equip up to two at a time; limiting to two Freezes gave a +0.38% relative increase in daily active learners; a streak-extension animation gave +1.7% in 7-day activity for new learners; 7+-day streak users "3.6 times more likely to complete their course" (correlational, no method stated). Duolingo frames long streaks as using loss aversion, without data. — [Duolingo blog](https://blog.duolingo.com/how-duolingo-streak-builds-habit)
- **Industry (Weak):** Duolingo reports its Streak Wager A/B test raised D1/D7/D14 retention, D7 by +14% (search summary; not page-verified). — [Duolingo Making blog](https://making.duolingo.com/how-streaks-keep-duolingo-learners-committed-to-their-language-goals)
- **Industry (Weak):** An unsourced portfolio case study claims Streak Freeze cut churn 21% for at-risk users — no primary source; do not rely on it. — [portfolio case](https://jiwonvyoo.github.io/portfolio/case/duolingo/duo.html)

### Inferences
- **XP by grade is the main design problem.** Good +10 / Easy +12 / Hard +6 / Again +2 makes reward a function of *self-rated performance*. (a) Deci et al. show performance-contingent, unequal rewards undermine intrinsic motivation the most (d = −0.88), though XP is symbolic rather than tangible, so the effect is probably weaker. (b) More importantly for ChunkUp: the user grades themselves, so higher XP for "Easy" is an incentive to press Easy/Good when "Hard/Again" is true. FSRS depends on honest grades; inflated grades lengthen intervals and cause real forgetting. This is the single most important change.
- XP as a measure of *effort/time* (engagement-contingent) has a smaller undermining effect in lab studies, and for an adult learner who chose the activity (interesting task) the risk is real but modest. Making XP *informational* (what you did, what grew) rather than a target to chase fits Deci's informational-vs-controlling finding.
- 2 leave days/month maps closely onto Sharif & Shu's emergency reserves (moderate evidence) and Duolingo's 2-freeze cap (industry). Keep it. Making unused leave days visible as a "reserve" (not as a shame counter) is consistent with the mechanism (perceived progress).
- Loss-aversion framing of streaks can drive anxiety and "minimum-effort to save the streak" behaviour; the no-punishment policy plus leave days mitigates this. Avoid streak-loss warnings that sound threatening.
- The memory garden (plants grow by FSRS level/stability) is progress visualisation tied to real learning (competence feedback in SDT terms) rather than arbitrary points — the most theory-consistent element. Ensure plants do not "die" (no punishment), at most "need water" when overdue.
- Confetti on reaching the daily goal is an unexpected-ish, verbal/visual celebration; low risk. Novelty decays (Bai et al.: shorter interventions bigger effects; Duolingo novelty finding), so vary celebrations occasionally.
- Social/leaderboard elements (moderators in Sailer & Homner) are irrelevant for a single user; skip.

### Recommendation for ChunkUp
1. **Decouple XP from grade:** flat XP per review (e.g., +10 regardless of Again/Hard/Good/Easy), optionally a small bonus for *new chunks learned* or for *clearing the due queue*. State in the UI that "Quên cũng được điểm — chấm thật thì máy xếp lịch đúng" (honest grading is rewarded).
2. Keep the goal ring + confetti; keep streak with 2 leave days/month, shown as a reserve ("còn 2 ngày nghỉ"), auto-applied, with no warning messages about "losing" the streak.
3. Make the memory garden the primary progress display; grow plants on FSRS stability milestones (e.g., interval ≥ 7, 21, 60 days), and show overdue chunks as "khát nước" rather than wilting/dying.
4. Use informational feedback text ("Hôm nay 8 cụm lên cấp — 'make a decision' đã nhớ được 3 tuần") rather than controlling text ("Bạn phải...").
5. Do not add leaderboards, gems or purchasable streak repairs.

### Gaps
- No controlled study found isolating the effect of streaks on learning outcomes (as opposed to engagement); Duolingo data are industry and mostly engagement metrics.
- Goal-gradient effect (people accelerate as they near a goal; Kivetz, Urminsky & Zheng 2006, *Journal of Marketing Research*) is known from prior knowledge but was not verified in this session; it would support showing the ring's remaining distance ("còn 3 cụm") — treat as plausible, unverified.
- Self-determination theory (autonomy, competence, relatedness) is the framework behind Deci et al.; no separate SDT-and-learning-app meta-analysis was retrieved.
- Effects of symbolic XP (vs tangible rewards) on intrinsic motivation were not specifically quantified in sources found.

## Q6. Notification fatigue: frequency limits and optimal reminder counts

### Takeaway
Evidence on the *optimal number* of reminders is thin. What exists shows small per-notification effects, decay with repetition of the same content, and no clear benefit of more notifications per day. Conservative caps and suppression after activity are the defensible default.

### Cited Findings
- Each push message raised next-24-h engagement by ~3.9% on average in a micro-randomised trial with at most one randomised prompt per day; the effect tended (n.s.) to attenuate over 89 days. — [Bidargaddi et al. 2018, JMIR](https://mhealth.jmir.org/2018/11/e10123)
- Duolingo's optimisation was of the *content* of a single daily practice reminder; reusing the same template reduced effectiveness (−0.5%), showing desensitisation to repetitive messages. Reward counted only lessons within 2 h after the reminder. — [Yancey & Settles 2020](https://research.Duolingo.com/papers/yancey.kdd20.pdf)
- Duolingo's own framing (industry): its system is a bandit treating each notification type as an arm with lesson completion as the payoff. — [Duolingo blog: Duo the AI behind the meme](https://blog.duolingo.com/hi-its-duo-the-ai-behind-the-meme/)

### Inferences
- With a single motivated user who already opens Edge daily, the marginal value of the 2nd and 3rd daily reminder is likely small and the annoyance cost (and risk of the user disabling notifications entirely) is real. An extension's notifications appear as Windows toasts, which are more intrusive on a work PC than phone pushes.
- A simple self-adapting rule is feasible without ML: track, per slot, whether a reminder led to a session within 2 h (Duolingo's metric); after ~2 weeks, drop slots that never convert.

### Recommendation for ChunkUp
1. Default: 1 reminder/day at the anchor time; 1 rescue reminder only if the day is still empty; hard cap 2 (3 only by explicit opt-in).
2. Suppress reminders when: the due queue is clear, the goal is met, the user studied in the last 60 min, or the user is on a leave day.
3. Log reminder→session conversion within 2 h per slot (store locally in IndexedDB, append-only like reviewLogs) and show it in a small stats panel; offer to disable slots with ~0% conversion after 14 days.
4. If the user ignores reminders for several consecutive days, back off (e.g., one gentle reminder every 2–3 days) instead of escalating; resume normal schedule after the next session.
5. Rotate message templates; never repeat yesterday's text.

### Gaps
- No peer-reviewed study found that specifies an optimal number of daily learning reminders or a fatigue threshold; recommendations above are inferences from small per-message effects and the novelty-decay finding.
- Classic mobile-notification field studies (e.g., Pielot et al., Mehrotra et al. on interruptibility and notification overload) were not retrieved in this pass; they may add evidence on perceived burden but would not give learning-app-specific counts.
- The behaviour of Edge/Windows toast notifications from an MV3 extension (visibility, focus-assist suppression) is a technical gap, not covered here.
