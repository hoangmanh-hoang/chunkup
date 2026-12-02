# Spacing schedules, desired retention, successive relearning and response latency — evidence for tuning ChunkUp's scheduler

Scope: the evidence behind ChunkUp's scheduling layer. ChunkUp uses FSRS-6 via ts-fsrs, r = 0.85 for recognize and cloze and 0.90 for produce, 1m/10m learning steps for recognize only, a 10m relearning step, fuzz, and a maximum interval of 3650 days. Wrong cards come back in the same session after 3–5 other cards. A new-card throttle and a "mastered/retire" rule decide workload, and response time is used to grade answers automatically.
Evidence-strength labels: **strong** = meta-analysis or several controlled experiments; **moderate** = one or a few controlled experiments, or very large observational benchmark data; **weak** = simulation, community analysis or extrapolation.
Research ran 2026-12-02 with about 20 tool calls. Several primary PDFs could not be read in full (noted in the Gaps sections).

---

## Q1. Spacing and lag effects (Cepeda 2006/2008), expanding vs equal intervals, and what they imply for long horizons

### Takeaway
Spacing beats massing. That is a strong, meta-analytic finding. The best gap depends on how long you need to remember: about 20–40% of a 1-week retention interval, but only about 5–10% of a 1-year interval. Expanding schedules are **not** reliably better than equal-interval ones on delayed tests. The meta-analysis shows no significant difference, though expanding schedules gain an edge as the number of retrievals grows. For an open-ended horizon with no exam date, the ridgeline cannot be applied directly. A per-item memory model such as FSRS is the practical substitute.

