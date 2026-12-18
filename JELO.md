# A creator workflow for Jelo

A creator asks for “a row of numbers where the jumps grow, with tempting wrong answers.” The assistant proposes a constrained recipe with a starting value, initial gap, gap increment, term count and distractor offsets. The preview shows the rule players will see and a worked solution.

1. Compile the recipe from allowlisted operators. Keep arbitrary model-generated code out of the match process.
2. Build the sequence by accumulating gaps. Independently test each candidate by checking constant second differences across the completed row.
3. Sweep seeds at every difficulty. Reject a recipe for ambiguous choices, duplicates, disagreement with the intended answer, oversized text or excess execution time. Return the failing seed and rendered puzzle to the creator.
4. Preview the smallest and hardest examples on a phone. Ask a human reviewer whether the wording actually specifies the rule.
5. Publish an immutable recipe version with its solver and regression seeds. Store version plus seed with each match so replays survive edits. Roll back a version if first-attempt accuracy or solve time drifts outside its reviewed range.

The current game supplies the generator, solver and seed sweep. The recipe editor and review service are proposed extensions.
