# Chaos Engine

The Chaos Engine adds reading-specific symbolic emphasis after the visitor has chosen and oriented the cards. Its output is a prompt resource, never authority over the draw or a claim of prediction.

## Input and seed

At reading start, shuffle, cut, each selection and each reveal, the browser records a wall-clock event timestamp and uses `performance.now()` for elapsed intervals. It derives selection and reveal intervals, shuffle-to-cut duration, and the selected order. `crypto.getRandomValues` supplies independent entropy. SHA-256 over the event material creates a reproducible non-negative 31-bit seed for that reading. Reproducibility means that the same recorded input can be hashed again; independent entropy means new readings normally differ.

The monotonic timings influence the seed but are not interpreted as mood, intent or personality. Raw event timestamps and intervals are discarded immediately after calculation. AI requests contain only the seed, a narrative style/emphasis, name calculation, bounded Law of Fives result and detected symbolic coincidences. No raw timing values leave the page.

## Name numerology

The initial system is English ordinal: A=1 through Z=26. The result stores letter values, total, each digit-sum reduction, reduction count, final reduced value and reversed total. Empty names and names containing unsupported characters return an explicit unsupported result. The original supplied name remains available for address in the conversation. Future systems should be added as explicit mappings with a clear character support check.

## Law of Fives

The bounded calculator checks direct five, a non-zero multiple of five, digit reduction to five, and a short list of explainable arithmetic constructions (reversal difference, reduced value minus reduction count, digit sum minus reduction count, and remainder). It records the expression, method, level and attempt count. If no arithmetic relationship is found, it records five bounded failures as level-five divine intervention. No recursive search is performed and the language model does no arithmetic on the visitor's behalf.

## Coincidences and restraint

The engine reports actual name/card number matches, repeated ranks, repeated suits, all-upright/all-reversed spreads, relevant card numbers 5 and 23, and a selection interval divisible by five. It distinguishes direct observed relationships from constructed Law of Fives associations. The prompt directs Eris to leave observations unspoken when they do not suit the conversation.

The selected style is derived from the seed and includes measured, wry, mischievous, philosophical or tender. A small emphasis value varies presentation while traditional meanings remain attached to the immutable cards. It is acceptable for the Oracle not to mention a coincidence or the Law of Fives at all.

## Privacy and boundaries

All calculation runs in the browser. Neither timing nor personal readings are persisted. The derived symbolic output may accompany a reading to the selected AI provider, as disclosed in the app and README. Behind the Veil displays the calculation and actual response metadata, not raw timing, secrets or internal reasoning.