### Cited Findings
- Cepeda, Pashler, Vul, Wixted & Rohrer (2006), *Psychological Bulletin* 132(3), 354–380, is a meta-analysis of distributed practice in verbal recall. It covers 839 assessments of distributed practice in 317 experiments from 184 articles. The optimal inter-study interval (ISI) increased as the retention interval (RI) increased. Secondary sources attribute to it the finding that performance was best when ISI ≈ 10–20% of RI. — [PubMed 16719566](https://pubmed.ncbi.nlm.nih.gov/16719566/); [PDF, Vul lab](https://www.evullab.org/pdf/CepedaPashlerVulWixtedRohrer-PB-2006.pdf). **Strong** for "spacing > massing" and for "optimal ISI grows with RI". **Moderate** for the exact 10–20% figure, which I could not verify in the full text.
- The 2006 review found only 14 studies that compared very short gaps (< 3 h) with long gaps (≥ 1 day) at test delays of ≥ 1 day. Evidence at long horizons is therefore thinner than the size of the meta-analysis suggests. — [Cepeda et al. 2009 (cites the 2006 review)](https://home.cs.colorado.edu/~mozer/Research/Selected%20Publications/reprints/Cepedaetal2009.pdf)
- Cepeda, Vul, Rohrer, Wixted & Pashler (2008), *Psychological Science* 19, 1095–1102, ran a study with over 1,350 people. They learned facts, reviewed after a gap of up to 3.5 months, and took a final test up to 1 year later. At every test delay, increasing the gap first improved final performance and then gradually lowered it. As a share of test delay, the optimal gap fell from **about 20–40% of a 1-week delay to about 5–10% of a 1-year delay**. The curve is asymmetric: gaps that are too short hurt more than gaps that are too long. — [PubMed 19076480](https://pubmed.ncbi.nlm.nih.gov/19076480/); [eScholarship PDF](https://escholarship.org/uc/item/0kp5q19x). **Strong** (one very large, well-controlled study that agrees with the meta-analysis). The asymmetry claim comes from my background knowledge of the paper and was not re-verified in this session.
- Kang, Lindsey, Mozer & Pashler (2014), *Psychonomic Bulletin & Review*, ran a 4-week vocabulary study. Expanding retrieval practice (sessions separated by increasing numbers of days) gave the same final recall as equal-interval practice. However, **equal-interval practice gave much higher average recall across the training period**. — [Kang et al. 2014 PDF](https://home.cs.colorado.edu/~mozer/Research/Selected%20Publications/reprints/KangLindseyMozerPashler2014.pdf); [DOI 10.3758/s13423-014-0636-z](https://www.doi.org/10.3758/s13423-014-0636-z)
- Kang et al. (2014) also summarize Karpicke & Roediger (2007): expanding practice did better on an immediate final test, but equal-interval practice won at longer retention intervals. — [Kang et al. 2014](https://home.cs.colorado.edu/~mozer/Research/Selected%20Publications/reprints/KangLindseyMozerPashler2014.pdf). I did not read the primary 2007 paper.
- Latimier, Peyre & Ramus (2021), *Educational Psychology Review*, is a meta-analysis of 29 studies. It found **no significant difference** between expanding and uniform spacing schedules of retrieval practice. The number of exposures per item explains differences between studies: expanding schedules help more as testing repeats. The authors conclude that the evidence supports spacing but not the belief that intervals should progressively increase. — [Latimier et al. 2021](https://link.springer.com/10.1007/s10648-020-09572-8). **Moderate–strong**.
- Lindsey, Shroyer, Pashler & Mozer (2014), *Psychological Science* 25, 639–647, studied 179 eighth-grade students of third-semester Spanish (vocabulary and short sentences). A personalized review schedule chosen by a Bayesian memory model gave a **16.5% boost** in retention on a cumulative exam about 1 month after the semester, compared with massed study. It also beat a one-size-fits-all spaced schedule by **10.0%**. Both are relative gains. — [Lindsey et al. 2014 PDF](https://home.cs.colorado.edu/~mozer/Research/Selected%20Publications/reprints/LindseyShroyerPashlerMozer2014Published.pdf); [CU Boulder release](https://www.colorado.edu/today/2014/01/21/cu-built-software-uses-big-data-battle-forgetting-personalized-content-review). **Moderate** (one classroom randomized within-student study, language learning).

### Inferences
- FSRS intervals are effectively expanding, because stability grows after each successful recall. Latimier et al. find expanding schedules gain an edge when there are many retrievals, which is the situation in a long-running SRS. The equal-vs-expanding debate therefore does not argue against FSRS. It does argue against artificially steep early expansion, such as large first intervals right after learning.
- The ridgeline gives a sanity check for long horizons. To keep an item for 1–2 years, gaps of roughly 1–2 months, then longer, are in the efficient zone. Very short gaps (minutes to a day, repeated) are on the costly side. A same-day 10-minute step is a within-session correction, not a spacing event for long-term retention.
- Kang 2014 points to a design tension. Equal or shorter early intervals keep items more recallable *during* training, which helps motivation and builds the chunks used later in the "Tự biến đổi câu" (transform the sentence) tier. Expanding intervals save reviews. FSRS's first intervals, which are fitted to the user, are the principled compromise.
- Lindsey 2014 is the closest controlled evidence for model-based personalized scheduling in L2 vocabulary. It supports using a fitted model (FSRS with personal parameters) over fixed ladders.

### Gaps
- I did not verify the exact "10–20%" figure in the full text of Cepeda 2006. I also found nothing on Küpper-Tetzel's work (expanding vs equal schedules, list-learning lag effects) in this session.
- No controlled study tests spacing ridgelines for *multi-word chunks or sentence frames* specifically. All of the evidence above is on single words, facts or definitions.

### Recommendation for ChunkUp
- Keep FSRS-driven, effectively expanding intervals. Do not add a hand-made expanding ladder on top.
- Make sure the **first review after learning a new chunk is the next day, not the same day**. Use the 1m/10m steps only to confirm initial encoding.
- Keep the max interval at 3650 days. The ridgeline does not argue against long intervals once stability is high.
- If a "boost before a test" mode is ever added (for example an IELTS date), set the target gap to about 10–20% of days-until-exam for short horizons and about 5–10% for horizons of 6–12 months. Treat it as a ceiling, not a target, and remember that gaps that are too short cost more.

---

## Q2. Optimal desired retention (FSRS CMRR, Anki defaults, Duolingo HLR) and the state of FSRS-6 vs FSRS-7 benchmarks in 2026

### Takeaway
In FSRS, workload as a function of desired retention r has a minimum. Above the minimum, intervals shrink fast. Below it, forgetting and relearning dominate. Since Anki 24.04, CMRR minimizes **study time ÷ knowledge**, where knowledge is the sum of recall probabilities. 0.90 is the common default. All of this evidence is **simulation-based** (weak–moderate). I found **no controlled human experiment** comparing r = 0.80 / 0.85 / 0.90 / 0.95 on long-term outcomes. On prediction accuracy, the 2026 srs-benchmark shows **FSRS-7 beats FSRS-6**. The gap is modest for reviews across days but **large for same-day reviews**. Neural models (RWKV, LSTM) beat both.

### Cited Findings
- **Definition of optimal retention:** In FSRS, choosing desired retention can "either minimize the workload or maximize the knowledge acquisition". Workload plotted against desired retention has a minimum. Higher retention means shorter intervals and more reviews. Lower retention means more forgetting and relearning. The graphs use default parameters, and real curves vary by learner. — [FSRS wiki: The optimal retention](https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-optimal-retention). **Weak–moderate** (simulation).
- **Objective changed in Anki 24.04:** Before 24.04 the optimizer maximized knowledge acquisition. From 24.04 it minimizes workload/knowledge, with knowledge = the sum of each card's recall probability. The wiki's illustrative example says 31 min/day for 90% beats 30 min/day for 80%, meaning 1 extra minute for a 10% retention gain is likely worth it. — [FSRS wiki](https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-optimal-retention)
- **CMRR is a reference, not a requirement.** Users may set r above the recommendation to remember more. FSRS itself uses only interval lengths and grades. Review times are used only inside the CMRR simulation. A developer said the plan is to replace CMRR with a workload graph. — [AnkiWeb forum summary](https://forums.ankiweb.net/t/why-fsrs-doesnt-takes-into-account-the-amount-of-time-that-i-spend-reviewing-a-card-but-the-cmrr-does/62579); [FSRS forum discussion](https://forums.ankiweb.net/t/questions-regarding-fsrs-optimal-retention-optimization/43168). **Weak** (community and developer statements).
- **Known bias:** One community analysis argues that CMRR simulations prefer counter-intuitively *low* retentions, because unseen (not yet introduced) cards do not count toward "knowledge". It proposes a correction. — [AnkiWeb forum: "Fixing Low Optimal Retention Bias"](https://forums.ankiweb.net/t/fixing-low-optimal-retention-bias/68506.md). **Weak**, unreviewed.
- **Default:** 0.90 is widely used as the starting value. — [RemNote FSRS retention calculator](https://www.remnote.com/fsrs-retention-calculator); [FSRS wiki](https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-optimal-retention)
- **Duolingo HLR:** Settles & Meeder (2016, ACL) introduced half-life regression. It reduced recall-prediction error by **more than 45%** compared with baselines (including Leitner) and improved **daily student engagement by 12%** in an operational user study. The dataset holds about 13 million learning traces. — [ACL Anthology P16-1174](https://preview.aclanthology.org/fix_video/P16-1174.pdf); [Duolingo blog](https://blog.duolingo.com/how-we-learn-how-you-learn). **Moderate** (large field data; the engagement figure comes from the abstract and was not checked against methods).
- A 2026 paper revisits HLR with a mixed-effects, personalized version. — [Ilidio et al. 2026, PMLR v339](https://proceedings.mlr.press/v339/ilidio26a.html). I did not read it.
- **srs-benchmark (open-spaced-repetition, page © 2026), without same-day reviews, 9,999 collections, 349,923,850 reviews.** Log loss / RMSE(bins) / AUC:
  - RWKV-Instant: 0.2773 / 0.02502 / 0.8329
  - LSTM: 0.3332 / 0.05378 / 0.7329
  - FSRS-7 (recency, 100 epochs): 0.3363 / 0.05764 / 0.7243
  - FSRS-7: 0.3401 / 0.0634 / 0.7167
  - **FSRS-6: 0.3460 / 0.0653 / 0.7034**
  - FSRS-5: 0.3561 / 0.0742 / 0.7010
  - HLR: 0.4694 / 0.1275 / 0.6369
  - MOVING-AVG baseline: 0.3369 / 0.05915 / 0.7001

  — [srs-benchmark](https://github.com/open-spaced-repetition/srs-benchmark). **Moderate–strong** for prediction accuracy (huge observational data). Note that this measures prediction accuracy, not learning outcomes.
- **With same-day reviews (10,000 collections, 519,296,315 reviews):** FSRS-7 0.3206 / 0.06148 / 0.7475 vs **FSRS-6 0.3842 / 0.0985 / 0.6830**. The repo says FSRS-7 "is the only version that can give realistic predictions of probability of recall for same-day reviews". FSRS-7 has 34 parameters and FSRS-6 has 21. — [srs-benchmark](https://github.com/open-spaced-repetition/srs-benchmark)
- The benchmark README gives two dataset descriptions: "20 thousand users / ~1.7 billion reviews" (FSRS-Anki-20k) and "10 thousand users / ~727 million reviews" (anki-revlogs-10k). It does not list SM-2 or Anki's default scheduler in the results tables shown. — [srs-benchmark](https://github.com/open-spaced-repetition/srs-benchmark)

### Inferences
- **What r means for intervals (my own calculation, not from a source).** FSRS-6's forgetting curve is R(t,S) = (1 + f·t/S)^(−w20), with f = 0.9^(−1/w20) − 1. Assuming w20 ≈ 0.154, which I believe is near the FSRS-6 default but which is fitted per user, the interval in units of S is:
  - r = 0.95 → ≈ 0.40·S
  - r = 0.90 → 1.0·S
  - r = 0.85 → ≈ 1.9·S
  - r = 0.80 → ≈ 3.3·S

  So the recognize/cloze setting (0.85) gives intervals about **twice as long** as produce (0.90) at equal stability. The real factor depends on the user's fitted w20.
- No human experiment shows that knowledge per minute is maximized at any particular r. The 0.80–0.90 band is supported only by simulations built on the same FSRS model. Running the simulation on the user's own fitted parameters is the best available evidence for a single user.
- Splitting r by skill is sensible. Recognize and cloze are cheap, and a lapse there costs little. Produce is the target skill, and lapsing on production is more costly for the learner's goals. There is no direct evidence for the specific 0.85/0.90 pair.
- The FSRS-6 weakness in same-day prediction (log loss 0.3842 vs 0.3206 for FSRS-7) means the **learning and relearning steps (1m/10m/10m) are scheduled by the weakest part of FSRS-6**. Same-day steps should be kept minimal and not relied on for precision.
- HLR scores far below FSRS-6 in the benchmark (log loss 0.4694 vs 0.3460). Duolingo's model gives no reason to switch away from FSRS. Its 12% engagement result does support the idea that better-calibrated scheduling improves adherence.

### Gaps
- I found no controlled experiment comparing desired-retention targets on long-term human outcomes.
- I did not confirm whether **ts-fsrs supports FSRS-7** as of December 2026. Check the ts-fsrs changelog before planning a migration.
- I did not confirm whether Anki has actually replaced CMRR with a workload graph. The forum statement is about a plan.
- I found no Duolingo work after 2016 with retention-target trade-offs in this session.

### Recommendation for ChunkUp
- **Keep r = 0.85 (recognize/cloze) and 0.90 (produce) as starting values.** They sit inside the band that simulations favour.
- **After about 1,000 reviews per skill, fit personal FSRS-6 parameters.** Then run `npm run sim` for r ∈ {0.80, 0.83, 0.85, 0.88, 0.90, 0.93}, using the user's real average seconds per review per skill. Plot minutes/day and knowledge (ΣR over introduced items). Choose the lowest-cost r, then **shade it up by about 0.02–0.03**, because of the known low-r bias and the wiki's argument that a small time increase for more retention is worth it. Keep r within 0.80–0.93: below 0.80 relearning dominates, and above 0.93 intervals shrink steeply (≈ 0.4·S at 0.95).
- Track FSRS-7 in ts-fsrs. Its main gain is in same-day and short-term prediction. Migrate when ts-fsrs ships it with stable parameters, and re-run the benchmark on the user's own logs. This depends on the reviewLogs being kept complete, which the app's append-only design already does.

---

## Q3. Successive relearning: criterion level, number of sessions, diminishing returns, capping failures, chronic-failure items

### Takeaway
Successive relearning means retrieval practice to a criterion within a session, repeated across spaced sessions. It produces large, durable gains (moderate–strong evidence across lab and classroom studies). The extra benefit of a **higher initial criterion (3 vs 1 correct) fades once items are relearned across sessions**. A criterion of **1 correct recall per session**, across about **3–4 spaced sessions**, is the evidence-backed default. Time per session drops sharply across sessions, which shows diminishing cost. Overlearning within one session pays off only in the short term.

### Cited Findings
- **Definition:** Learners take a memory test with corrective feedback until they correctly recall each item to a criterion (one or more correct recalls). Once an item reaches the criterion, it is dropped for that session. Unmastered items return later in the session. — [Higham et al. 2022, Southampton eprint](https://eprints.soton.ac.uk/449677/); [Dunlosky et al. educator guide](https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-successive-relearning-dunlosky-greve-badali-wissman-rawson.pdf)
- Rawson & Dunlosky (2011), *JEP: General* 140, 283–302, *Optimizing schedules of retrieval practice for durable and efficient learning: How much is enough?*: 533 students across 3 experiments. Higher criterion levels showed **diminishing returns** on final performance. Students who relearned definitions across 5 sessions retained 63% on a final test 1 month after the last relearning session. — [Kent State lab publications](https://www.kent.edu/psychology/comprehension-memory-lab/rawsons-comprehension-memory-lab-publications); [Rawson, Dunlosky & Sciartelli 2013 (ERIC)](https://eric.ed.gov/?id=EJ1036741). **Moderate–strong**. I could not see the primary text, and the numbers come from search summaries.
- Rawson, Dunlosky & Sciartelli (2013), *Educational Psychology Review* 25, 523–548: 183 students across 2 experiments. The large benefit of a higher initial criterion in session 1 **did not persist across relearning sessions**, including after a 1-month retention interval. Relearning to mastery raised exam scores to **84% from 72%** compared with usual study (d ≈ 0.65). — [Springer](https://link.springer.com/article/10.1007/s10648-013-9240-4); [ERIC EJ1036741](https://eric.ed.gov/?id=EJ1036741). **Moderate–strong**.
- Vaughn, Dunlosky & Rawson (2016), *Memory & Cognition*, *Effects of successive relearning on recall: Does relearning override the effects of initial learning criterion?*, examined the same question directly. — [Springer](https://link.springer.com/article/10.3758/s13421-016-0606-y). Per the 2022 review, retention 1 week after initial practice was better after 3 correct recalls than after 1, but **this effect was no longer significant after three relearning sessions**. — [Rawson & Dunlosky 2022, *Current Directions in Psychological Science*](https://journals.sagepub.com/doi/full/10.1177/09637214221100484)
- Rawson & Dunlosky (2022), *Successive Relearning: An Underexplored but Potent Technique for Obtaining and Maintaining Knowledge*:
  - Retention is better when students reach the criterion in **three spaced sessions (1 correct recall each)** than in one session.
  - Their study used **4 relearning sessions, each 1 week apart**, with a criterion of 1 correct recall.
  - It took **almost 5 min per concept** to reach the criterion in initial learning but **under 2 min per concept** in the first relearning session, and learners kept speeding up across sessions.

  — [Rawson & Dunlosky 2022](https://journals.sagepub.com/doi/full/10.1177/09637214221100484). The details come from search-engine extraction of the article, as a direct fetch failed. **Moderate**.
- Higham, Zengel, Bartlett & Hadwin (2022), *Journal of Educational Psychology* 114(5), 928–944, was a classroom study (introductory psychology). Fill-in-the-blank practice ran in 3 sessions, 2 days apart, after each weekly lecture. End-of-semester recall was better with relearning than with restudy, and the paper reports benefits on multiple learning outcomes. — [Southampton eprint](https://eprints.soton.ac.uk/449677/); [LSE Research Online](https://researchonline.lse.ac.uk/id/eprint/115910). **Moderate**.
- **Overlearning:** Rohrer, Taylor, Pashler, Wixted & Cepeda (2005), *Applied Cognitive Psychology* 19, 361–374, had subjects learn vocabulary word–definition pairs, with retention intervals of at least 4 weeks. The overlearning benefit shrank sharply over time, and the authors call it inefficient for long-term retention. There was no overlearning effect for mathematics. — [USF Digital Commons](https://digitalcommons.usf.edu/psy_facpub/1772/); [ERIC full text](https://files.eric.ed.gov/fulltext/ED505637.pdf). **Moderate** (a small number of controlled experiments, consistent with the spacing literature).

### Inferences
- ChunkUp's in-session rule (wrong → return after 3–5 cards until correct, then drop for the day) is a criterion-1 dropout. That matches the evidence-backed default. Requiring 2–3 correct recalls in the same session would be overlearning: costly, with benefits that relearning overrides.
- Each FSRS review day plays the role of a relearning session. With FSRS, an item that has been learned, reviewed and relapsed gets several "sessions" automatically. The 3–4 session prescription is effectively satisfied for every item that survives its first few reviews.
- A lag of 3–5 cards is very short. A correct answer after about 30–60 s may reflect short-term memory rather than relearning. The retrieval-effort idea (Pyc & Rawson, see Gaps) suggests longer within-session lags make the eventual correct recall more useful. A lag that grows with each failure (e.g. 3–5, then 8–10, then end of session) is a reasonable improvement, but it is an inference.
- **An uncapped failure loop is risky in a 30-minute budget.** One leech can eat many minutes and hurt motivation, while each extra failure adds little: FSRS has already recorded the lapse, and stability is set by the first rating of the day.
- Items failed many times ("leeches") are usually badly formed or confusable, not under-practised. More repetitions give diminishing returns. The successive-relearning literature itself does not prescribe a leech policy (see Gaps).

### Gaps
- I could not read the primary texts of Rawson & Dunlosky 2011/2013/2022 or Vaughn et al. 2016. The exact retention percentages by criterion (1 vs 3) and by number of sessions are not verified here.
- Janes, Dunlosky, Rawson & Jasnow (2018), a classroom biopsychology study, was not found or verified in this session.
- Pyc & Rawson (2009), the retrieval-effort hypothesis on within-session lag and criterion, was not retrieved. I cite it only from background knowledge as motivation, not as a verified finding.
- I found no controlled study on capping within-session failures. Anki's leech threshold (default 8 lapses, from background knowledge, not re-verified) is a convention, not research.

### Recommendation for ChunkUp
- **Keep criterion = 1 correct recall per day per card.** Do not demand repeated correct answers in one session.
- **Cap in-session failures at 3 per card per day.** On the 3rd failure, show the full answer with audio and an example, have the learner study it once (no further test), and leave the card for FSRS to reschedule tomorrow. Grow the re-insertion lag with each failure: about 3–5 cards, then 8–12 cards, then end of the session.
- **Rate only the first attempt of the day for FSRS.** Later in-session retries should not add Again ratings that inflate difficulty.
- **Leech rule:** when a card reaches **6–8 lapses** (total Again ratings after graduation), flag it as a leech and suspend it from auto-scheduling. Offer a "rewrite / split the chunk / add a contrastive example / switch skill to recognize first" action. This is a convention-based number (weak evidence).
- No extra relearning sessions are needed beyond what FSRS schedules. FSRS reviews already act as successive-relearning sessions. Make sure new chunks get at least 3 spaced successful retrievals (FSRS will usually do this within the first 2–3 weeks) before treating them as "learned" in UI statistics.

---

## Q4. Overlearning and massed repetition within a session (Rohrer et al. 2005): wasteful?

### Takeaway
Yes, for long-term goals (moderate evidence). Extra correct repetitions within one session give short-term gains that fade sharply by 4+ weeks. Spacing those same repetitions across days is the better use of time.

### Cited Findings
- Rohrer et al. (2005): retention intervals ≥ 4 weeks. Overlearning raised performance briefly, then the benefit diminished sharply. Earlier overlearning studies mostly used short retention intervals, and none went beyond 4 weeks. — [USF Digital Commons](https://digitalcommons.usf.edu/psy_facpub/1772/); [ERIC](https://files.eric.ed.gov/fulltext/ED505637.pdf); [Wikipedia: Overlearning (summary)](https://en.wikipedia.org/wiki/Overlearning)
- Overlearning may still help when only short-term retention is needed. — [Wikipedia: Overlearning](https://en.wikipedia.org/wiki/Overlearning) (secondary)
- Rawson & Dunlosky (2011): diminishing returns as criterion level increases within a session. — [Kent lab](https://www.kent.edu/psychology/comprehension-memory-lab/rawsons-comprehension-memory-lab-publications)
- Cepeda et al. (2008): gaps that are too short are the costly side of the ridgeline. — [PubMed 19076480](https://pubmed.ncbi.nlm.nih.gov/19076480/)

### Inferences
- ChunkUp's 1m/10m learning steps for recognize are not overlearning as such: one correct recall at each step confirms encoding. Two steps plus the in-session retry loop, however, can reach 3–4 same-day exposures. Anything beyond confirming one correct recall is short-term benefit only.
- FSRS-6's poor same-day prediction (Q2) adds a further reason not to over-invest in same-day steps.

### Gaps
- I found no study of overlearning specifically for multi-word chunks or productive (typed or spoken) recall.

### Recommendation for ChunkUp
- **Do not add same-day steps for cloze or produce.** For recognize, consider cutting to a single 10m step, or keep 1m/10m but drop the 1m step once the learner answers correctly on the first exposure.
- Never re-show a card that was already answered correctly today, except under an explicit "extra practice" mode. If such a mode exists, log those answers as non-scheduling so FSRS is not misled.

---

## Q5. Response latency as a memory-strength signal; is time-based auto-grading (Hard/Easy) sound?

### Takeaway
Response time does carry information about memory strength. Adaptive systems that use it (ARTS) beat fixed schedules, and in the benchmark the models that take answer time as input (RWKV, LSTM) are the most accurate. But **FSRS does not use response time**. A large analysis of Anki data found that the expected time ordering of buttons (Again > Hard > Good > Easy) holds for only **39.8% of users**. The analyst explicitly advises **against automatic button selection from time**. ChunkUp's auto-grading should therefore be conservative, per-skill, outlier-robust, and overridable.

### Cited Findings
- **FSRS ignores answer time.** It uses only grades and intervals. Time is used only in CMRR simulations. — [AnkiWeb forum](https://forums.ankiweb.net/t/why-fsrs-doesnt-takes-into-account-the-amount-of-time-that-i-spend-reviewing-a-card-but-the-cmrr-does/62579); [Anki FAQ: what spaced repetition algorithm](https://docs.ankiweb.net/faqs/what-spaced-repetition-algorithm)
- **Expertium analysis of Anki 20k (20k collections, about 1.4 billion reviews):**
  - Average time ordered Again > Hard > Good > Easy for only **39.8%** of users. The rest showed other patterns, and it is unclear how much is noise and how much is personal habit.
  - Time varies between people **and between types of material**.
  - Interruptions (a phone call, a bathroom break) distort timing.
  - The author explicitly does **not** endorse using review time to select the answer button automatically, calling it "WAY" harder to get right than having the user click a button.

  — [Expertium: Buttons](https://expertium.github.io/Buttons.html). **Moderate** (very large data, but community analysis, not peer-reviewed).
- **srs-benchmark:** the "AT" (answer time, ms) feature is an input to LSTM, and review duration is an input to RWKV-Curve and RWKV-Instant. These models top the accuracy table (RWKV-Instant log loss 0.2773 vs FSRS-6 0.3460). FSRS-6 and FSRS-7 do not use it. — [srs-benchmark](https://github.com/open-spaced-repetition/srs-benchmark). The benchmark does not isolate how much of the neural models' gain comes from duration.
- **ARTS (Mettler, Massey & Kellman):** an adaptive spacing algorithm that uses **both response time and accuracy**. Each item gets a priority score computed from accuracy, response time and trials since last presentation. Mettler, Massey & Kellman (2016, *JEP: General*) report that the adaptive schedule outperformed fixed schedules in factual learning. Earlier work had third graders master multiplication facts in about 2 h with ARTS, outperforming a standard-instruction control. — [Mettler, Massey & Kellman 2011 PDF](https://kellmanlab.psych.ucla.edu/files/mettler_massey_kellman_2011.pdf); [Kellman lab: adaptive learning](https://kellmanlab.psych.ucla.edu/research/adaptive-learning-and-learning-technology/); [Mettler & Kellman 2014 PDF](https://kellmanlab.psych.ucla.edu/files/mettler_kellman_2014.pdf); [CogSci 2020: adaptive vs random spacing to mastery](https://cognitivesciencesociety.org/cogsci20/papers/0138/index.html). **Moderate**. Note that ARTS uses RT to set *within-session* re-presentation priority and mastery, not to set a rating for a long-term model.
- **FSRS grading guidance:** choose the button by how hard recall felt, not by the interval it will produce. — [FSRS4Anki docs index](https://docsearch.algolia.com/mcp/docs/repo/open-spaced-repetition/fsrs4anki)
- Lindsey et al. (2014) achieved personalization gains with an accuracy-based latent-state model. Response time was not required for their 10% gain over generic spacing. — [Lindsey et al. 2014](https://home.cs.colorado.edu/~mozer/Research/Selected%20Publications/reprints/LindseyShroyerPashlerMozer2014Published.pdf)

### Inferences
- Speed is a *within-person, within-task* signal. ChunkUp mixes skills with very different motor costs (recognize = click, cloze = type a word, produce = type or speak a sentence). The median must therefore be computed **per skill**, and ideally normalized by answer length (characters or words) for typed answers. Otherwise long chunks will be mis-graded as Hard.
- **Slow → Hard is the safer direction.** A slow correct answer usually signals effortful retrieval, and Hard only modestly shortens the next interval. **Fast → Easy is riskier.** Easy strongly inflates stability, and fast answers can come from recognition-style guessing, a recent same-day exposure, or a memorized card layout. Errors from Easy compound over many months.
- FSRS fits its parameters to the ratings it receives. Systematic auto-grading changes what "Hard" and "Easy" mean, but the optimizer adapts to whatever consistent mapping is used. Consistency matters more than which mapping is chosen. Mixing manual and automatic grades for the same skill adds noise.
- Distraction outliers (tab switch, phone) produce huge times. A clipped or robust median (ignore attempts > 60–90 s, or detect page visibility changes) is needed.

### Gaps
- I found no controlled experiment showing that time-derived Hard/Easy ratings improve FSRS scheduling outcomes or prediction compared with self-rating or 2-button (pass/fail) grading.
- I could not read the full Mettler et al. 2016 paper. Its exact RT thresholds and retirement criteria were not verified.
- SuperMemo's use of response time was not researched in this session.

### Recommendation for ChunkUp
- **Keep slow → Hard, but tighten it.**
  - Use a per-skill rolling median over the last 100–200 correct reviews.
  - For typed skills, normalize by expected typing time: subtract about chars × the learner's median ms/char.
  - Trigger Hard only if time > **2.5×** the median, a bit stricter than the current 2×.
  - Ignore reviews over **90 s** or with a `visibilitychange` (tab hidden) event. Log them with the time missing rather than grading them Hard.
- **Restrict fast → Easy.**
  - Apply it only to **recognize** (and possibly cloze).
  - Require time < 0.5× median, current stability ≥ 7 days, no lapse in the last 3 reviews, and not on the first review of the day after a same-day exposure.
  - Never auto-Easy produce.
- **Make it overridable.** Show the auto-grade for about 1 s with a one-tap override, and log `gradeSource: 'auto' | 'manual'` in reviewLogs (append-only).
- **Use latency as a secondary signal.** Feed latency into in-session re-insertion priority, as ARTS does: slow-correct items get a second, later look within the session, without a new FSRS rating. Do not let it drive the long-term model beyond the Hard rule.
- After about 3 months, audit: compare FSRS calibration (predicted vs actual recall) for auto-graded vs manually graded reviews. If auto-Easy cards lapse more than predicted, turn auto-Easy off.

---

## Q6. Fixed "mastery/retire" thresholds: permastore (Bahrick 1984), long-term maintenance; is retiring at S ≥ 365 days sensible?

### Takeaway
Bahrick's permastore is real but conditional. Knowledge from **extensive** original training declined exponentially for 3–6 years, then stayed roughly stable for decades. Learners with little training lost almost everything. Retiring an item at S(produce) ≥ 365 days with 3 clean produce reviews is a reasonable proxy for "well-learned". But retirement saves very little workload: an S = 365 d card costs about 1 review/year. The risk is concentrated in chunks that are rarely met outside the app.

### Cited Findings
- Bahrick (1984), *JEP: General*: 733 people tested on school Spanish up to 50 years later. Retention was predicted by the level of original training, and rehearsal during the retention interval was mostly negligible. Retention declined exponentially for the first **3–6 years**, then stayed roughly unchanged for **up to ~30 years** before a final decline. — [PubMed 6242406](https://pubmed.ncbi.nlm.nih.gov/6242406/). **Moderate** (large cross-sectional sample, not experimental).
- Only people with more extensive training showed permastore-like retention. Those with only one course often lost all their Spanish within a few years. — [Conway et al., long-term retention PDF](https://users.cs.northwestern.edu/~paritosh/papers/KIP/ConwayLongTermRetention.pdf); [PMC review](https://pmc.ncbi.nlm.nih.gov/articles/PMC9038803)
- Bahrick et al. (1993, foreign-language vocabulary, the "1987/1993 Bahrick" spacing study): long spacing intervals (e.g. 56 days) during training produced better retention years later. — [Bahrick 1987 PDF via Gwern](https://www.Gwern.net/doc/psychology/spaced-repetition/1987-bahrick.pdf). Only partially verified: I saw the link but did not read the text.

### Inferences
- **What retire/re-check means numerically (my own calculation, w20 ≈ 0.154 assumed).**
  - At r = 0.90, a card with S = 365 d is next due about 365 d later.
  - Re-checking "once when predicted R < 0.80" means waiting about 3.3·S ≈ **3.3 years**.
  - So retirement behaves like switching the card to r = 0.80 and dropping it after one more check.
  - The saving is about two reviews over 3 years per mastered card, i.e. seconds per year. For a learner with a few thousand chunks this saving is small. Several hundred retired cards × 1 review/year ≈ about 1–2 reviews/day.
- Bahrick's permastore concerns a *body of knowledge* trained over years with use. It is not evidence that a single flashcard item with S = 365 d is permanent. FSRS's stability estimate at S ≥ 365 d is extrapolated from few long-interval data points per user, so it is less reliable.
- ChunkUp's "mastered" rule mainly helps motivation (a visible milestone) and keeps the queue clean. That is a legitimate UX goal, but it should not be justified as a cognitive "permastore" threshold.
- The "last 3 produce reviews without Again" condition adds robustness against one lucky long-interval success. That is good, since it resembles successive relearning's multi-session criterion.

### Gaps
- I found no study testing retirement or mastery thresholds in SRS against continued scheduling on long-term outcomes.
- I have no data on FSRS calibration specifically at S ≥ 365 d for language chunks.
- The Bahrick 1993 numbers were not verified in this session.

### Recommendation for ChunkUp
- **Keep "Mastered" as a UI milestone, but do not fully retire.**
  - At S(produce) ≥ 365 d with the last 3 produce reviews not Again, mark the card Mastered.
  - Switch it to a **maintenance r = 0.80**, which gives intervals ≈ 3.3·S.
  - Keep scheduling it indefinitely, capped by max interval 3650 d.
- If it fails (Again), remove the Mastered flag and return the card to normal r. FSRS handles the relapse.
- This costs almost nothing, about 1 review every 3+ years per card, and avoids silent decay of chunks that are rarely met outside the app.
- If full retirement is kept for simplicity, re-check once at R < 0.80, then **keep scheduling at r = 0.80** instead of retiring permanently.

---

## Cross-cutting: new-card throttle (F vs B)

### Takeaway
I found no research on throttle formulas. The linear ramp (F ≤ 0.7B → 10 new/day, F ≥ B → 0) is a sensible engineering control. With FSRS, each new card adds a burst of reviews in the first weeks, so the throttle should look ahead.

### Cited Findings
- CMRR and workload simulations model daily review time as a function of new cards and desired retention. Workload is sensitive to the retention target. — [FSRS wiki: The optimal retention](https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-optimal-retention); [AnkiWeb forum: Playing with FSRS simulator](https://forums.ankiweb.net/t/playing-with-fsrs-simulator/63768.md)

### Inferences
- A forecast F based only on "due today" lags behind real load. The cost of today's new cards shows up over the next 7–14 days.

### Gaps
- I found no empirical research comparing throttling policies.

### Recommendation for ChunkUp
- Compute F as the **max (or 0.5·today + 0.5·mean) of forecast minutes over the next 7 days**, using per-skill measured seconds per review, including failure retries.
- Keep the ramp: 10 new/day at F ≤ 0.7B, 0 at F ≥ B.
- Count each new chunk as **all of its skill cards**. For example, one chunk = recognize + cloze + produce means 3 cards, so "10 new/day" may mean 10 chunks = up to 30 cards. Decide explicitly which unit the limit uses.
- Validate with `npm run sim` at B = 30 min. Over 180 simulated days, the target is that the daily load rarely goes above B.
