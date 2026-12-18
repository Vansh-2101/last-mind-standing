# Designing a fair cut

## Pace and difficulty

A fixed 20% cut would leave about 17 of 100 after eight rounds. The survivor targets are 80, 64, 51, 40, 25, 12, 5 and 1. A match lasts 324 seconds plus online waiting. The opening gives people time to learn. The closing forces separation. Correct answers beat mistakes, then elapsed time decides within each group. A timeout comes last. A seeded draw breaks exact ties. This keeps the schedule predictable even when everyone misses, at the cost of occasionally rewarding a fast guess.

The UTC day and round determine the puzzle. Difficulty follows 1, 2, 3, 4, 6, 7, 9, 10. Arithmetic expands operands and adds a second product. Sequences have constant second differences, stated explicitly to bound ambiguity. Numeric distractors move closer as difficulty rises. Deduction adds speakers to a chain anchored in a verifiable statement. Memory adds a digit per level and shows the string for three seconds. The solver enumerates the offered options under the stated rule and requires exactly one match to the intended answer. It does not establish uniqueness over arbitrary sequence rules.

Bots draw log-normal solve times with a skill-adjusted median. A logistic accuracy curve approaches the four-choice guessing rate as difficulty rises. These are starting assumptions. Human difficulty and final-round failure rates remain unmeasured.

## Rating

For each player use weight exp((rating − 1200) / 400). In finish order, the Plackett–Luce probability of each next player is their weight divided by remaining weight. Apply a rounded gradient step of 32 times (1 − weight × sum of reciprocal remaining weights through that player's place). The implementation computes all steps from pre-match weights. A strong favorite gets little credit for an expected win and pays more for an early exit.

One ordering captures the whole field. Converting the finish into 99 Elo duels per person would treat correlated outcomes from the same puzzles as independent games unless carefully reweighted. Plackett–Luce still assumes a single latent ability and a strict ordering. Simultaneous eliminations and memory specialists challenge both assumptions. The category panel shows raw correct/attempted counts including timeouts, with unplayed types marked separately.

## Integrity and calibration

Online play uses server receipt time, first valid lock, increasing sequence numbers, current-round checks, a 350 ms minimum after choices open and a per-connection message cap. Memory choices stay hidden during the flash. Network delay still hurts fast players. The daily seed is reproducible offline, so rehearsals and automated solving are possible. For ranked play use private daily variants, authenticated accounts and one scored entry per account. Keep practice separate.

Track D1 and D7 return by first mode, round completion and correctness by rating band, post-elimination watch time, timeout rate by latency, and rating percentiles over time. Exclude bots and repeats. Fit item difficulty from first-attempt accuracy conditional on pre-match rating. Compare new seeds to held-out anchors to distinguish population changes from puzzle drift. Adjust generator ranges between days, validate with a holdout cohort, then refit bot times from human percentiles. Never change a live puzzle for an individual.
