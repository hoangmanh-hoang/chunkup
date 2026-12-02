# Desirable difficulties, interleaving, generation, contextual variability and leech handling for L2 vocabulary/chunk learning (ChunkUp session design review)

Scope note: this covers one Vietnamese adult learner, A2 to B2, learning English multi-word chunks. Evidence labels: **Strong** means a meta-analysis or several converging controlled experiments; **Moderate** means one or two good controlled L2 experiments, or a meta-analysis with caveats; **Weak** means a single study, indirect evidence, or practitioner convention. Items marked "(not re-verified this session)" come from background knowledge, and their exact numbers were not checked against a source here.

## Q1. Desirable difficulties (Bjork & Bjork 2011): which apply robustly to vocabulary/phrases?

### Takeaway
Spacing and retrieval practice are the most robust desirable difficulties for L2 vocabulary. Generation and contextual variation give moderate, conditional benefits. Interleaving in the category-induction sense is not robust for word material, and its pooled effect for words is negative. A difficulty is only "desirable" if the learner can overcome it. Learners also misjudge which conditions work, so the app, not the learner's feeling of fluency, should decide the schedule.

### Cited Findings
- Bjork & Bjork define desirable difficulties as challenges that trigger encoding and retrieval processes that support learning and retention. They stress that many difficulties are undesirable, both during instruction and afterwards, and that the level of difficulty matters. Chapter in *Psychology and the Real World* (2011), pp. 56–64. — [Bjork & Bjork 2011 PDF](https://bjorklab.psych.ucla.edu/wp-content/uploads/sites/13/2016/04/EBjork_RBjork_2011.pdf)
- **Spacing (Strong for L2 vocab):** Nakata & Suzuki (2019, SSLA 41:287–311) studied L2 word pairs. One week later, spaced learning beat massed learning: 26.62% vs 16.87% correct, which the authors describe as "1.6 times as effective". The effect was d = 0.72 for unrelated words and d = 0.38 for semantically related words. During learning the pattern reversed, with the spaced group at 37.78% vs 70.32% for massed. Learners predicted equal retention for both, and the massed group overestimated its retention. — [Nakata & Suzuki 2019, SSLA (open access)](https://www.cambridge.org/core/services/aop-cambridge-core/content/view/F58BA8D70385603B9C42E408BFCB8A10/S0272263118000219a.pdf/effects-of-massing-and-spacing-on-the-learning-of-semantically-related-and-unrelated-words.pdf)
- **Retrieval practice (Moderate to Strong, depends on dose):** In Qu et al. (2024, Heliyon), 110 Chinese college students learned English–Chinese pairs. When retrieval practice was limited to 2 rounds, it did not beat restudy, but keyword plus retrieval did. Miyatsu & McDaniel (2019) found no testing effect at 48 h with retrieval alone, a marginal effect with 4 retrieval rounds, and an advantage for keyword plus retrieval over keyword alone at 1 week. — [Qu et al. 2024, PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC10839596); [Miyatsu & McDaniel 2019, Memory & Cognition](https://link.springer.com/10.3758/s13421-019-00936-2)
- **Generation (Strong in lab, d ≈ 0.40):** Bertsch et al. (2007) meta-analysed 86 studies and 445 effect sizes and found a mean d = .40. The effect varied a lot by moderator. A later update by McCurdy et al. (2020) covered 126 articles and 1,653 estimates. — [Bertsch et al. 2007, PubMed](https://pubmed.ncbi.nlm.nih.gov/17645161/); [McCurdy et al. 2020, PBR](https://link.springer.com/10.3758/s13423-020-01762-3)
- **Interleaving (Negative for words):** Across 59 studies, Brunmair & Richter (2019) found an overall g = 0.42, but g = −0.39 for word materials (13 effect sizes, 95% CI [−0.64, −0.14]), meaning blocking did better. — [Brunmair & Richter 2019 preprint](https://www.psychologie.uni-wuerzburg.de/fileadmin/06020400/2019/Brunmair_Richter_in_press__2019_META-ANALYSIS_OF_INTERLEAVED_LEARNING.pdf); [PubMed](https://pubmed.ncbi.nlm.nih.gov/31556629/)
- **Errorful generation, i.e. guessing before feedback (Moderate, contested):** Potts & Shanks (2014) found that guessing wrongly and then getting feedback improved memory for novel word definitions and translations compared with reading. Participants believed the opposite. Seabrooke et al. (2019, JML) found that it improved recognition but hurt cued recall, summarised as "items, not associations". — [Potts & Shanks (UCL)](https://discovery-pp.ucl.ac.uk/id/eprint/1399515/1/RPottsLastRevision.pdf); [Seabrooke et al. (Bristol)](https://research-information.bris.ac.uk/ws/files/170233459/Seabrooke_et_al_2018.pdf)

### Inferences
- ChunkUp's rule of only one skill per chunk per day enforces spacing between skills of the same chunk. This fits the spacing evidence. The low in-session accuracy that spacing produces is expected and is not a sign of failure, so the UI should tell the learner this. Nakata & Suzuki show learners misjudge spacing.
- Sorting the queue by "lowest predicted recall first" puts the hardest retrievals first. No study was found that tests this ordering. It risks a run of failures at the start of a session, which could be an undesirable difficulty for an A2 learner, especially on productive skills.
- A failed card needs at least one successful in-session retrieval before it leaves, because the retrieval benefit depends on dose (Qu et al.; Miyatsu & McDaniel).
- **Recommendation:** keep spacing and retrieval as the core. Keep "one skill per chunk per day" but allow a same-session relearning step after a lapse: re-test after a few other cards until correct once. Replace strict "lowest recall first" with mixed blocks, for example alternating low-recall and medium-recall cards, or capping consecutive predicted failures at 2. Show a short message that errors during review are expected and useful.

### Gaps
- No study found on ordering review cards by predicted recall within a session (hardest-first vs mixed) for L2 vocabulary.
- Kim & Webb's L2 spacing meta-analysis (2022) was not re-verified this session, so its effect sizes are not reported here.

## Q2. Interleaving: evidence for verbal material vs category induction; similar vs dissimilar; should confusable chunks be contrasted or separated?

### Takeaway
Interleaving reliably helps inductive discrimination between similar categories, mainly with visual material. For word lists it tends to hurt (g = −0.39). For L2 rules and grammar such as verb tenses, it can help when spread across sessions. When confusable words are presented together, the overall recall score does not change, but learners make more within-set mix-ups. Spacing reduces those mix-ups. ChunkUp's plan already matches this evidence: introduce confusables on different days, then contrast them deliberately once both are known.

### Cited Findings
- **Brunmair & Richter (2019), meta-analysis of interleaving:** overall g = 0.42. Paintings g = 0.67, maths g = 0.34, expository texts not significant, words g = −0.39. Interleaving was stronger when categories were more similar to each other, when items within a category were less similar, and when the material was more complex. The authors are "reluctant to recommend interleaving for learning materials such as mathematical tasks, expository texts, grammar rules, foreign languages or words", saying it "could even impede learning". They also caution that the negative effect for words may come from the task types used in the few word studies rather than from words themselves. **Strong for the overall pattern; Weak for the word estimate (few studies).** — [Brunmair & Richter 2019 preprint](https://www.psychologie.uni-wuerzburg.de/fileadmin/06020400/2019/Brunmair_Richter_in_press__2019_META-ANALYSIS_OF_INTERLEAVED_LEARNING.pdf)
- **L2 grammar, positive under conditions (Moderate):** Pan et al. had adults practise Spanish preterite vs imperfect conjugation. Interleaving beat blocking when practice was spread over multiple sessions, but not in a single session. — [Pan, Tajran, Lovelett, Osuna & Rickard 2019](https://sc-pan.github.io/pdf/PTLOR_2019W.pdf). Pan et al. (2024) extended this to Spanish and French and found interleaving improved conjugation in all experiments. The interleaved group alternated two tenses per session; the blocked group did one tense per session. — [Pan, Rodriguez-Flores, Kaku & Lai 2024](https://sc-pan.github.io/pdf/PRKL_2024.pdf)
- **Not always:** a 2019 Pan et al. study found that purely random (Exp. 1) or systematically alternating (Exp. 2) schedules did not beat blocking. The benefit depends on matching the schedule to the task. — [Pan, Lovelett, Phun & Rickard 2019](https://sc-pan.github.io/pdf/PLPR_2019.pdf)
- **Semantic clustering, i.e. learning similar words together:** Nakata & Suzuki reviewed 13 studies. Six found that clustering inhibits learning (Erten & Tekin 2008; Finkbeiner & Nicol 2003; Tinkham 1993, 1997; Waring 1997; Wilcox & Medina 2013). Two found negative effects only under limited conditions (Higa 1963; Papathanasiou 2009), Ishii (2015) found no difference, and four found positive effects. In their own controlled experiment, related and unrelated sets did not differ in translation accuracy (delayed: 21.95% vs 22.54%). However, related sets produced more within-set errors, both during learning and on the posttests. Spacing reduced within-set errors for related words. The authors still endorse avoiding semantic clustering because within-set errors (e.g., saying *teacher* for *student*) can cause miscommunication. **Moderate.** — [Nakata & Suzuki 2019, SSLA](https://www.cambridge.org/core/services/aop-cambridge-core/content/view/F58BA8D70385603B9C42E408BFCB8A10/S0272263118000219a.pdf/effects-of-massing-and-spacing-on-the-learning-of-semantically-related-and-unrelated-words.pdf)
- **Thematic clustering is different:** Tinkham's Illinois dissertation reported that semantic clusters were harder to learn than unrelated sets, while thematic clusters (words linked by a situation, e.g., "vacation": *pack, suitcase, beach*) were easier than unrelated sets. **Weak to Moderate.** — [Tinkham, IDEALS Illinois](https://ideals.illinois.edu/items/19069)

### Inferences
- ChunkUp's "interleaving" mixes different chunks so that neighbouring cards differ in skill and topic. That is closer to spacing plus variety than to the category induction Brunmair & Richter studied, so their negative word result does not directly condemn it. Still, there is no evidence that spreading topics apart by adjacency helps. Thematic grouping may even help when chunks are first introduced.
- Confusable chunks (e.g., *make a decision / take a decision*, *look forward to / look up to*, *in time / on time*) are a semantic or form-similarity cluster. Presenting them together at first encoding increases within-set errors. The planned rule (two B-for-A confusions → contrast drill; never introduce A and B on the same day) matches Nakata & Suzuki's findings. It also matches Brunmair & Richter's finding that interleaving helps when categories are highly similar to each other, because by then the task is discrimination, not first encoding.
- The sentence transformation types (negative, passive, question) behave like grammar rules. Pan et al. suggest each type should first be learned on its own, then interleaved across sessions.
- **Recommendation:**
  - Keep adjacent cards different in chunk. Drop strict topic separation, and allow the same topic or theme in a new-card batch (thematic grouping).
  - Never put near-synonyms or chunks with similar form in the same new-card batch or next to each other in review.
  - Start the contrast drill only after both A and B have at least one successful independent review. Make it a short discrimination task (choose A or B in a context with feedback explaining the difference). Schedule it as its own card type, at most once per day.
  - For layer 4 transformations, introduce each transformation type on its own, then mix types in later sessions rather than within the first session.

### Gaps
- No study was found that tests interleaving specifically for English multi-word chunks or collocations.
- Carvalho & Goldstone's work on interleaving for similar vs dissimilar categories was not re-verified this session.
- No direct experiment compared "contrast drill after confusion" with "keep confusables permanently separated" for L2 vocabulary. The recommendation is an inference from the two literatures above.

## Q3. Generation effect and learner-generated sentences (Barcroft TOPRA, Involvement Load Hypothesis)

### Takeaway
Generation helps memory in general (d ≈ 0.40). In L2, though, writing sentences while a new word form is still being learned can hurt that form, because meaning-focused processing uses up resources the form needs (Barcroft's TOPRA account). The ILH meta-analysis finds that "evaluation", meaning deciding how a word fits a context as in sentence writing, is the strongest driver of incidental learning. The two findings fit together if the learner writes sentences only after the form-meaning link is established. For chunks made of familiar words, that point is reached early.

### Cited Findings
- Bertsch et al. (2007): 86 studies, mean generation effect d = .40, with large variation by moderator. Later reviews cite cued recall as the largest effect (d ≈ 0.55). **Strong (lab, mostly L1).** — [Bertsch et al. 2007, PubMed](https://pubmed.ncbi.nlm.nih.gov/17645161/); [McCurdy et al. 2020](https://link.springer.com/10.3758/s13423-020-01762-3)
- Barcroft (2004, *Second Language Research* 20) found strong negative effects of sentence writing on L2 lexical acquisition in two experiments. The explanation is that semantic processing can use up resources that would otherwise go to new word forms. **Moderate.** — [Barcroft 2004 record (WUSTL)](https://profiles.wustl.edu/en/publications/effects-of-sentence-writing-in-second-language-lexical-acquisitio/)
- TOPRA predicts that extra semantic or structural processing lowers the resources available for mapping in L2 vocabulary learning. — [Cambridge article citing TOPRA](https://www.cambridge.org/core/product/E785E9225B1D21D5C5B0B2B7C1D0655C/core-reader)
- Word-writing (copying) effects in the literature range from negative (Barcroft 2006, 2007; Xu et al. 2013) to positive (Bogaards 2001; Thomas & Dieter 1987). — [UWE repository: Re-examining the effects of word writing](https://uwe-repository.worktribe.com/OutputFile/869189)
- Pichette et al. (2011, Applied Linguistics) found that the research comparing reading and writing tasks for L2 vocabulary is too thin for definitive conclusions. — [Pichette et al. 2011 PDF](https://r-libre.teluq.ca/406/1/Pichette_AppliedLinguistics_2011.pdf)
- **ILH meta-analysis:** Yanagisawa & Webb (2021, *Language Learning* 71(2): 487–536) covered 42 studies, 398 effect sizes and N = 4,628. Evaluation contributed most to learning, then need; search contributed nothing. Involvement load mattered more than time on task, and test format and frequency moderated gains. **Strong for incidental-learning tasks.** — [Yanagisawa & Webb 2021 (zendy)](https://zendy.io/title/10.1111/lang.12444); follow-up "ILH Plus" model, [SSLA 2022](https://www.cambridge.org/core/services/aop-cambridge-core/content/view/5C5984B326F37FBF3A3DDA3C0EB2996C/S0272263121000577a.pdf/involvement_load_hypothesis_plus.pdf)

### Inferences
- Barcroft's participants learned brand-new word forms. Most ChunkUp chunks combine words the learner already knows (*take a break*, *in charge of*). The hard part is the conventional combination and its use, not a new form. TOPRA's form-learning cost should therefore be smaller for chunks than for new words, and ILH "evaluation" benefits (fitting the chunk into one's own context) should apply.
- When a chunk contains a new content word, such as *a hectic schedule*, writing sentences at first exposure carries the Barcroft risk.
- Layer 4 (transform sentences, write own sentences) is the highest-evaluation activity. It is best used as a retrieval-plus-generation task after the learner can recall the chunk, not as part of first encoding.
- **Recommendation:**
  - Keep learner sentence writing, but gate it. It unlocks only after the chunk has been recalled correctly at least once on a later day, or immediately for chunks with no new word form.
  - At first exposure, use light generation instead: fill the gap from the L1 cue, or complete the frame.
  - Treat free sentence writing as an occasional skill card (for example, one per chunk per stage), not as a step in every session. Its cost in time per item is high.
  - Give automatic or self-check feedback on the chunk's form, since the app cannot fully grade free text.

### Gaps
- No controlled L2 study was found that tests sentence writing specifically for multi-word chunks made of known words.
- Exact effect sizes for sentence writing in the Barcroft studies were not retrieved.
- The ILH meta-analysis concerns incidental learning. Its transfer to intentional SRS review is an inference.

## Q4. Contextual (encoding) variability: does rotating example sentences help retention?

### Takeaway
Overall, contextual diversity helps word learning (meta-analytic d = 0.44). The benefit is mainly for generalising the meaning to new contexts. Newer controlled work shows that early on, a single coherent context ("anchoring") can give better recall of meaning, and diversity does not help learning of the word form. Rotation is good, but it should start after an anchor.

### Cited Findings
- Chen, Miller & Ke (2026, *Applied Psycholinguistics* 47, e26) meta-analysed 20 studies of L1 and L2 learners. Behavioural studies showed a significant benefit of contextual diversity, d = 0.44. Eye-tracking reading-time measures were also affected (more attention to the word). Age was a key moderator. The abstract does not give separate L1/L2 or form/meaning breakdowns. **Moderate (small k).** — [PolyU summary of Chen et al. 2026](https://www.polyu.edu.hk/lst/research/publications/journal-papers/2026/0619-the-effect-of-contextual-diversity/)
- Hulme et al. (2023, *Psychonomic Bulletin & Review* 30:2338–2350): adults learned 8 pseudowords, presented in one narrative or across five narratives. Diversity did not affect word-form learning. More semantic features were recalled for words learned in a single context. The authors conclude that early meaning learning is boosted by anchoring a word to one coherent discourse. A review cited there argues that variability makes initial acquisition harder but helps as learning progresses. **Moderate.** — [Hulme et al. 2023, PBR](https://link.springer.com/10.3758/s13423-023-02316-z)
- Joseph & Taylor (2022/2023, QJEP, n = 239): diversity did not influence word-form learning but improved generalising learned meanings to new contexts. **Moderate.** — [Joseph & Taylor, PMC](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10280660/); [UCL copy](https://discovery.ucl.ac.uk/10155594/1/QJE-STD-22-091.R1.pdf)
- Mak, Hsiao & Nation report that once an anchoring opportunity was given, novel word forms were learned better in the high-diversity condition. Journal and details were not confirmed this session. **Weak (unconfirmed venue).** — [Oxford ORA record](https://ora.ox.ac.uk/objects/uuid:a164a856-1c92-48c2-addb-ea5cdc649e48/files/rnk322d69b)

### Inferences
- ChunkUp currently uses a different example sentence at every review, from the first review on. The evidence suggests a "one anchor first, then variety" schedule. This should help with both early recall of meaning and later transfer to new contexts, which matters for chunks used productively.
- Rotation also stops the learner from recognising a card by its sentence instead of recalling the chunk, which is a practical SRS benefit.
- **Recommendation:**
  - Give each chunk one canonical anchor sentence, used at teaching and on the first 1–2 reviews (or until the first successful review on a later day).
  - After that, rotate through 3–5 varied, self-written sentences of different genres (conversation, email, narrative).
  - After a lapse, return to the anchor sentence on the relearning step, then resume rotation.
  - Store the anchor sentence per chunk in the data model.

### Gaps
- No study found specifically on rotating example sentences in flashcard or SRS review of L2 chunks.
- The Chen et al. (2026) breakdown by L2 vs L1, delayed vs immediate, and form vs meaning was not available (abstract only).
- Johns, Dye & Jones (2016), Bolger et al. (2008) and Elgort et al. were not re-verified this session.

## Q5. Leech strategies: mnemonics, imagery, contrast, error correction, extra retrieval, suspend vs keep

### Takeaway
Little research studies "leeches" as such; the concept comes from SRS practice. Anki's default flags a card at 8 lapses and can suspend it. The best-supported rescue techniques for stubborn L2 form-meaning links are: (a) a keyword mnemonic combined with retrieval practice; (b) more spaced retrieval to a criterion; and (c) attempt-then-feedback with a short explanation of the error. Contrast drills fit leeches caused by confusion. ChunkUp's planned cure stacks many activities at once (all layers, errors, confusables, 2 sentences, 3 shadowings). That is likely too heavy, and it is not targeted at the cause of the failure.

### Cited Findings
- **Anki convention:** each review lapse increments a counter. At 8 (default), the note is tagged "leech" and, depending on settings, suspended. The threshold and the action are configurable. Warnings repeat every half-threshold, e.g. 12 and 16. **Practitioner convention, not evidence.** — [Anki manual: Leeches](https://docs.ankiweb.net/manual/leeches); [Anki forum on default action](https://forums.ankiweb.net/t/questions-about-the-leech-tag-and-suspended-cards/18531)
- **Keyword plus retrieval (Moderate):**
  - Qu et al. (2024): keyword plus retrieval beat restudy when retrieval alone (2 rounds) did not; both imposed and learner-generated keywords helped. Also reported: when retrieval reaches criterion, the keyword may no longer be needed. — [Qu et al. 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC10839596)
  - Miyatsu & McDaniel (2019): keyword plus retrieval beat keyword alone at 1 week. — [Miyatsu & McDaniel 2019](https://link.springer.com/10.3758/s13421-019-00936-2)
  - Chiu & Hawkins (2023): for Taiwanese 8th-grade EFL learners, the combination beat retrieval alone for productive vocabulary over the longer term. — [JEFL 2023, DOAJ](https://doaj.org/article/035cb63742544fc19fcd8228faec5938)
- **Errorful generation with feedback (Moderate, mixed):** guessing and then getting feedback improved memory for translations compared with reading, partly through curiosity about the correct answer (Potts, Davies & Shanks 2018). A replication found better recognition but worse cued recall. — [Potts & Shanks](https://discovery-pp.ucl.ac.uk/id/eprint/1399515/1/RPottsLastRevision.pdf); [Errorful generation, Shanks lab](https://discovery-pp.ucl.ac.uk/10052994/1/Shanks_Errorful%20generation%20FINAL.pdf); [Seabrooke et al.](https://research-information.bris.ac.uk/ws/files/170233459/Seabrooke_et_al_2018.pdf)
- **Interference as a cause of failure:** related items produce within-set errors, and spacing them apart reduces those errors (Nakata & Suzuki 2019). This supports separating a leech from its confusable partner and running a contrast drill. — [Nakata & Suzuki 2019](https://www.cambridge.org/core/services/aop-cambridge-core/content/view/F58BA8D70385603B9C42E408BFCB8A10/S0272263118000219a.pdf/effects-of-massing-and-spacing-on-the-learning-of-semantically-related-and-unrelated-words.pdf)
- **Sentence writing during unstable form learning can hurt the form** (Barcroft 2004). This argues against requiring 2 own sentences while a leech's form is still failing. — [Barcroft 2004](https://profiles.wustl.edu/en/publications/effects-of-sentence-writing-in-second-language-lexical-acquisitio/)

### Inferences
- A leech threshold of 4 lapses for "cure" and 8 for "suggest suspend" is reasonable. The 8 matches Anki's default. With FSRS-6, lapses can also be read against the card's difficulty parameter. A card whose FSRS difficulty saturates near its maximum is a natural leech signal too.
- Leeches fail for different reasons, and the cure should target the reason:
  - **Form recall:** the learner cannot produce the chunk. Fix with a keyword or sound-link to Vietnamese, plus retrieval to criterion. Shadowing may help phonological form.
  - **Confusion:** the confusion log shows the learner answering B for A. Fix with the contrast drill, and separate A and B in the schedule.
  - **Meaning or use:** fix with the anchor sentence plus 1–2 varied contexts and a short explanation of the error.
  - **Card problem:** the prompt is ambiguous or has several valid answers. Fix by rewriting the card. Practitioners commonly report this as a frequent cause; no study was found.
- Running everything at once (all layers, errors, confusables, 2 own sentences, 3 shadowings) adds load and time without targeting, and may become an undesirable difficulty for an A2 learner.
- No evidence was found comparing suspend vs keep. Suspending removes a source of repeated failure and wasted time, but loses exposure. A middle path is "suspend, then reintroduce later as a new card, after rewriting it or after related chunks are mastered".
- **Recommendation:**
  1. At 4 lapses, run a diagnosis step (automatic, from the confusion log and the failing skill).
  2. Apply one targeted cure per round, at most about 3 minutes:
     - Confusion: contrast drill.
     - Form: optional Vietnamese keyword or image hint that the learner writes, then recall to criterion within the session (correct twice, spaced a few cards apart).
     - Use: anchor sentence plus 1 own sentence, only if the form is already recalled.
     - Pronunciation-linked failures: shadowing 2–3 times.
  3. Show the common-error note as feedback after an attempt, not before (attempt-then-feedback).
  4. At 8 lapses, offer three choices: rewrite card / suspend for 30 days, then reintroduce as new / keep. Do not hard-delete.
  5. Log which cure was applied, so its effect can be measured later on this single learner.

### Gaps
- No meta-analysis of the keyword method was retrieved this session. Atkinson & Raugh (1975) and later meta-analyses (e.g., Wyra, Lawson & Hungi 2007) were not re-verified. The keyword method was developed for single words, and its fit for multi-word chunks is untested.
- No study was found on dual coding or imagery or semantic mapping specifically for leeches or chunks.
- No empirical study was found on what to do with SRS leeches (suspend vs keep vs rewrite), or on leech thresholds.
- Whether shadowing improves retention of chunk meaning or form (as opposed to pronunciation) was not researched here.

## Q6. Cognitive load: too many layers at once for an A2–B2 learner?

### Takeaway
Indirect but consistent evidence: TOPRA, early "anchoring" benefits, and Bjork's warning that many difficulties are undesirable all suggest that presenting word, chunk, frame and transformation plus own sentences in one sitting is too much for a beginner. The layers should be spread across days, unlocked by success.

### Cited Findings
- Bjork & Bjork stress that the level of difficulty matters and that many difficulties are undesirable. — [Bjork & Bjork 2011](https://bjorklab.psych.ucla.edu/wp-content/uploads/sites/13/2016/04/EBjork_RBjork_2011.pdf)
- TOPRA: adding semantic or structural processing reduces the resources available for form-meaning mapping in early L2 vocabulary learning. — [Cambridge article citing TOPRA](https://www.cambridge.org/core/product/E785E9225B1D21D5C5B0B2B7C1D0655C/core-reader); [Barcroft 2004](https://profiles.wustl.edu/en/publications/effects-of-sentence-writing-in-second-language-lexical-acquisitio/)
- Variability makes initial acquisition harder but helps later; anchoring in a single context boosts early meaning learning. — [Hulme et al. 2023](https://link.springer.com/10.3758/s13423-023-02316-z)
- Interleaving grammar tenses helped when spread across sessions but not within a single session. — [Pan et al. 2019](https://sc-pan.github.io/pdf/PTLOR_2019W.pdf)

### Inferences
- ChunkUp's 4-layer model (word, chunk, frame, transformation) is a sensible progression. The risk lies in delivering all layers in one session per chunk.
- Matching difficulty to level (A2 vs B2) is an inference: B2 learners will have stable forms for more component words, so they can reach layers 3–4 sooner.
- **Recommendation:**
  - Day 0 (teach): layer 1 (only new component words), layer 2 (chunk with anchor sentence, audio), and one easy retrieval.
  - Layer 3 (frame) unlocks after the first successful review on a later day.
  - Layer 4 (transformations, own sentences) unlocks after a second successful review, one transformation type at a time.
  - Use FSRS stability or retrievability to gate the layers, for example unlocking layer 4 when stability ≥ ~7 days. That threshold is a design choice, not evidence-derived.
  - Cap new chunks per day (e.g., 5–10 for A2) so that layer unlocking does not pile up.

### Gaps
- No controlled study was found that tests staged versus all-at-once presentation of multi-layer chunk instruction in L2. Cognitive Load Theory sources (Sweller et al.) were not retrieved this session.
- The stability thresholds proposed for layer unlocking are design suggestions, not drawn from evidence.
