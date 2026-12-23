# INFORMING-KNOWLEDGE

Clinical ground truth for the EEG simulator: facts a neurologist could confirm by **looking at
the display**, recorded so they survive refactors, rewrites, and model changes.

This file is not documentation of how the code works — the engine source (`src/engine/`) is
that. This is a list of things that must remain **true of the output**, whatever the
implementation happens to be.

> **71 entries · highest ID `IK-071` · 46 enforced by an automated check, 25 unverified in code.**

---

## Edit protocol

This file is governed by a stricter rule than the rest of the repo.

1. **Claude never edits this file as a side effect of another task.** Not to "keep it in sync",
   not to fix a typo noticed in passing, not while implementing something it relates to.
2. **Claude edits it only when explicitly asked**, and proposes the exact diff for approval
   before writing.
3. **The user does not hand-edit it** — changes are always requested from Claude, so every
   change passes through review.
4. **Entries are append-only.** IDs are never reused and never renumbered. A fact that turns
   out to be wrong or superseded gets `Status: retired` plus a pointer to its replacement; it is
   not deleted. The history is the audit trail.

**If code and an entry disagree, that is a finding — stop and surface it.** Do not quietly
change the code to match the entry, or the entry to match the code. One of them is wrong, and
which one it is is a clinical question, not an implementation detail.

---

## Entry format

Every entry has an ID, a claim, an observable consequence, an optional mechanism, a check, and
a status.

```markdown
### IK-NNN — Short title

**Claim.** The clinical fact, stated plainly, in observation space.

**Observable.** What you would actually see in the simulator, concrete enough to be
disproved: which montage, patient state, and toggles; which channels; what
amplitude, duration, direction, or frequency.

**Mechanism.** *(optional, non-binding)* Candidate physiological explanations. More than
one may be listed. Nothing here is asserted by the entry, and no **Check** may depend on it.

**Check.** The automated assertion that enforces it, or `—` if none exists yet.

**Status.** <status> · **Source.** <who, when>
```

**Claim and Mechanism are separated deliberately.** A claim states what is true of the display;
a mechanism states why it might be. A wrong **Mechanism** leaves the entry intact — a wrong
**Claim** or **Observable** breaks it. Braiding them into one sentence hides that difference and
invites a generator author to read the mechanism as a specification. Several mechanisms can
produce the same observable, and the display often cannot tell them apart: a bipolar derivation
measures a *difference*, so it can never establish the absolute potential at either electrode.

**IDs** are `IK-001`, `IK-002`, … assigned in creation order, independent of section. Cite them
from code comments (`// IK-001`) and from validator labels so a failing check names the fact it
broke.

**Status vocabulary:**

| Status | Meaning |
|---|---|
| `proposed` | Stated, not yet agreed. |
| `unverified in code` | Agreed, but nobody has checked whether the simulator obeys it. |
| `verified (manual)` | Someone looked at the display and confirmed it. |
| `enforced (automated)` | A check asserts it; a regression fails the build. |
| `violated` | The simulator is known to contradict it. Open defect. |
| `retired` | Superseded — points to the entry that replaced it. |

For a filled-in example, see `IK-001` below.

---

## Enforcement

Entries whose **Check** field names an assertion are meant to be machine-verified alongside the
existing engine battery in `scripts/src/validateEngine.ts` (reuse its
`check(label, actual, lo, hi, unit)` helper and the DSP primitives in `scripts/src/dsp.ts`).

There is no separate `validate:knowledge` script. The entries that carry a **Check** name
assertions that already live inside the engine battery, so
`pnpm --filter @workspace/scripts run validate` is what enforces them; a regression fails there.
**Checks are cited by their `check(...)` label, not by line number** — labels survive edits to
the file, line numbers do not.

Entries whose **Check** is `—` are verified manually, via `/ik --verify IK-NNN`.

---

# Knowledge base

*Italic notes describe what belongs in each section. Sections without entries are still empty.*

## 1. Background rhythms by vigilance state

Which rhythm dominates in each state, its frequency range, amplitude, topography, and reactivity
(eye opening, attention). Covers awake, drowsy, N1, N2, N3.

### IK-006 — The awake posterior dominant rhythm is posterior, and central alpha-band activity is mu

**Claim.** With the eyes closed, the awake alpha-band background is maximal over the posterior
head: occipital greatest, with parietal and posterior-temporal both carrying it substantially.
Parietal is not a trough between them. Frontal alpha-band activity of comparable magnitude is
not a normal awake finding. (A minority of normal adults — up to ~5% — have no discernible PDR
at all; its absence is therefore not by itself abnormal.) Alpha-band activity that is maximal
*centrally* is a separate rhythm, mu, which belongs at C3/C4 and is distinguished from the
posterior rhythm by its reactivity — see [[IK-007]] and [[IK-033]].

This entry claims a **referential topography**, deliberately not a set of bipolar rows. Which
links of an antero-posterior chain show the rhythm most strongly follows from that topography by
subtraction — a bipolar link measures the field's *gradient*, not its height — and is therefore
not independently asserted here. An earlier version of this entry did assert it ("is read off the
posterior links of an antero-posterior chain — P3-O1 / P4-O2 and T5-O1 / T6-O2"); that clause was
not supported by the cited source, was arithmetically self-defeating, and drove a real defect. It
is **retracted** — see the §11 note dated 2026-08-28.

**Observable.** State `awake`, no toggles, 30 mm/s, 7 µV/mm. Referentially: mean 8–12 Hz power
across O1, O2, P3, P4 exceeds mean 8–12 Hz power across Fp1, Fp2, F7, F8 by a factor of at least
2 (currently 8.08). Only that floor is asserted. The check also carries a ceiling, which is a
regression guard and **not** a clinical bound: the model is known to make frontal alpha far too
small, and the ceiling is currently set above the wrong value it produces rather than at the
right one — see the §11 note dated 2026-08-28.

Parietal must not be starved relative to posterior temporal: P3/T5 and P4/T6 8–12 Hz power each
sit between 0.5 and 3 (currently 0.77 and 0.76). This is the clause that fails if the posterior
field is shaped so that the parasagittal chain carries no rhythm until its last link.

Independently, C3's 8–12 Hz power exceeds F3's by at least 3× (currently 3.55), measured on a
subject who **has** background mu — [[IK-033]] makes mu a per-subject trait, so the check pins it
present. Where mu is present it must peak at its own central anchor and must not deposit its
maximum in the frontal electrodes. Absolute amplitude in µV is not asserted by this entry; only
the ratios are.

**Mechanism.** *(non-binding)* The posterior rhythm is conventionally attributed to a
thalamo-occipital generator and mu to a sensorimotor one, which is why they coexist at
overlapping frequencies with different topographies. Not asserted. A power ratio is sign-blind
and says nothing about the orientation or depth of either generator.

**Check.** `validateEngine.ts` — `check('posterior / anterior alpha power', …)`,
`check('P3 / T5 alpha power (parietal is not starved vs posterior temporal)', …)` and its
`P4 / T6` counterpart, and `check('C3 / F3 alpha-band power (background mu is central, not
frontal)', …)`. The retracted clause's check, `check('P4-O2 / C4-P4 alpha power (PDR on the
posterior link, not central-parietal)', …)`, has been **retired**; the assertion that replaced it,
`check('C4-P4 and P4-O2 BOTH carry the PDR (neither link starved; ratio near 1)', …)`, states only
that neither posterior link is starved and does not rank them.

**Status.** enforced (automated) · **Source.** user, 2026-08-14 — the bipolar-derivation clause
retracted 2026-08-28 after re-reading the cited source; referential topography clauses added the
same day.

### IK-007 — Eye opening attenuates posterior alpha; mu does not react to it

**Claim.** Opening the eyes attenuates the posterior dominant rhythm markedly and frequently
abolishes it outright; closing them restores it — and restores it **prominently**. For a second or
two after closure the PDR overshoots its settled amplitude before easing back, and it may briefly
run faster ("alpha squeak", which learningeeg warns makes a PDR read faster than it is). The mu
rhythm does **not** react to eye
opening — it persists with the eyes open, and blocks instead with movement of the contralateral
limb, the intention to move, or tactile stimulation. Reactivity to eye opening is therefore one
of the features that separates the two rhythms of [[IK-006]], and a model that attenuates mu on
eye opening removes that discriminator.

**Observable.** Montage `bipolar-ap`, state `awake`, toggle `eyes-open`, 30 mm/s, 7 µV/mm.
Turning the toggle on, 8–12 Hz power on the posterior links P3-O1, P4-O2, T5-O1, T6-O2 falls to
a small fraction of its eyes-closed value. Across the same transition, mu-band power at C3 and
C4 is **unchanged**. Turning on `blink` implies eyes open and produces the same posterior
attenuation. The size of the posterior attenuation is not asserted — only that it is large and
that the central change is nil.

The same holds for the **eye-opening maneuver** (toggle `eye-opening`, [[IK-011]]): between the
upward opening sweep and the downward closing sweep the eyes are open, and the PDR on P4-O2 falls to
**under half** its eyes-closed amplitude. After closure it **rebounds**: 0.75–2.0 s after closing it
is at least 1.2× the same subject at the same moments without the maneuver, and 4–5 s after it
is back within 0.8–1.3× of that. (Both real records are still raised at 2.5–3.5 s.) Only "attenuated while open, rebounding above resting after
closure, then settling" is asserted, not the exact latencies. The squeak is modelled but **not
asserted**. It is below cycle-counting resolution in 0.5 s windows, on the real record and the
engine alike.

Mu is a per-subject trait ([[IK-033]]) that most simulated subjects do not have, so the mu clause
is asserted **for a subject exhibiting mu**; the check pins `muFraction: 0.45, muLaterality: 0.5`.
The posterior-attenuation clause holds for every subject.

**Mechanism.** *(non-binding)* Conventionally the Berger effect: visual afferent input
desynchronises the occipital generator, while mu — driven by the sensorimotor system — is
indifferent to visual input and gated by somatosensory and motor activity instead. Not asserted.
The observable would follow equally from any account in which the two rhythms have separate
inputs.

**Check.** `validateEngine.ts` — `check('C3+C4 isolated mu power, eyes-open / eyes-closed (mu does
not block; IK-007)', …)` for the mu clause, and `check('P4-O2 alpha, eyes-open / eyes-closed (Berger
effect attenuation)', …)` for the posterior attenuation. For the maneuver:
`check('PDR amplitude while eyes held open / eyes closed, P4-O2 (IK-007: attenuates by at least half)', …)`,
`check('PDR amplitude 0.75-2.0 s after eye closure / same moments without the maneuver (IK-007: rebounds above resting)', …)`,
`check('PDR amplitude 4-5 s after eye closure / same moments without the maneuver (IK-007: settles back)', …)`,
`check('eye-opening maneuvers in the window (enough to measure)', …)` and `check('eye closures followed
by >= 5 s of closed eyes (enough to measure the rebound)', …)`, all on the PDR's own contribution
(same seed, `alphaRms` 12 minus 0).

**Status.** enforced (automated) · **Source.** user, 2026-08-14 — briefly `violated` on
2026-09-01, resolved the same day, and the reason is worth keeping. The check measured *total*
8–13 Hz power at C3/C4, which cannot separate "mu blocked" from "posterior alpha that reaches
C3/C4 collapsed". Once the forward model gained a realistic algebraic tail the posterior rhythm
genuinely does reach the central electrodes, so the composite ratio fell to 0.764 and reported a
violation of something this entry never claimed. Isolating mu's own contribution — same seed,
`muFraction` 0.45 minus 0, which leaves every other source bit-identical — gives **1.000**: mu is
exactly non-reactive, which is what the claim says. The old check was measuring the confound its
own comment had already identified. The mu/eyes-open contradiction
was resolved 2026-08-19 by removing the `mu` term from the `eyes-open` `bandGate` (see §11), so
the entry has moved off `proposed`.

**Violated by the maneuver until 2026-09-11, unnoticed.** The `eye-opening` maneuver drew its
opening and closing sweeps with the posterior alpha running straight through the 2.5–4.5 s the eyes
were held open. That is the one picture reactivity says cannot happen: learningeeg has the PDR
emerge "right after the patient closes their eyes". No check exercised the maneuver, so the entry
read `enforced` throughout. Fixed by driving one alpha-blocking state in `engine.ts` from both the
`eyes-open` toggle and the maneuver's open interval (`EYES_OPEN_ALPHA_GAIN` 0.35, blocking and
return time constants 0.15 s and 0.4 s). That also removed the toggle's one-sample step. Measured
over 4 seeds and 55 maneuvers: open/closed PDR power 0.17–0.28, and 0.64–0.74 of closed power
0.5–1.0 s after closure.

**Post-closure rebound added 2026-09-11, from a real record.** learningeeg's
`pdr-emerges-eye-closure` figure (Normal Awake chapter), traced by `scripts/read-lab/py/closure.py`
at 91 px/s (ECG 71 bpm, PDR 10.8 Hz by counting), shows the posterior 8–13 Hz envelope, relative to
the settled PDR at +3–5.5 s: 1.21 / 1.43 / **2.19** / 1.58 / 1.27 over +0–0.5 / 0.5–1 / 1–1.5 /
1.5–2.5 / 2.5–3.5 s after closure. The engine had none of this. It restored the PDR to wherever its
own envelope happened to be (0.90 / 0.98 / 1.00 of a no-maneuver control). Modelled in `engine.ts`
(`ALPHA_REBOUND_GAIN` 0.8). The squeak (`ALPHA_SQUEAK_HZ` +1.0 Hz decaying over 0.4 s) is bounded by
the same record, which shows no quickening of ≥1 Hz averaged over the first second.

**A second real record changed the shape.** learningeeg's `normal-alpha-eye-closure` (same chapter;
closure at its sharp frontal positive sweep, PDR 10.1 Hz by counting against the caption's "10")
reads 1.54 / 1.18 / 2.44 / 1.71 / 1.34. Two changes came from reading it. First, a better reader:
the eye closure is now the frontal downswing *after which the PDR emerges*, refined on the
unfiltered trace. The naive pick landed on an event with 2.2× more alpha before it than after.
Second, a better engine: the refined first record reads 0.99 / 1.41 / 1.77 / 1.94 / 1.62, and the
pair's mean, **1.27 / 1.30 / 2.10 / 1.83 / 1.48**, peaks 1–2 s after closure and is still raised at
3 s. The first engine shape (peak 1.25 s) rose too early and settled too soon. Now a cubic rise
peaking at 1.7 s, measured over 7 engine closures: **1.17 / 1.75 / 1.99 / 1.53 / 1.39**. It is
still a little early at 0.5–1 s. That is noted, not fitted.

### IK-013 — The posterior dominant rhythm is near-symmetric between the hemispheres

**Claim.** In a normal awake record the posterior dominant rhythm is closely symmetric
side-to-side: the peak alpha frequency differs between hemispheres by less than 1 Hz, and the
alpha amplitude differs by less than 50% of the larger side. A modestly higher amplitude over the
right (non-dominant) hemisphere is normal; a sustained frequency or amplitude asymmetry beyond
these limits is not. Scope: normal awake, eyes-closed background — not asserted during
drowsiness, under eye opening ([[IK-007]]), or with a lateralising pattern active.

**Observable.** Referential occipital electrodes O1 and O2 (montage `reference-car`), state
`awake`, no lateralising toggle. The alpha spectral-peak frequencies at O1 and O2 lie within 1 Hz
of one another, and the alpha amplitudes (√ 8–12 Hz band power) at O1 and O2 are within 50% of
the larger. Either bound exceeded marks a lateralised abnormality rather than normal variation.

**Mechanism.** *(non-binding)* Homologous occipital generators entrained by a shared
thalamocortical alpha network; a gross, sustained asymmetry implies a structural or functional
disturbance on the lower-amplitude or slower side. Not asserted — the observable bounds the
asymmetry without attributing a cause.

**Check.** `validateEngine.ts` — `check('O1 / O2 alpha peak frequency asymmetry (<1 Hz)', …)` and
`check('O1 / O2 alpha amplitude asymmetry (<50%)', …)`.

**Status.** enforced (automated) · **Source.** user, 2026-08-19

### IK-034 — The descent into sleep attenuates before it builds

**Claim.** Going from wakefulness into sleep does **not** make the record steadily bigger. As the
posterior dominant rhythm drops out, the tracing *attenuates*: drowsiness and N1 are low-amplitude
states, and N1 is the quietest of them. Amplitude only rises again in N2, and it is N3 — slow-wave
sleep — that is the genuinely high-amplitude stage, on the strength of its delta. Scope: the
**background**, not the discrete graphoelements that ride on it; POSTS, vertex waves and
K-complexes are high-amplitude events that legitimately appear in exactly the stages whose
background is quiet, and they are not counted against this claim.

A second clause, about *which band* carries each stage: drowsiness and N1 slow into **theta**, not
delta. Delta at any appreciable amplitude belongs to N3 (the >75 µV picture its own checks guard), and a model
that puts substantial delta into drowsiness or N1 has mislabelled the stage.

**Observable.** Montage `bipolar-ap`, no toggles, 30 mm/s, 7 µV/mm, measured on the
centro-posterior rows C3-P3, P3-O1, C4-P4, P4-O2 with a transient-robust statistic
(inter-quartile range). Relative to `awake`: `drowsy` sits at 0.6–1.0 (currently 0.807), `n1` at
0.5–1.0 (currently 0.755), and `n1` is no louder than `drowsy` (currently 0.935). Going the other
way, `n3` is 2–8× `n2` (currently 3.50). The N3/N1 contrast is asserted where AASM scores slow
waves — frontal, ear-referenced (mean IQR of F3-A1 and F4-A2, montage `reference-ipsi`): `n3` is
3–12× `n1` (currently 7.85). On the centro-posterior bipolar rows synchronized delta largely
cancels, so the ratio there (2.35 on the same record) is not a measure of N3's amplitude.

The frontopolar rows are deliberately excluded from the measurement: drowsiness and N1 bring slow
roving eye movements with them ([[IK-036]]), which are an ocular phenomenon riding on the
background rather than the background itself — including those rows measured drowsiness at 1.20×
awake when its cerebral background had in fact fallen to 0.86×.

**Mechanism.** *(non-binding)* Conventionally, the waking record's amplitude is dominated by the
PDR, so losing it lowers the trace before the synchronised thalamocortical delta of slow-wave
sleep raises it again. Not asserted — the observable fixes only the ordering.

**Check.** `validateEngine.ts` — `check('drowsy background / awake (drowsiness attenuates, not
amplifies)', …)`, `check('N1 background / awake (diffuse attenuation of the tracing)', …)`,
`check('N1 background / drowsy (N1 is the quietest state, not louder)', …)`, `check('N3 background
/ N2 (N3 clearly exceeds N2)', …)` and `check('N3 background / N1, frontal ear-referenced (AASM
derivation)', …)`.

**Status.** enforced (automated) · **Source.** Claude, 2026-08-28 — drafted by the assistant from
learningeeg.com's *Normal Asleep* chapter ("gradual loss of the PDR with coinciding diffuse
attenuation of the tracing") and approved by the user. Written because `STATE_GAINS` ran the
opposite way: background 1.00 → 1.10 → 1.20 → 1.35 → 1.60 with delta climbing alongside, which took
display-space row RMS from 8.3 µV awake to 15.7 in N1 — the tracing nearly doubling across the one
transition the course calls an attenuation. Clinical wording not independently confirmed.
**Revised** 2026-09-14 (approved by the user): the N3/N1 clause moved from the centro-posterior
bipolar rows to the frontal ear-referenced derivation AASM scores slow waves on (AASM Manual v2.0).
Its old bound, 3–12× on the bipolar rows (then 3.46), had no cited source and was met only by a
vertex-focal N3 delta that the sleep rebuild removed; with diffuse, synchronized slow waves the
bipolar ratio read 2.35. See SLEEP-ARCHITECTURE-AUDIT.md.

## 2. Sleep architecture and graphoelements

Defining features of each sleep stage and the graphoelements that mark them — vertex waves,
K-complexes, spindles, POSTS, sawtooth waves — including rate, duration, and where they are
maximal.

### IK-035 — REM is identified by its eye movements and atonia, not by its background

**Claim.** The REM background does not identify the stage. It is diffusely attenuated,
low-voltage and mixed-frequency — close enough to N1 that reading the background alone cannot
separate them, and that is a property of REM rather than a modelling shortcut. Two features do
identify it, and both are non-cerebral:

*(a) Rapid eye movements.* Sharply contoured deflections at the lateral frontal electrodes,
**opposing** across the midline, with a **faster upslope than downslope** — the temporal asymmetry
is part of the claim, and is what separates a REM from the slow, smooth roving movement of
drowsiness ([[IK-036]]) and from a saccade.

*(b) Muscle atonia.* Muscle activity is near-absent throughout the stage. This is the one state
where an arousal-like background and near-total loss of muscle tone coexist, so muscle tone here
cannot be inferred from how alert the background looks.

**Observable.** Montage `bipolar-ap`, state `rem`, 30 mm/s, 7 µV/mm. The background, measured as
in [[IK-034]] on the centro-posterior rows, sits at 0.4–1.0 of awake (currently 0.686). Isolating
the `rem-eyes` contribution by same-seed differencing: Fp1-F7 and Fp2-F8 are anti-correlated
(≤ −0.5; currently −1.000), and on the largest excursion the fall from peak back to 10% takes
1.5–8× as long as the rise from 10% to peak (currently 2.71). Muscle-attributable 20–70 Hz power at
T3 — the same-seed difference between muscle gated on and off — is under 25% of the same quantity
in `n2` (currently 0.006). Absolute amplitudes and the rate of the movements are not asserted.

Measuring the muscle term by differencing is part of the observable, not a convenience: total
20–70 Hz power at T3 reads 0.81 of N2 in REM because the aperiodic background occupies that band
too and swamps the effect.

**Mechanism.** *(non-binding)* Conventionally, REM combines cortical activation with brainstem-
mediated inhibition of spinal motor neurons, which is why the EEG looks awake while the muscles are
silent; the eye movements escape that inhibition. Not asserted — the observable fixes the
background level, the movement morphology and the muscle level, not their causes.

**Check.** `validateEngine.ts` — `check('REM background / awake (diffuse attenuation)', …)`,
`check('rem-eyes: Fp1-F7 vs Fp2-F8 correlation (opposing across the midline)', …)`,
`check('rem-eyes fall / rise duration (faster upslope than downslope)', …)`, and
`check('REM muscle / N2 muscle at T3 (REM atonia: near-absent muscle)', …)`.

**Status.** enforced (automated) · **Source.** Claude, 2026-08-28 — drafted by the assistant from
learningeeg.com's *Normal Asleep* chapter and approved by the user. Written when the audit found
the simulator had no REM state at all: `PatientState` ran `awake | drowsy | n1 | n2 | n3`. Atonia
required a state-specific term (`STATE_EMG_SCALE`) because muscle had been derived from vigilance,
which structurally cannot express this stage — raising vigilance to produce the wake-like
background would have raised the muscle with it. Clinical wording not independently confirmed.

### IK-037 — The vertex wave runs down both parasagittal chains, and only a little down the temporal ones

**Claim.** A vertex wave is surface-negative and maximal at the vertex, and its field covers the
central and parasagittal regions. On an antero-posterior bipolar montage it reverses at Cz on the
midline and at C3/C4 on the parasagittal chains; the outer links of those chains (Fp-F, P-O)
deflect the same way as their neighbours, smaller; the temporal chains carry a small deflection,
clearly below the parasagittal chains.

**Observable.** Montage `bipolar-ap`, toggle `v-waves`, read on the toggle's isolated contribution
at the instant of the largest Cz-Pz swing. F3-C3 and C3-P3 deflect opposite ways, and so do F4-C4
and C4-P4 (currently opposite on both sides). Each Fp-F link carries 0.3–0.95 of the F-C link
behind it, and each P-O link 0.3–0.95 of the C-P link before it, the same way (currently Fp1-F3
0.77, Fp2-F4 0.78, P3-O1 0.68, P4-O2 0.61). The largest temporal row is 0.1–0.6 of the largest
parasagittal row (currently 0.28). Amplitude is not asserted here.

**Mechanism.** *(non-binding)* A radial generator under the vertex with a broad cortical field.
Not asserted.

**Check.** `validateEngine.ts` — `check('v-waves Fp2-F4 / F4-C4 at the wave's peak …', …)` and its
three companions for P4-O2, Fp1-F3 and P3-O1, `check('v-waves F4-C4 and C4-P4 deflect opposite ways
(reversal at C4)', …)`, `check('v-waves F3-C3 and C3-P3 deflect opposite ways (reversal at C3)', …)`
and `check('v-waves largest temporal row / largest parasagittal row …', …)`.

**Status.** enforced (automated) · **Source.** Claude, 2026-10-22 — drafted from the IFCN glossary
(Kane et al. 2017): "maximal at the vertex, negative relative to other areas"; learningeeg *Normal
Asleep*, vertex-wave figure caption: "symmetric discharge maximal over the parasagittal and central
chains"; and the owner's description of 2026-10-22. Approved by the user 2026-10-27. The bounds are
orderings, not figures: learningeeg's figure could not be read row by row reliably.

### IK-061 — Vertex waves may be asymmetric; the central field, not symmetry, identifies them

**Claim.** A vertex wave need not be symmetric: the parasagittal chain on one side may be larger
than the other, and which side is larger can change from one vertex wave to the next. What
identifies it is the field of IK-037 — maximal at the vertex, reversing at C3 and C4 on the
parasagittal chains, little on the temporal chains — and that field holds on the smaller side too.
Scope: asymmetry that shifts from wave to wave in a normal record. An asymmetry that stays on the
same side across most vertex waves of a record is not covered as normal; it is a finding to report.

**Observable.** Montage `bipolar-ap`, toggle `v-waves`, state `n1`/`n2`, at least 20 vertex waves
across several seeds. Per wave, compare the larger of F3-C3/C3-P3 with the larger of F4-C4/C4-P4
at the wave's peak. The smaller side is at least 0.5 of the larger in every wave; the left side is
the larger in 20–80% of waves; F3-C3/C3-P3 and F4-C4/C4-P4 deflect opposite ways in every wave,
including on the smaller side.

**Mechanism.** *(non-binding)* Small differences in skull thickness, electrode position or
generator balance between the sides. A persistent one-sided reduction is conventionally attributed
to dysfunction on the lower side, or a skull breach on the higher side. Not asserted.

**Check.** —

**Status.** unverified in code · **Source.** user (SKS), 2026-12-11, from a real recording (slide 1
of the owner's EEG deck: a vertex wave slightly larger on the left, recognised by its central
field). Approved by the user 2026-12-11. The bounds 0.5 and 20–80% were proposed by Claude and
confirmed by the owner 2026-12-11. It refines how IK-037's source wording ("symmetric
discharge") is read; IK-037's Claim does not assert symmetry, so the two do not conflict.

### IK-066 — A vertex wave is recognised by converging context, not by a threshold

**Claim.** Recognising a vertex wave is a clinical judgement in which several features
converge: the patient is drowsy or asleep; the transient is centrally localised, at the
vertex and both central regions (IK-037); and it is expressed on both sides, not
necessarily symmetrically (IK-061). The reader's prior knowledge of vertex waves completes
the judgement. Scalp EEG suggests rather than confirms, and no numeric threshold of field,
ratio or rate decides it. A sharp transient that shows this combination in sleep is read as
a vertex wave, not as an interictal epileptiform discharge. In the owner's judgement, an
IED would not present this way. Scope: transients that break the combination (awake,
off-centre, or consistently one-sided, IK-061) are outside this entry and need their own
assessment.

**Observable.** Not a waveform threshold. The simulator presents vertex waves only in
sleep: the `v-waves` toggle is limited to states `n1`, `n2` and `n3`, and selecting it
switches the background to N1. Its description names the features a reader uses: surface
negative, maximal at the vertex and both central regions, alone or in short runs. Falsified
by vertex waves appearing in the awake state, or by lesson text that defines a vertex wave
by a numeric cut-off rather than by its context and field. Not checked by running it.
IK-037's bounds govern how the simulator draws a vertex wave, not how a reader decides.

**Mechanism.** *(non-binding)* A sleep-related central generator with a broad field;
interictal discharges usually have a focal or lateralised field and are not tied to sleep
onset in the same way. Not asserted.

**Check.** —

**Status.** unverified in code · **Source.** user (SKS), 2026-12-16, from a photo of a real
recording: a sleeping patient with repetitive sharp transients, read by the owner as vertex
waves for their central localisation and bilateral expression. The owner's points: scalp
EEG suggests, it does not confirm; the call is clinical, supported by prior knowledge; it
cannot be given an objective number. Approved by the user 2026-12-16.

### IK-067 — Vertex waves come singly, in irregular series, or at random, with no relation between successive waves

**Claim.** In drowsiness and light sleep, vertex waves occur singly, in series at irregular
intervals, or scattered at random. Successive waves bear no relation to each other: a series
does not build up or wane, the last wave is not necessarily the largest, and the spacing has
no regular rhythm. When vertex waves come in trains, the trains run at roughly 1–3 Hz,
especially in children; within that range the spacing is still irregular.

**Observable.** `bipolar-ap`, state `n1` or `n2`, toggle `v-waves`, over several minutes and
seeds: some waves isolated, some in series; irregular spacing within a series; no systematic
rise or fall in amplitude across a series. Falsified by strictly periodic spacing, series that
always have the same length, or a build-up or wane across a series. The generator currently
schedules an event about every 8 s (±40%), a quarter of them runs of 2–3 waves 0.6–1.1 s apart
(`sleep.ts`); whether that reads as random has not been checked.

**Check.** —

**Status.** unverified in code · **Source.** user (SKS), 2026-12-16, correcting Claude's
reading of a real recording (Claude had read a build-up across a series; the owner: there is
none, and no relationship between waves in a series). Approved by the user 2026-12-16.
The 1–3 Hz train rate was added 2026-12-21 from the 2025 ILAE seminar (Alcala-Zermeno et al.,
Epileptic Disord 2025;27:803–866, §2.2.2), approved by the user.

### IK-068 — Each vertex wave has its own shape, and the rows do not carry copies of one waveform

**Claim.** A vertex wave has a steep, sharp main component followed by a slower return or
opposite wave, and its sharp part is brief compared with the gaps between waves. Beyond that,
no two are alike: single-peaked, notched or doubled, sometimes with a small deflection before
the main one, often with fast activity riding on the contour. Within one wave the frontal,
central and parietal rows differ in shape, not only in size. From wave to wave the field
shifts: sometimes the frontal midline link carries more, sometimes the parietal; sometimes the
left chain, sometimes the right (side-to-side shifts are IK-061).

**Observable.** `bipolar-ap`, state `n1`/`n2`, toggle `v-waves`, 20 waves or more across
seeds. Waves differ in shape beyond stretching and scaling; within a wave the rows are not
scaled copies of one time course (Fz-Cz and Cz-Pz are not exact mirror images); the balance
between Fz-Cz and Cz-Pz varies between waves. Falsified by every wave being one template
stretched and scaled, or every row a scaled copy. By inspection of the generator, the current
design cannot meet this: one formula with ±30% amplitude and ±20% width, projected as one
shared time course through one fixed field (`sleep.ts`, `synchronousPatches` in `forward.ts`).
On 2026-12-16, Fz-Cz and Cz-Pz measured +39.5 and −40.4 µV at the same instant, near-exact
mirrors. This is a finding, not yet checked by the gate.

**Check.** —

**Status.** unverified in code · **Source.** user (SKS), 2026-12-16, confirming Claude's
reading of a real recording (owner agreed with the features on shape, rows and shifting
field). Approved by the user 2026-12-16.

### IK-069 — A vertex wave's field grows with its amplitude

**Claim.** Small vertex waves stay central, at the vertex and the C3/C4 region. Larger ones
spread further and reach the frontopolar and occipital electrodes, so on a longitudinal
bipolar montage they also show on the Fp-F and P-O links.

**Observable.** `reference-ipsi`, state `n1`/`n2`, toggle `v-waves`, 20 waves or more across
seeds: the involvement of Fp1/Fp2 and O1/O2 relative to Cz is greater for large waves than for
small ones. Falsified by a fixed spatial pattern whatever the wave's size, which is the current
design (one fixed field, scaled). Not checked by running it. IK-037's bounds (each outer link
0.3–0.95 of the inner link) were measured on that fixed field and may need revisiting for
large waves once the model changes; not asserted here.

**Mechanism.** *(non-binding)* A larger wave reflects a larger area of cortex firing together,
so its field reaches further. Not asserted.

**Check.** —

**Status.** unverified in code · **Source.** user (SKS), 2026-12-16: "If small amplitude, it
spreads smaller; if larger voltage, spreads to Fp and O channels." Approved by the user
2026-12-16.

### IK-070 — Vertex waves change with age, as a tendency rather than a caricature

**Claim.** Vertex waves appear from about 4–6 months of age. They become spiky in infancy,
stay spiky through childhood, and grow blunter and lower in amplitude in adolescence and
adulthood. This is a tendency, not two templates: a child's vertex waves are not uniformly
needle-like and an adult's are not uniformly rounded. At every age waves vary from one to the
next (IK-068), and a drawing must look like a real record, not an exaggeration of either end.

**Observable.** The simulator has no patient-age setting, so the age effect cannot be shown or
checked. Any future age setting must keep IK-068's wave-to-wave variation at every age, and
must not render children's vertex waves as uniform spikes or adults' as uniform smooth humps.
Not checked by running it.

**Check.** —

**Status.** unverified in code · **Source.** 2025 ILAE seminar (Alcala-Zermeno et al.,
Epileptic Disord 2025;27:803–866, §2.2.2, citing Hughes 1998); owner 2026-12-21 added the
realism constraint ("not too pointy in children or too blunt in adults; as real as
possible"). Approved by the user 2026-12-21.

### IK-038 — A K-complex is a negative sharp wave then a slower positive one, often with a smaller positive before

**Claim.** A K-complex is a well-delineated negative sharp wave followed by a slower positive
component, frontally maximal, often but not always followed by a sleep spindle. Some K-complexes
also have a smaller positive wave before the negative one, which may not be visible.

**Observable.** Toggle `k-complex`, read at Fz on the isolated contribution, event by event over
four minutes. The negative sharp component renders up and the after-going positive wave down,
smaller. In 40–95% of events a positive phase 0.15–0.45 s before the negative peak exceeds 5% of
it (currently 75%), and it never exceeds 0.4 of it (largest currently 0.30). With the Spindle
after option on Sometimes (the default) 30–90% of events are followed by a spindle (currently
50%); on None, none; on Always, all.

**Mechanism.** *(non-binding)* The negative and positive waves are the cortical down- and up-state
of a slow oscillation; the early positive wave (the P200) an earlier sensory or arousal response.
Not asserted.

**Check.** `validateEngine.ts` — `check('K-complex share with an early positive phase …', …)`,
`check('K-complex largest early positive phase / negative peak …', …)`, `check('K-complex share
followed by a spindle, option Sometimes …', …)`, `check('K-complex share followed by a spindle,
option None', …)`, `check('K-complex share followed by a spindle, option Always', …)`, with
`check('K-complex sharp component renders UP (surface-negative)', …)` and `check('K-complex
after-going wave renders DOWN, smaller than the sharp peak', …)`.

**Status.** enforced (automated) · **Source.** Claude, 2026-10-22 — drafted from the IFCN
glossary, the AASM wording and NVKNF: "a well delineated negative sharp wave followed by a positive
component"; learningeeg: "biphasic", "often but not always followed by a sleep spindle"; Laurino
et al. 2014 (P200, N550, P900); Frontiers in Neuroscience 2019 (13:814): "a smaller preceding
positivity that may not be visible by eye". Approved by the user 2026-10-27. The 40–95% and 0.4
bounds are this entry's reading of "may not always be present" and "smaller"; no source gives a
ratio.

### IK-046 — POSTS are bilateral but need not be symmetric

**Claim.** POSTS occur over both occiputs together, but their amplitude need not be equal on the
two sides; an amplitude asymmetry is a normal finding. In a given person it is consistent — the
same side smaller throughout the record — and was found in 38% of recordings with POSTS, unrelated
to other EEG abnormalities. Scope: amplitude between the sides. Strictly one-sided POSTS are not
covered by this entry and are not asserted to be normal.

**Observable.** Montage `reference-ipsi`, toggle `posts` (state `n1`/`n2`; the gate drives it from
`awake`, which the toggle rules move to N1). **The simulator departs from the Claim on purpose**
(owner, 2026-11-16, a teaching idealisation): the smaller side is drawn at random for EACH POSTS,
so both pictures appear on one page, and two sliders under the toggle set it — "Smaller side"
(default 40%) and "One side only" (default 5%). At the defaults, the smaller occiput of a bilateral
POSTS is 40% below the larger on the page (median 0.34–0.46, none under 0.25, currently 0.38),
either side at random (O1 the smaller in 20–80%, currently 0.56). With one side only at 50%, 30–70%
of POSTS are one-sided (currently 0.37), the absent occiput showing only volume-conducted spread
(median ≤ 0.25 of the present one, currently 0.20). Annotation, `bipolar-ap`: a one-sided POSTS
carries one mark and no arrows on the absent side; a bilateral one carries exactly one mark labelled
"POSTS (smaller)", on the side whose occipital link is lower.

*Size (owner, 2026-11-16).* POSTS are drawn 25% smaller than before and trains 10% smaller, by
owner decision: the page looked wrong beside vertex waves. On `bipolar-ap`, the median of each POSTS's
largest occipital row (P3-O1, T5-O1, P4-O2, T6-O2) is 0.5–0.72 of the median of each vertex wave's
largest parasagittal row (currently 0.60; 0.80 before the cut). This keeps POSTS inside NPK's
20–75 µV at the larger occiput, at its low end (singles currently 21.3 µV, trains 21.8 µV). The
trains were cut less because a 25% cut put them at 18.2 µV, under NPK's floor.

**Mechanism.** *(non-binding)* Not established. Candidates: asymmetric skull thickness or
electrode position over the two occiputs, or a genuine difference in the generators.

**Check.** `validateEngine.ts` — `check('POSTS sides: median page drop of the smaller side,
bilateral ones (owner 2026-11-16: 40%)', …)`, `check('POSTS sides: smallest page drop of a
bilateral one (a side labelled smaller looks it)', …)`, `check('POSTS sides: share with O1 the
smaller side (either side, at random)', …)`, `check('POSTS sides: share on one side only, slider
at 50%', …)`, `check('POSTS sides: absent occiput / present occiput, one-sided ones, median
(volume conduction only)', …)`, `check('POSTS sides: one-sided events with other than one mark',
…)`, `check('POSTS sides: one-sided marks with arrows on both sides', …)`, `check('POSTS sides:
bilateral events without exactly one "POSTS (smaller)" mark', …)`, `check('POSTS sides: "smaller"
label on the side whose occipital link is lower', …)`, and for the size `check('POSTS / vertex
wave, median of each event largest bipolar-ap row (owner 2026-11-16: POSTS cut 25%, from 0.80)',
…)` (2026-11-16).

**Status.** unverified in code · **Source.** learningeeg atlas ("bilateral, but not necessarily
symmetric"); Rey, Aybek, Maeder-Ingvar & Rossetti, Clin Neurophysiol 2009;120:472 ("a consistent
amplitude asymmetry" in 39 of 102 recordings with POSTS; "POSTS asymmetry ... should be considered
as normal"). The per-POSTS randomisation, the slider defaults and the one-sided option are the
owner's design for teaching (2026-11-16). An AI summary the owner consulted put strictly unilateral
POSTS under 0.5% of EEGs and linked them to lesions on that side; neither figure was found in a source.
The size cut is the owner's (2026-11-16); NPK's 20–75 µV bounds it. Approved by the user 2026-11-20.

## 3. Montage, polarity, and localization conventions

Display polarity convention, how bipolar subtraction behaves at a focus, how referential
montages behave, and what each montage can and cannot localize.

### IK-003 — Two bipolar localizing signatures: reversal under an electrode, cancellation between two

**Claim.** A focal source's field falls off with distance in every direction, so where its peak
sits relative to the electrodes decides which of two pictures a bipolar chain shows.

*(a) Peak under an electrode — phase reversal.* A source small enough that one electrode clearly
overlies its maximum makes the links immediately above and below that electrode carry the same
waveform inverted against each other. The reversal names the peak electrode.

*(b) Peak between two electrodes, or a broad field covering both — phase cancellation.* When two
adjacent electrodes sit on the field near-equally, the link spanning them is near-isoelectric
while the links flanking it deflect in opposite senses. Here the focus is localised to the
**flat** channel; there is no reversal to find.

In both cases the waveform continues down the chain past the focus with falling amplitude rather
than stopping at it.

**Observable.** Montage `bipolar-ap`, state `awake`, 30 mm/s, 7 µV/mm.

*Case (a)* — toggle `focal-temporal-ictal`, onset side left: over the sustained discharge, F7-T3
and T3-T5 are inverted against each other (correlation ≤ −0.4; currently −0.921). On the common
average (`reference-car`), F7 and T5 carry the *same* polarity as T3 (correlation ≥ +0.6; currently
0.965 and 0.863), at 5–90% of T3's 3.5–6 Hz power (currently 0.141 and 0.112) — the outward decay.
This clause was not met from 2026-09-22 to 2026-10-13; see *Resolved 2026-10-13* below. Switching the onset side to right reproduces every
one of these on Fp2-F8 / F8-T4 / T4-T6 / T6-O2; nothing about the geometry is left-specific.

*Case (b)* — since 2026-10-13 the focal-spike toggles produce this geometry on request. Their
**Focus** option moves the source midway between the focus electrode and its neighbour up the
chain (`focal-spikes-lt`: F7 and T3; `-rt`: F8 and T4; `-lf`: F3 and C3). The link spanning the
pair then reads under a quarter of its larger flank (currently 0.020, 0.090 and 0.038; what is left
is the amplifiers' gain mismatch, not field), the two flanking links deflect in opposite senses,
and the next link down continues in its neighbour's direction, smaller. This is the picture a
reader calls an isopotential: both ends of the flat link see the same voltage.
The focal seizures have the same option (`focal-temporal-ictal`: F7 and T3; `focal-frontal-ictal`:
F3 and C3, or their mirrors by hemisphere), and hold the flat link for the whole discharge. For the
temporal seizure that placement is the early picture of learningeeg's own left temporal seizure,
and its rows are held to the figure's, each within 0.3: in step with Fp1-F7, T3-T5 carries −0.92
of it, T5-O1 −0.69, F3-C3 −0.30, C3-P3 −0.23 and Fp1-F3 +0.18.

It is also still asserted with a synthetic source placed
midway between F8 and T4. This is driven as a genuine time series (`spikeSlowWave`) through the
real `computeChannelVoltage` on the actual bipolar-ap channels — a true display-space check, not a
bare leadfield-gain comparison. F8-T4 then measures under 10% of the larger flanking link
(currently 0.000 — it cancels essentially completely), Fp2-F8 and T4-T6 deflect in opposite senses, and T6-O2 continues in T4-T6's
direction at under 50% of its size, decaying with distance.

*Case (a), interictal spike morphology* — the same phase-reversal signature holds for the
**interictal focal-spike** toggles, not only the ictal source above. With `focal-spikes-lt`
(peaking at T3), F7-T3 and T3-T5 are inverted against each other (correlation ≤ −0.4) and their
peaks deflect in opposite senses; `focal-spikes-rt` (T4) reproduces it on F8-T4 / T4-T6 and
`focal-spikes-lf` (F3) on Fp1-F3 / F3-C3. The reversal names the peak electrode regardless of
whether the generator is a rhythmic seizure or a single interictal spike.

Not asserted: absolute amplitudes, and whether the outward decay is *visible* at a given
sensitivity — at low signal amplitude it is correspondingly harder to see, which is a property of
the display, not of the signal.

**Mechanism.** *(non-binding)* Conventionally volume conduction through a resistive head, with a
bipolar derivation subtracting the shared electrode from each of its two links, so a single
generator produces two opposed traces. Not asserted. Neither a reversal nor a flat link
establishes the absolute sign at any electrode — a bipolar derivation measures only a difference —
and case (b)'s flat channel is equally consistent with a broad field and with a source midway
between the pair.

**Check.** `validateEngine.ts` — case (a): `check('bipolar F7-T3 vs T3-T5 correlation (phase
reversal)', …)`, its `F8-T4 vs T4-T6` mirror, `check('referential corr T3-F7 (shared source, same
polarity)', …)`, `check('referential corr T3-T5 (shared source, same polarity)', …)`,
`check('F7 theta / T3 theta (ripples out, but attenuated)', …)` and `check('T5 theta / T3 theta
(ripples out, but attenuated)', …)`, with their F8/T4/T6 mirrors. Case (b): the four checks under
*Localisation: source BETWEEN two electrodes*. Additionally, the display-space audit (Step 21)
verifies both signatures on rendered channels: case (a) for the interictal spike toggles —
`check('focal-spikes-lt: F7-T3 vs T3-T5 correlation (phase reversal at T3)', …)` with its peak-
sign-product check and the `focal-spikes-rt`/`focal-spikes-lf` mirrors — and case (b) —
`check('F8-T4 (spans the midway source) is near-isoelectric vs its flanks', …)`, `check('Fp2-F8
and T4-T6 (the flanking links) deflect OPPOSITE ways', …)`, `check('T4-T6 and T6-O2 continue in
the SAME direction past the source', …)`, and `check('T6-O2 decays relative to T4-T6 (falloff with
distance)', …)`. For the toggles' own between-electrodes focus: `check('focal-spikes-lt, focus
between: F7-T3 is near-isoelectric against its flanks', …)` and `check('focal-spikes-lt, focus
between: Fp1-F7 and T3-T5 deflect OPPOSITE ways', …)`, with their `-rt` and `-lf` counterparts. For the
seizures: `check('focal-temporal-ictal, focus between: F7-T3 stays near-isoelectric against its
flanks …', …)` and `check('focal-temporal-ictal, focus between: Fp1-F7 vs T3-T5 correlation (the
flanks oppose)', …)`, with their `focal-frontal-ictal` counterparts. Against the figure:
`check('focal-temporal-ictal, focus between: T3-T5 in step with Fp1-F7 …', …)` with its `T5-O1`,
`F3-C3`, `C3-P3` and `Fp1-F3` companions, and `check('focal-temporal-ictal, focus under: F7-T3 in
step with T3-T5 …', …)`.

**Violated 2026-09-22 — the outward-decay clause of case (a).** The referential clause named no
montage, and its checks read the engine's raw potentials, i.e. against infinity. That view carried
a spurious same-sign far field: the forward model gave every source a positive field everywhere and
no return current, so a focal source lifted every distant electrode a little (forward.ts,
`surfaceMean`, which now removes it). On raw potentials F7 and T5 read 0.104 and 0.069 of T3's
power and passed. No montage ever showed that. Any referenced display cancels the offset, and on
`reference-car` the page carried F7 at ~0.04 and T5 at ~0.02 of T3 throughout, which is below this
entry's 5% floor. The same holds on the mirror side (F8 0.042, T6 0.016). T3-T5's same-polarity
correlation also reads 0.559 against 0.6 there. Widening the seizure source was tried and not taken:
at nearly double the extent (0.65) T5 reached only 4.8% on an ear reference, whose ipsilateral ear
picks up the seizure itself, and the T3 reversal began to flatten. The source stays as it is until
there is a sourced figure for how regional a temporal seizure's field should be. The reversal
clauses (case (a) bipolar, case (b), and the interictal spikes) are unaffected and pass.

**Resolved 2026-10-13.** That figure now exists. learningeeg's left temporal focal seizure
(*Seizures*, page 2 of its panorama) was traced row by row and read at the seizure's own frequency,
for amplitude and for the share in step with Fp1-F7 — signed, so that each chain's rows sum back
to potentials. Early in the seizure the maximum is a plateau across F7 and T3, with T5 at 0.42 and
Fp1 at 0.38 of it; the two chains give Fp1 the same value, which is the check that the reading
holds together. Later the maximum sits at T3, with F7 at 0.70 and T5 at 0.60. So the electrodes
beside the maximum carry 0.4–0.7 of its voltage — 16–49% of its power, inside this entry's 5–90% —
where the simulator's single patch gave them 0.24 and 0.17, or 6% and 3%. The seizure is now a
regional field fitted to that figure (`fields.ts`, `MID_TEMPORAL_REGIONAL` and
`ANTERIOR_TEMPORAL_REGIONAL`). Under T3, F7 and T5 carry 0.42 and 0.39 of T3's voltage: the low end
of the figure's range, kept there so that T3 stays the plain focus and the rows fall away from it
on both sides, as this entry requires. The between-two placement is the figure's early picture.
Two things the figure shows that one source cannot: the parasagittal rows lag the temporal ones,
and F7-T3 carries half of Fp1-F7's amplitude out of step with it. Read from one figure of one
seizure, with a tracer written for the purpose; its tolerance is not known.

**Status.** enforced (automated) · **Source.** user, 2026-08-14 — extended 2026-08-24 to cover the
interictal focal-spike toggles and a genuine display-space case-(b) check (assistant-drafted
extension, approved in the batch this session). Referential clause restated on `reference-car` and
the entry marked violated 2026-09-22, at the user's direction; resolved 2026-10-13 against a measured
figure.

### IK-004 — A localizing reversal holds at one electrode for the whole discharge

**Claim.** A phase reversal supports localisation only when it stays at the *same* electrode for
the duration of the epileptiform event. A reversal appearing in a single transient, or one that
migrates between electrodes over the course of a discharge, does not localise. [[IK-003]]
describes what a reversal looks like; this entry is about when to believe one.

**Observable.** Montage `bipolar-ap`, state `awake`, toggle `focal-temporal-ictal`, onset side
left. Taking consecutive 2 s windows across the sustained discharge: *every* window shows F7-T3
and T3-T5 inverted against each other (worst window ≤ −0.4; currently −0.809), and *no* window
shows a second reversal one link higher — Fp1-F7 and F7-T3 stay in phase throughout (worst
window ≥ +0.4; currently +0.982). After the event ends the relationship is no longer asserted.

**Mechanism.** *(non-binding)* Candidate: a single generator whose position does not move gives a
reversal at a fixed electrode, whereas chance cancellations and the sharp normal variants
(wicket, BETS, small sharp spikes) produce isolated reversals that do not repeat at the same
site. Not asserted — the observable shows only that the reversal is stable, not why.

**Check.** `validateEngine.ts` — `check('worst 2 s window, F7-T3 vs T3-T5 (reversal never
lapses)', …)` and `check('worst 2 s window, Fp1-F7 vs F7-T3 (reversal never migrates)', …)`.

**Status.** enforced (automated) · **Source.** user, 2026-08-14

### IK-008 — The display is negative-up

**Claim.** The display draws a channel **downward** when its input 1 is more positive than its
input 2, and **upward** when input 1 is more negative. This holds in every montage, at every
paper speed and sensitivity, and for neural signal and artifact alike.

Consequently a transient named for its surface polarity renders in the direction its name
implies. Surface-**negative** transients — the vertex wave, the sharp component of the
K-complex, focal spikes and sharp waves, generalised spike-wave and polyspike-wave, GPEDs, the
6 Hz phantom spike-wave, and BETS — point **up**. Surface-**positive** transients — POSTS,
lambda waves, and the dominant middle phase of a triphasic wave — point **down**, which is why
POSTS and lambda look like inverted checkmarks rather than ordinary sharp waves. That is their
direction where the electrode carrying them is input 1 (any referential montage: O1-AVG,
O1-A1). On the double banana O1/O2 are input 2 of P3-O1, T5-O1, P4-O2 and T6-O2, so the same
positive transient points **up** there; a polarity claim is stated with its montage.

**Observable.** Any montage, 30 mm/s, 7 µV/mm. The polarity legend in the Display panel reads
*up = negative (−) · down = positive (+)*. Isolating each pattern's own contribution — a
same-seed run with the toggle off, subtracted — the leading phase is negative-going on screen
for `v-waves` at Cz, `k-complex` at Cz, `focal-spikes-lt` at T3, `bets` at T3; the sharpest point
of the trace — the spike, or the pointed side of an arch — is negative-going for `3hz-gsw` at Fz,
`polyspike-wave` at Fz, `6hz-sw` at O1 and `wicket` at T3 (the last two in state `drowsy`); the
largest excursion is negative-going for `gpeds` at Cz; and the leading phase is positive-going on
screen for `posts` at O1, `lambda` at O1, and `triphasic` at Fz. `blink` on the row Fp1-F3 deflects
downward — see [[IK-001]]. Only direction is asserted; amplitudes and durations are not.

A spike-and-wave run is read by its sharpest point rather than its largest excursion because, as
recorded, it swings about the baseline: troughs below it, spikes and slow waves above
([[IK-012]]). Which of those is the largest says nothing about the spike.

**Mechanism.** *(non-binding)* This is a display convention rather than a physiological fact,
conventionally traced to pen deflection on analogue machines. Nothing physiological follows
from it, and nothing about the underlying signal changes if it is reversed — which is exactly
what makes it dangerous: every power, correlation and topography assertion in the validation
battery is invariant to a global sign flip, so an inverted display passes all of them. This
entry exists because the simulator did in fact render every trace inverted for a period while
the whole battery was green.

**Check.** `validateEngine.ts` §7c — the thirteen
`check('<pattern> renders UP/DOWN (±1)', …)` assertions built from the `POLARITIES` table, plus
`check('blink Fp1-F3 peak (IK-001: Fp1 positive)', …)` and
`check('blink Fp1-F3 renders DOWN (+1)', …)`.

**Status.** enforced (automated) · **Source.** Claude, 2026-08-17 — claim drafted by the
assistant at the user's request, recording a convention the code already enforces; wording not
yet independently confirmed by the user. Observable brought up to date 2026-10-13: it still named
`6hz-sw` at Cz (that pattern has been posterior and drowsy-only since 2026-10-12), counted eleven
checks where there were twelve, and read spike-wave runs by their largest excursion. `wicket` was
added on the IFCN glossary's "spike-like monophasic surface negative … waves".

### IK-062 — Onset in the occipital, parietal or posterior temporal region is called "posterior head region"

**Claim.** An ictal onset whose maximum lies among the occipital, parietal and posterior temporal
electrodes taken together (O1/O2, P3/P4/Pz, T5/T6, and the P-O, T-P and T-O links in a bipolar
montage) is reported as a posterior head region (PHR) onset with its side, for example "left PHR
onset", rather than as occipital, parietal or temporal alone. PHR is the whole region, not the
posterior temporal channels by themselves. Scope: a convention clinicians use in reporting, not a
rule. It does not assert that the generator lies in any one lobe.

**Observable.** A simulated PHR onset on `bipolar-ap` should show its largest, earliest rhythmic
change in the posterior rows of one side (P3-O1, T5-O1, T3-T5, or P4-O2, T6-O2, T4-T6), falling
off forward through the C-P and F-C links. The simulator has temporal and frontal focal-seizure
toggles but no posterior one, so it cannot yet show this (not checked by running it).

**Mechanism.** *(non-binding)* Scalp EEG localisation is an inverse problem: many source
arrangements give the same scalp field, so any localisation depends on assumptions and carries
bias, whereas the forward problem (sources to scalp field) is well defined. The neighbouring
posterior lobes also have overlapping fields and activity spreads quickly between them. Reporting
a PHR onset also keeps the reader looking at the whole region, including in correlation with
imaging, instead of fixing on parietal or occipital alone. Candidate reasons only; none is asserted.

**Check.** —

**Status.** unverified in code · **Source.** user (SKS), 2026-12-11; slide 1 of the owner's EEG deck
("left PHR onset"). Owner's clarifications 2026-12-11: PHR means the parietal, occipital and
posterior temporal region together, and it is a clinicians' convention, not a rule. Approved by
the user 2026-12-11.

### IK-065 — The scalp shows a regional, possibly delayed estimate of the ictal onset zone, not the epileptogenic zone

**Claim.** The onset localisation read from scalp EEG is the scalp ictal onset zone: a region
(e.g. "left PHR", IK-062, or "left occipital"), seen once the discharge projects to the scalp,
so it may lag and be wider than the true onset. It is distinct from the symptomatogenic zone
(cortex producing the symptoms, which may be reached only by spread), the irritative zone
(cortex producing interictal discharges, often larger than and sometimes contralateral to the
onset zone), the functional deficit zone, and the epileptogenic zone (cortex necessary and
sufficient for seizures, which no single test shows and which is inferred from concordant data
and confirmed only by surgical outcome). Scalp EEG alone names an onset region, never a seizure
focus in the surgical sense.

The timing of EEG and symptom onsets can run either way. A seizure starting over the convexity
in association cortex may show on the EEG before any symptom, until it spreads to
symptomatogenic cortex. A seizure starting in a small, deep or eloquent region may give an aura
before any scalp change, or none at all. So neither the EEG onset nor the symptom onset alone
fixes when or where the seizure began, and an evolving pattern is correlated with the patient's
report (IK-064).

**Observable.** Not a property of the waveform. It governs how the simulator names what it
shows: seizure toggles and lesson text name an onset region and side, and do not claim to show
the epileptogenic zone or the moment the seizure began. Falsified by labels or lesson text that
call a scalp onset "the focus" or "the epileptogenic zone", or that equate the EEG onset with
symptom onset. The control panel's "Focus" option (placement under or between electrodes) is
where the simulated source sits, which is literally true of a simulation; whether to rename it
is an open question, not asserted here.

**Mechanism.** *(non-binding)* An onset may not project to the scalp because it is too small,
too deep (mesial temporal, basal, insular) or wrongly oriented, and becomes visible only after
spreading to the convexity. Symptoms depend on which cortex is involved, not on whether the
scalp sees it: association cortex can be silent while its discharge is visible, and eloquent
cortex can produce symptoms while its discharge is not. Area figures from interictal spike
studies (about 6–10 cm²) are not carried over to seizures. Not asserted.

**Check.** —

**Status.** unverified in code · **Source.** user (SKS), 2026-12-14; discussion of slides 1–2
(slide 1: EEG onset about 40 s before the clinical event marker, in left posterior
association-area cortex; slide 2: right occipital rhythmic runs beside a left occipital onset).
Owner's points 2026-12-14: the interictal 6–10 cm² figure does not describe seizure onset; a
convexity onset in association cortex may precede symptoms on the EEG. Approved by the user
2026-12-14.

## 4. Artifacts

*Non-cerebral signals and their signatures: ocular (blink, lateral gaze), muscle, ECG, electrode
pop, sweat, movement, mains. Deflection direction, topography, frequency content, and which
montage best exposes each.*

### IK-036 — Slow roving eye movements mark drowsiness and N1

**Claim.** As a subject becomes drowsy the eyes begin to rove: very slow, smooth, side-to-side
movements that appear on the EEG as **opposing undulations of the lateral frontal regions** — when
one side deflects up the other deflects down. They are a marker of drowsiness and N1 and are absent
in relaxed wakefulness, so their appearance is one of the signs that a record has left the awake
state. Two things distinguish them from the other ocular events already recorded here: they are far
**slower** than a blink ([[IK-001]]) or a lateral saccade ([[IK-002]]), and they are **smooth**
rather than sharply contoured, which is what separates them from the rapid eye movements of REM
([[IK-035]]). Scope: the opposition across the midline, the slowness, and the state gating.
Amplitude and rate are not asserted.

**Observable.** Montage `bipolar-ap`, state `awake`, toggle `roving-eyes`, 30 mm/s, 7 µV/mm.
Isolating the source's contribution by same-seed differencing, Fp1-F7 and Fp2-F8 are anti-correlated
(≤ −0.5; currently −1.000), and the spectral peak of that contribution lies between 0.12 and 0.6 Hz
(currently 0.183). State gating is separately observable: switching to state `drowsy` with **no**
toggle set, the peak-to-peak on Fp1-F7 is 1.8–20× its awake value (currently 3.52), because the
movements belong to the state rather than to the toggle.

That last clause describes the engine's default mode, which the gate and the renderers run. In
the **app**, since 2026-10-12, the state does the same thing by another route: entering `drowsy`
or `n1` switches the `roving-eyes` toggle **on**, so that what is on the page is what the toggles
say, and switching it off removes the movements (`utils/toggleRules.ts`). The same holds for the
other features a stage brings — vertex waves, POSTS, K-complexes, spindles, rapid eye movements.

**Mechanism.** *(non-binding)* Conventionally the same horizontal corneo-retinal dipole that
produces lateral gaze artifact — the eye is an electrical dipole with the cornea positive, so
rotating it toward one lateral frontal electrode and away from the other drives the two in opposite
directions. Not asserted; a bipolar derivation shows only that the two sides oppose, not which
electrode carries which sign.

**Check.** `validateEngine.ts` — `check('roving-eyes: Fp1-F7 vs Fp2-F8 correlation (opposing across
the midline)', …)`, `check('roving-eyes peak frequency (very slow roving, not a saccade)', …)`, and
`check('roving-eyes appear in drowsy with no toggle (state-intrinsic), vs awake', …)`.

**Status.** enforced (automated) · **Source.** Claude, 2026-08-28 — drafted by the assistant from
learningeeg.com, which names them in both the *Normal Awake* chapter ("decreased eye blinks and
roving eye movements … very slow opposing undulations of the bilateral frontal regions") and the
*Normal Asleep* chapter ("slow roving eye movements"), and approved by the user. Written because
the simulator had no source for them at all. Clinical wording not independently confirmed.

### IK-001 — Eye-blink deflection polarity

**Claim.** A blink produces a downward deflection wherever Fp1/Fp2 is input 1 of a bipolar pair.
Scope: antero-posterior bipolar chains only. In a transverse montage the symmetric derivation
Fp1-Fp2 largely cancels the blink instead. Lateral eye movement presents differently — see
[[IK-002]]. The downward deflection is followed by a smaller opposite-going (upward) excursion
that returns the trace to baseline within about a second. This overshoot is produced by the
recording chain's low-frequency filter rather than by lid movement, so **its size is a property of
the LFF and not of the blink**. It grows monotonically with the LFF corner — measured on this
simulator's own chain with a canonical 300 ms, 100 µV blink: 4.6% at 0.05 Hz, 21.0% at the 0.25 Hz
this simulator runs, 39.7% at 0.53 Hz, and 63.6% at 1 Hz — and disappears on a DC-coupled or
very-long-time-constant recording.

Two things this entry previously got wrong. First, 0.25 Hz is **not** "the routine clinical
low-frequency setting", as this claim asserted from 2026-08-10 until 2026-09-01: `chain.ts`'s own
comment is candid that it "sits deliberately below" routine, and ACNS Guideline 1 §3.5 requires
only that the LFF be *no higher than* 1 Hz — compliant with a ceiling is not the same as usual, and
0.25 Hz (TC 0.64 s) is not a detent a clinical amplifier offers. Second, the 10–50% figure in the
Observable is therefore **scoped to a 0.25 Hz LFF and is not a clinical constant**: at the routine
1 Hz the same blink overshoots 63.6%, outside this entry's own asserted range. Were the LFF ever
exposed as a user control, that bound would break immediately — which is the tell that it was never
a clinical bound.

**Scoped 2026-11-16 — the LFF is now a user control.** The top bar exposes the low cut, and the
app opens at 1 Hz (owner, 2026-11-16). At that default the swing on screen is about 64% of the blink
and comes sooner, exactly as the paragraph above predicted. The Observable's 10–50% therefore
holds **only at the engine's own 0.25 Hz LFF**, which is what the gate runs; it is not asserted at
the app's default. What the top bar changes is asserted separately: at a 1 Hz low cut the swing
1–2.5 s after the blink is under 0.6 of its 0.25 Hz value (currently 0.24).

**Observable.** Montage `bipolar-ap`, state `awake`, toggle `blink`, 30 mm/s, 7 µV/mm.
All four frontopolar rows — Fp1-F3, Fp2-F4, Fp1-F7, Fp2-F8 — deflect downward simultaneously,
decaying posteriorly down each chain. Switching to `bipolar-transverse` with the same toggle, the
Fp1-Fp2 row shows a markedly smaller excursion than any bipolar-ap frontopolar row. On Fp1-F3 each
blink shows the downward peak followed, within ~1 s, by an upward excursion of roughly 10-50% of
the downward peak (at a 0.25 Hz LFF, currently 0.22; at the app's 1 Hz default it is larger, see
above), after which the row returns to its pre-blink baseline. Absolute amplitude and
duration are not asserted by this entry — only that relative morphology.

**Mechanism.** *(non-binding)* Conventionally attributed to Bell's phenomenon: the globe rolls
upward on lid closure, rotating the positive cornea toward Fp1/Fp2, so the frontopolar electrodes
go positive relative to the rest of the chain. Not asserted by this entry. A bipolar derivation
shows only that Fp1 exceeds F3 and F7, which would follow equally from the frontal electrodes
going negative; the claim stands either way.

**Check.** `validateEngine.ts` §7c — `check('blink Fp1-F3 peak (IK-001: Fp1 positive)', …)`,
`check('blink Fp1-F3 renders DOWN (+1)', …)`, and for the recovery swing
`check('blink Fp1-F3 recovery swing runs UP (-1; IK-001, opposite the main deflection)', …)`,
`check('blink Fp1-F3 recovery swing / downward peak (IK-001: a smaller opposite swing)', …)` and
`check('blink Fp1-F3 back at baseline 1.5-3 s after the peak (IK-001), as a fraction of peak', …)`.
The three swing checks are the only ones in §7c built with `recordingChain: true`, because the
chain is what makes the swing. The low-cut control is guarded by `check('low cut 1 Hz: blink
recovery swing 1-2.5 s after the blink / at 0.25 Hz (shorter)', …)` (2026-11-16). All five assert on the rendered bipolar row, the same
space as the claim: the blink's contribution is isolated by subtracting a same-seed run with the
gate off, and its sign is asserted positive — which the canvas draws downward, since clinical EEG
is negative-up. The earlier topography check at `validateEngine.ts:320` remains, but it is a power
ratio and therefore sign-blind; it cannot test direction.

**Status.** enforced (automated) · **Source.** user, 2026-08-10 — direction verified 2026-08-17,
after a display-convention fix: the canvas had been drawing positive-up, so this entry was
violated on screen while every existing check passed. Morphology added at user's request,
2026-08-25: the blink was monophasic on the page because `AmplifierHighPass` ran a 0.05 Hz corner
(TC 3.2 s), a DC-coupled research-amplifier setting; at `CLINICAL_LFF_HZ` = 0.25 Hz the swing
measures 0.226 of the downward peak, with 0.031 of it left 1.5-3 s later.

### IK-002 — Lateral eye movement is out of phase at F7 and F8

**Claim.** In an antero-posterior bipolar montage, a lateral eye movement produces a phase
reversal at F7 and a phase reversal at F8 that are mirror images of each other: when the F7
reversal deflects one way, the F8 reversal deflects the other. This left-right opposition is what
distinguishes lateral gaze from a blink, which is symmetric and frontopolar-maximal — see
[[IK-001]]. The movement is led by a lateral rectus spike on the side the eyes turn toward — see
[[IK-040]].

**Observable.** Montage `bipolar-ap`, state `awake`, toggle `eye-movement`, 30 mm/s, 7 µV/mm.
At each eye movement, Fp1-F7 and F7-T3 deflect in opposite directions (phase reversal at F7), and
Fp2-F8 and F8-T4 likewise (phase reversal at F8) — with the F7 pair opposite in sense to the F8
pair. The simultaneous all-four-rows-downward frontopolar pattern of [[IK-001]] is absent. The
entry asserts the polarity *relationship*, not which way the simulated eyes look at a given
moment.

**Mechanism.** *(non-binding)* Conventionally attributed to the horizontal component of the
corneo-retinal dipole: on lateral gaze both globes rotate together, carrying the positive cornea
toward one lateral frontal electrode and the negative retina toward the other — looking left
putting F7 positive and F8 negative, and the reverse looking right. Not asserted by this entry.
The montage shows only that the two reversals oppose each other, not which electrode carries
which sign.

**Check.** In `scripts/src/validateEngine.ts`: `eye-movement: Fp1-F7 vs F7-T3 correlation
(IK-002: phase reversal at F7)`, `eye-movement: Fp2-F8 vs F8-T4 correlation (IK-002: phase
reversal at F8)`, and `eye-movement: Fp1-F7 vs Fp2-F8 correlation (IK-002: out of phase across
the midline)` — the isolated `saccade` contribution on each bipolar-ap link (on−off, same seed),
asserting both frontotemporal links anti-correlated at their shared electrode and the two
reversals mirror-opposed across the midline. Currently −0.999, −0.999 and −0.987: the lateral rectus spike, on one side only, takes a little off
the cross-midline figure (2026-10-27).

**Status.** enforced (automated) · **Source.** Claude, 2026-08-10; clinical claim confirmed against
learningeeg.com (artifacts chapter: F8 is the point of maximal positivity on rightward gaze, a
positive phase reversal at F8 with the mirror-image negative phase reversal at F7), 2026-08-25;
verified in display space via renderTrace (bipolar-ap, eye-movement) — mirror-image phase
reversals at F7 and F8, opposite in sense, 2026-08-25; automated display-space check added
2026-08-25.

### IK-011 — Eye opening deflects the frontopolar rows upward, opposite a blink and smaller

**Claim.** Opening the eyes produces an **upward** deflection wherever Fp1/Fp2 is input 1 of an
antero-posterior bipolar pair — the opposite direction to a blink ([[IK-001]]) — and of **smaller
amplitude** than a blink. As with a blink, the symmetric transverse derivation Fp1-Fp2 largely
cancels it. Closing the eyes again a few seconds later gives a smaller downward transient. This is
the deflection artifact of the eye-opening maneuver; it is distinct from the alpha attenuation
that accompanies eye opening ([[IK-007]]), which is a change in the ongoing rhythm, not a
transient.

**Observable.** Montage `bipolar-ap`, state `awake`, toggle `eye-opening`, 30 mm/s, 7 µV/mm. On
each opening, the frontopolar rows — Fp1-F3, Fp2-F4, Fp1-F7, Fp2-F8 — deflect upward
simultaneously, decaying posteriorly down each chain; the peak excursion on Fp1-F3 is opposite in
sign to the same row's blink deflection and smaller in magnitude (currently the opening peak is
about 0.36× the blink peak). A smaller downward transient follows at closing. Switching to
`bipolar-transverse`, the Fp1-Fp2 row shows a markedly smaller excursion than any bipolar-ap
frontopolar row. Only direction and the smaller-than-blink relationship are asserted; absolute
amplitude and duration are not.

**Mechanism.** *(non-binding)* Conventionally, on eye opening the lids retract and the globe
settles from its resting/Bell's-elevated position toward primary gaze, sweeping the electropositive
cornea inferiorly — away from Fp1/Fp2, which therefore go negative relative to the rest of the
chain (upward on a negative-up display). Not asserted by this entry. A bipolar derivation shows
only that Fp1 falls below F3 and F7, which would follow equally from the frontal electrodes going
positive; the claim stands either way. That the opening deflection is smaller than a blink is an
observation, not a consequence of this mechanism.

**Check.** `validateEngine.ts` — `check('eye-opening Fp1-F3 renders UP (-1; IK-011, opposite a
blink)', …)`, `check('eye-opening Fp1-F3 peak (sanity floor)', …)`, and `check('eye-opening /
blink Fp1-F3 peak magnitude (IK-011: smaller than a blink)', …)`. Each isolates the generator's
contribution by subtracting a same-seed run with the gate off, and asserts on the rendered
bipolar row — the same space as the claim.

**Status.** enforced (automated) · **Source.** Claude, 2026-08-18 — proposed by the assistant and
approved by the user this session; clinical wording not yet independently confirmed.

### IK-032 — The blink field is bifrontal: the second row of each chain deflects too

**Claim.** In an antero-posterior bipolar montage a blink is not confined to the frontopolar
rows. The second row of each frontal chain — F3-C3, F4-C4, F7-T3, F8-T4 — carries its own
downward deflection, in the same direction as the frontopolar row above it and smaller than
it. The decay continues posteriorly: by the occipital row of each chain the blink is
effectively absent. Direction and morphology of the frontopolar rows themselves are
[[IK-001]]; this entry adds only the spatial extent. Lateral eye movement has a different
field — see [[IK-002]].

**Observable.** Montage `bipolar-ap`, state `awake`, toggle `blink`, 30 mm/s, 7 uV/mm.
Isolating the blink by differencing a same-seed run with the gate off, and reading every
channel at the instant the blink peaks: F3-C3 and F7-T3 both deflect downward, each between
0.15 and 0.95 of the Fp1-F3 and Fp1-F7 deflection respectively — non-zero, and smaller than
the row above. P3-O1 shows under 10% of Fp1-F3. The same holds mirrored on the right. This
entry does not assert absolute amplitude, nor the exact ratio between rows.

**Mechanism.** *(non-binding)* Two accounts are consistent with this field: a lid sweeping
across the cornea, whose scalp field is strongest above the orbit and reverses below it, or
Bell's phenomenon rotating the globe (see [[IK-001]]). Modelled here as a vertical dipole
plus a monopole at the orbit; the fit is shallow between roughly 70 and 90 degrees of dipole
tilt, so this observable cannot distinguish a vertical lid sweep from a tilted Bell's
rotation. Neither is asserted.

**Check.** `validateEngine.ts` §7c — `check('blink F3-C3 renders DOWN (+1; IK-032, the row
that went flat)', …)`, `check('blink F7-T3 renders DOWN (+1; IK-032)', …)`, `check('blink
F3-C3 / Fp1-F3 (IK-032: present but decaying)', …)`, `check('blink F7-T3 / Fp1-F7 (IK-032:
present but decaying)', …)`, `check('blink P3-O1 / Fp1-F3 (IK-032: no posterior field)', …)`.
All five assert on rendered bipolar rows, the same space as the claim, with the blink
isolated by same-seed differencing and read at a single instant — a field is a snapshot, not
a power ratio.

**Status.** enforced (automated) · **Source.** user, 2026-08-27 — written to close an
enforcement gap: [[IK-001]] already asserted in prose that the blink decays "posteriorly down
each chain", but no check tested it, so an electrode-geometry change collapsed F3-C3 to 0.7 mm
on the page while all five IK-001 checks stayed green.

### IK-039 — Eye flutter is a run of blink-like deflections that stays frontal

**Claim.** Eye flutter — rapid repeated movements of the eyelids — shows as a run of blink-like
positive deflections over the frontopolar electrodes, about three to four a second, that does not
extend posteriorly beyond the frontal leads and has no spike under it. Scope: field, polarity and
rate; amplitude and run length are not asserted.

**Observable.** Montage `bipolar-ap`, state `awake`, toggle `eye-flutter`, isolated contribution
over 60 s. Fp1-F3 renders down: its largest downward excursion is at least 1.2 times its largest
upward one (currently 1.83; the upward swing is the display's low-frequency filter taking the
run's mean level off). F3-C3 carries 0.15–0.5 of Fp1-F3 (currently 0.29) and P3-O1 under 0.1 of it
(currently 0.03). Within a run the lid cycles come 3–4 a second (currently 3.44).

**Mechanism.** *(non-binding)* Each lid movement sweeps the positive cornea's field across the
frontopolar electrodes as a blink does ([[IK-001]], [[IK-032]]). Not asserted.

**Check.** `validateEngine.ts` — `check('eye flutter Fp1-F3 renders DOWN (largest down / largest
up)', …)`, `check('eye flutter F3-C3 / Fp1-F3 (learningeeg figure ~0.4; blink field)', …)`,
`check('eye flutter P3-O1 / Fp1-F3 ("do not extend posteriorly beyond the frontal leads")', …)`,
`check('eye flutter: lid cycles per second within a run, median over runs', …)`.

**Status.** enforced (automated) · **Source.** Claude, 2026-10-27 — learningeeg (Artifacts):
"Similar to eye blinks, note that the prominent positive deflections across this page do not
extend posteriorly beyond the frontal leads", "the lack of any underlying spike waves"; its figure
measured row by row at 3.5 Hz with F3-C3 ~0.4 of Fp1-F3 (aggregate reading: its frontopolar rows
exceed 0.5 occupancy); EEG Atlas online's two flutter pages, about three a second. The 3–4 Hz
range is the two figures; no text gives a rate. Approved by the user 2026-10-27.

### IK-040 — A lateral eye movement is led by a lateral rectus spike on the side the eyes turn to

**Claim.** At the start of a lateral eye movement a brief muscle spike — the lateral rectus spike —
appears at the lateral frontal electrode on the side the eyes turn toward (F7 looking left, F8
looking right), just before the slow corneo-retinal deflection, reversing at that electrode on an
antero-posterior bipolar montage. The rapid eye movements of REM sleep carry it too. Scope:
side, timing and field; the spike's polarity and size are not asserted.

**Observable.** Montage `bipolar-ap`, state `awake`, toggle `eye-movement`, isolated contribution
over 90 s. At each marked spike the spike on its own side's row (F7-T3 or F8-T4) is at least 3
times the other side's (median currently ≥90); the gaze step that follows goes toward the spike's
side every time (currently 0 of 33 the other way); the spike starts 12–34 ms before the slow
deflection reaches a tenth of its size (median currently 20 ms); at the largest left spike
Fp1-F7 and F7-T3 deflect opposite ways (reversal at F7). In state `rem` with `rem-eyes`, every
movement has its spike (currently 1.00).

**Mechanism.** *(non-binding)* EMG of the lateral rectus of the abducting eye, which reaches the
skin near the lateral orbital rim, closest to F7/F8. The medial rectus of the other eye fires too
but lies under no electrode. Not asserted.

**Check.** `validateEngine.ts` — `check('LRS: median spike on its side / the other side (F7-T3 vs
F8-T4)', …)`, `check('LRS: movements whose gaze step goes the other way from the spike side', …)`,
`check('LRS: median lead of the spike start over the slow deflection (Thickbroom & Mastaglia:
15-30 ms)', …)`, `check('LRS: Fp1-F7 and F7-T3 opposite at the largest left spike (reversal at
F7)', …)`, `check('LRS: REM eye movements each led by a lateral rectus spike (spikes /
movements)', …)`.

**Status.** enforced (automated) · **Source.** Claude, 2026-10-27 — EEG Atlas online (lateral eye
movement): "EMG artifact from the lateral rectus muscle ipsilateral to the direction of movement";
Thickbroom & Mastaglia 1985 (Brain Res), from the abstract: a large short-duration potential 15–30 ms
before the saccade, largest near the eye on the side the saccade goes toward, from the ipsilateral
lateral rectus; prominence in REM from a search excerpt (NCBI chapter, not fetched: CAPTCHA). Approved by the user 2026-10-27.

### IK-047 — Blinks vary in width and carry a little eyelid-muscle activity at the frontopolar electrodes

**Claim.** Blinks in one record are not all the same width: narrow ones (about 0.2 s) and broad
ones (about 0.5 s) appear on the same page. Each blink carries a brief, low-amplitude burst of fast
activity over the frontopolar electrodes. The burst is smaller than a muscle artifact and does not
reach the posterior rows. Polarity and field of the slow deflection are [[IK-001]] and [[IK-032]];
this entry adds only width variation and the fast component. Scope: the size and duration of the
burst are not asserted beyond the ratios below.

**Observable.** Montage `bipolar-ap`, state `awake`, toggle `blink`, isolated contribution. The
90th-percentile blink width at half height is 1.8–4 times the 10th (currently 2.0). On Fp1-F3, power
above 40 Hz during blinks is at least twice the power between blinks. That blink fast power is
0.1–0.4 of the `muscle` toggle's power above 40 Hz on the same row (currently 0.15). On P3-O1 the
blink's fast power is at most 0.2 of Fp1-F3's (currently 0.00).

**Mechanism.** *(non-binding)* Lid closure is a contraction of the orbicularis oculi, whose
motor-unit potentials reach the skin near Fp1/Fp2. Modelled as EMG driven into the orbital
sources, rising with lid closure and fading after it. Not asserted; the observable shows only fast
activity time-locked to the blink at the frontopolar rows.

**Check.** `validateEngine.ts` — `check('blink half-height width, 90th / 10th percentile (owner:
narrow and broad blinks; was ~1.6)', …)`, `check('blink Fp1-F3 fast activity above 40 Hz, during
blinks / between (orbicularis EMG present)', …)`, `check('blink EMG / muscle EMG, Fp1-F3 power
above 40 Hz (owner: more subtle than the muscle artifact)', …)`, `check('blink EMG P3-O1 / Fp1-F3
fast power during blinks (frontal only)', …)`.

**Status.** unverified in code · **Source.** user, 2026-11-16 — the owner's reference record
(measured against its grid: narrow blinks about 0.2 s, broad ones 0.4–0.5 s, and low-amplitude
fast activity on Fp2-F4 and Fp2-F8 around each blink for about half a second), with the instruction
that the blink's muscle component be "more subtle than the actual muscle eeg artifact". The
0.1–0.4 ratio and the 1.8–4 width spread are Claude's numbers for those words, not measured from a
source. Approved by the user 2026-11-20.

### IK-048 — Mains interference shows on the rows of a poorly connected electrode, and the notch takes it away

**Claim.** Mains interference is very fast, monotonous activity at the mains frequency (50 Hz in
India and most of the world, 60 Hz in the Americas). It appears as a dense band on the derivations
that include one poorly connected electrode and little or nothing elsewhere. A notch filter at the
mains frequency much reduces it. The notch is off by default and used only when other measures
fail, because it can distort or attenuate spikes. With many poor contacts (a hastily applied or
dry-electrode cap) it is spread instead: little over the bare forehead, growing towards the back of
the head, where contact through hair is poorest.

**Observable.** Montage `bipolar-ap`, state `awake`, toggle `50hz`, the app's 1/70 Hz filters at
the default 5 µV, three subjects. The two largest rows share one electrode (currently 3 of 3). The
band divided by the N3 page's median row, peak to peak, is 0.6–1.2 (currently 0.78; learningeeg
figure 0.88). The largest other row is at most 0.2 of the band (currently 0.156). With a 50 Hz
notch on, at most 0.25 of the band remains (currently 0.056). The mains box is open with the notch
off, closed under a matching notch, and open under a mismatched one (60 Hz mains, 50 Hz notch). The
app opens with the notch off. With *Poor contacts: Many*, on `reference-ipsi`, against the page's
median row, peak to peak: occipital channels 1.5–3.5 (currently 2.22; reference 2.2 or more);
frontopolar channels at most 0.5 (currently 0.40; reference 0.2); occipital at least 3× the
frontopolar and frontal (currently 6.9 at the smallest; reference about 9); the notch leaves at most
0.25 (currently 0.056). *Poor contacts* defaults to *One*.

**Mechanism.** *(non-binding)* The amplifier rejects interference common to both inputs; a contact's
impedance imbalance turns part of it into a difference between them.

**Check.** `validateEngine.ts` Step 25 — `check('mains: subjects whose two largest rows share one
electrode (the poor contact)', …)`, `check('mains: band on the poor contact\'s rows / the N3 page\'s
median row, peak to peak, median of 3 (learningeeg figure: 0.88)', …)`, `check('mains: largest
other row / the band, worst of 3 (learningeeg figure: nothing on the other rows)', …)`,
`check('notch 50 Hz: the band with the notch on / off, worst row of 3 subjects (learningeeg: "much
reduced")', …)`, `check('mains boxes open, 50 Hz mains, notch off', …)`, `check('mains boxes open,
50 Hz mains under a 50 Hz notch (nothing left to box)', …)`, `check('mains boxes open, 60 Hz mains
under a 50 Hz notch (the notch misses it)', …)`, `check('mains, many contacts: occipital channels /
the page's median row, peak to peak, median of 3 (reference: 2.2 or more)', …)`, `check('mains, many
contacts: frontopolar channels / the page's median row, worst of 3 (reference: 0.2)', …)`,
`check('mains, many contacts: occipital / frontopolar and frontal, smallest of 3 (reference: about
9)', …)`, `check('notch 50 Hz, many contacts: channel with the notch on / off, worst of 3 subjects',
…)`; Step 27 — `check('boxes: 50hz rows boxed,
bipolar-ap at 7 uV/mm (the two rows of its poor contact)', …)`.

**Status.** unverified in code · **Source.** learningeeg, Artifacts — its one mains figure, "60 Hz
electrode artifact" ("the Fp1 electrode is likely not well connected, leading to a lot of
electrical interference"; "this would likely be much reduced with the notch filter"); ACNS
Guideline One (Epstein 2009) §3.6 ("The 60-Hz notch filter can distort or attenuate spikes; it
therefore should be used only when other measures against 60 Hz interference fail"). The figure was
measured against its own background on 2026-11-23: a 37 px band against a 42 px median background
row on its slow-wave-sleep page. One figure, so the ratio is a reading of it, not a range. The
notch-off default and the poor-contact model are the owner's choice (2026-11-23). Many poor
contacts: the owner's reference image (Zeto, "Impact of Digital EEG Filter on EEG Signal
Morphology"), read row by row against its own filtered panel on 2026-11-23. Its limits: a 674 px
image with no stated filters or reference, at a resolution where mains can't be told from muscle;
read as mains on many poor contacts by the owner's choice. The notch's width: -3 dB at 41 and
59 Hz for 50 Hz mains, the one clinical recorder's notch found documented (University of Zurich
sleep laboratory, "Filter characteristics": "Notch filter for 50-Hz-rejection ... -3 dB points at
41 and 59 Hz"); refreshed 2026-11-25 when the notch was widened to it from an unsourced Q 30.
Approved by the user 2026-11-23; the
many-contacts addition approved 2026-11-25.

### IK-049 — Breathing artifact keeps time with the respiration channel

**Claim.** Breathing gives slow, rhythmic waves in time with respiration, usually on one electrode,
one smooth wave per breath. A second kind gives sharp waves at each inspiration on the electrodes
the patient is lying on. Either kind lines up breath for breath with a respiration channel, which
is how it is confirmed, as cardiac artifact is confirmed against the ECG.

**Observable.** Toggle `respiration`, Resp row on, `reference-car`, three subjects. *One
electrode* (the default, on P4): one wave per breath, each starting within 0.3 s of an inspiration
onset on the Resp row; its channel's wave at least 3× that of any channel not next to it; the wave
about twice its own channel's background, peak to peak (1.2–3; eegpedia figure about 2). *Lying
on*: the two largest channels are O1 and O2. In both, the artifact's rate matches the Resp row's
within 2%.

**Mechanism.** *(non-binding)* Breathing moves the electrode or its lead and changes the contact's
impedance; lying on an electrode presses it with each breath.

**Check.** `validateEngine.ts` Step 29 — `check('respiration, one electrode: waves starting within
0.3 s of a Resp-row inspiration, share, worst of 3', …)`, `check('respiration, one electrode: its
channel / largest channel not next to it, smallest of 3', …)`, `check('respiration, one electrode:
wave / its channel's own background, peak to peak, median of 3 (eegpedia figure: about 2)', …)`,
`check('respiration, lying on: subjects whose two largest channels are O1 and O2', …)`,
`check('respiration: artifact rate / Resp-row rate, worst of 3', …)`.

**Status.** unverified in code · **Source.** eegpedia, "Breathing artifact" ("2 kinds of
artifacts: Slow and rhythmic activity, synchronous with the body movements of respiration, due to
mechanically affecting the impedance of usually one electrode. Sharp waves synchronously with
inhalation or exhalation and involve the electrodes on which the patient is lying"), and its
figure "Breathing artifact in P4 in a intubated comatose patient", read 2026-11-25: one smooth
upward wave per breath on P4, a smaller one on T6, about twice the P4 row's own background; one
figure, so a reading, not a range. The breathing rates (12–18 a minute), the I:E ratio of 1:2 and
the breath-to-breath variation are the owner's settings. Approved by the user 2026-11-25.

### IK-050 — Ventilator artifact is perfectly regular, and water in the tubing gives identical bursts

**Claim.** On a mechanical ventilator, breathing artifact is exactly regular, at the ventilator's
set rate. Water condensed in the tubing gives a burst at every ventilator breath, each of identical
shape and length (about 1 s), often waxing then waning, larger on the side of the ventilator and
its tubing. Suctioning the tubing takes them away for a while.

**Observable.** Toggle `ventilator` (ventilator on the left), Resp row on, three subjects. The
burst interval varies by under 1% and equals the set period; bursts last 0.7–1.3 s; successive
bursts correlate at 0.9 or more on the channel they are largest on; the left channels are larger
than the right; after *Suction the tubing*, no bursts for at least 30 s. The Resp row's breaths are
as regular as the bursts.

**Mechanism.** *(non-binding)* Water moving in the tubing makes a charge potential that couples
into the electrode leads.

**Check.** `validateEngine.ts` Step 29 — `check('ventilator: burst interval CV, worst of 3', …)`,
`check('ventilator: mean burst interval / the set period, worst of 3', …)`, `check('ventilator:
burst duration, median of 3', …)`, `check('ventilator: correlation of successive bursts on the
largest channel, smallest of 3', …)`, `check('ventilator: left / right channels, ventilator on the
left, smallest of 3', …)`, `check('ventilator: bursts in the 30 s after suctioning', …)`,
`check('ventilator: Resp-row breath interval CV, worst of 3', …)`.

**Status.** unverified in code · **Source.** Villamar & Albuja, "'Water in the Tube' Artifact
Mimicking Epileptiform Abnormalities on Point-of-Care EEG", Neurohospitalist 2022;12(3):581
(PMC9214931): bursts "had identical morphology and duration, and occurred at regular intervals",
"every ∼2.5 seconds", each "approximately 1 second", "higher amplitude over the left hemisphere"
with the ventilator on the patient's left; clues are "its regularity and monomorphic appearance,
which often follows a crescendo-and-decrescendo pattern"; it "typically improves or disappears
after suctioning". NeuroWiki, "Continuous EEG in the ICU": ventilator artifact is "rhythmic at
ventilator rate". The burst's size against the background and its inner rhythm (sharp activity
at 10–15 Hz; the source says only "polysharp/polyspike" and "paroxysmal fast activity") are the
owner's choice, as are the default rate (16 a minute) and the 90 s for the water to come back.
Approved by the user 2026-11-25.

### IK-051 — Pulse artifact is a slow wave on one electrode, a fixed delay after each QRS

**Claim.** An electrode lying over a scalp artery records a rhythmic slow wave with every heartbeat,
usually on that one electrode's channel only, each wave following the QRS complex by about
200–300 ms. Moving the electrode off the artery removes it.

**Observable.** Toggle `pulse` (on F3), `reference-car`, three subjects: one wave per QRS on the ECG
row (wave rate / heart rate 0.98–1.02); each wave starting 0.2–0.3 s after its R wave; the F3
channel's wave at least 3× that of any other channel; its size against the neighbouring channels'
background, peak to peak, 1.5–4 (eegpedia figure about 2.5).

**Mechanism.** *(non-binding)* The artery's pulsation moves the electrode on the scalp.

**Check.** `validateEngine.ts` Step 29 — `check('pulse: wave rate / heart rate, worst of 3', …)`,
`check('pulse: waves starting 0.2-0.3 s after their R wave, share, worst of 3', …)`, `check('pulse:
its channel / largest other channel, smallest of 3', …)`, `check('pulse: wave / the neighbouring
channels\' background, peak to peak, median of 3 (eegpedia figure: about 2.5)', …)`.

**Status.** unverified in code · **Source.** Tatum, Dworetzky & Schomer, "Artifact and Recording
Concepts in EEG", J Clin Neurophysiol 2011;28(3): pulse artifact "usually arise[s] in a single
channel" as "a lateralized or diffuse rhythmic slow wave after the QRS complex that is typically
time-locked by 200 milliseconds"; an electrode "positioned over an artery ... may produce periodic
waveforms that are time-locked to the cardiac rhythm", eliminated "by pressing or moving the
electrode to an adjacent region on the scalp away from the artery". eegpedia, "Pulse artifact":
"Slow waves on the EEG, with a direct relationship with the ECG. The QRS complex happens slightly
ahead of the pulse artifact (200-300 ms)", and its figure "Pulse artifact in F3", read 2026-11-25:
a rounded slow wave every beat on F3, about 2–3× the neighbouring rows; one figure, so a reading,
not a range. learningeeg, "Cardioballistic artifact": "much less commonly seen". The 0.25 s delay
(mid-range) and the wave's shape are the owner's choice. Approved by the user 2026-11-25.

### IK-052 — IV drip artifact is a brief polyphasic spike at each drop, on a few electrodes, at the drip's regular rate

**Claim.** With a gravity IV drip, each falling drop can give a brief, polyphasic, spike-like
transient on one or a few electrodes, regular at the drip rate, with no physiological field and in
time with the drops rather than with the ECG or breathing. Stopping the drip stops them.

**Observable.** Toggle `iv-drip` at 30 drops a minute, `reference-car`, three subjects: interval CV
at most 0.05; mean interval within 2% of the set period; each transient under 0.1 s with at least
two changes of sign; at most 3 channels carrying half the largest channel's size or more.

**Mechanism.** *(non-binding)* Static charge on the infusion fluid discharges into nearby leads as
each drop falls.

**Check.** `validateEngine.ts` Step 29 — `check('iv drip: interval CV, worst of 3', …)`, `check('iv
drip: mean interval / the set period, worst of 3', …)`, `check('iv drip: transient duration,
longest of 3', …)`, `check('iv drip: changes of sign within a transient, fewest of 3', …)`,
`check('iv drip: channels at half the largest or more, most of 3', …)`.

**Status.** unverified in code · **Source.** Redding, Wandel & Nasser, "Intravenous infusion drop
artifacts", Electroencephalogr Clin Neurophysiol 1969 (abstract): "In 11 out of 37 EEG records done
on patients receiving i.v. infusions, a curious polyphasic spike-like artifact occurred in one or
more electrodes coincident with each falling droplet. These artifacts are thought to be an
electrical effect due to a static charge on the contents of the i.v. bottle." Tatum et al. 2011:
"the false appearance of an epileptiform-appearing spike, polyspike, sharp transient, or paroxysmal
burst, evident in a few or in multiple channels"; "the very brief duration and regularity". The
drip rate (30 a minute), the size and the spike's shape are the owner's choice. Approved by the
user 2026-11-25.

### IK-053 — ECG artifact is largest on the ear references and, on the double banana, on the left posterior chains

**Claim.** ECG artifact is a sharp deflection locked to each QRS complex, more prominent on the
left or seen only there, and most prominent on montages referred to the earlobes. On the double
banana it sits on the left posterior chains (C3-P3, P3-O1, T3-T5, T5-O1) at about half their
background's size, with little frontally. Its size differs between people with their build: it is
larger in overweight patients and those with short, stocky necks. Scope: field, side and size
against the background; polarity at the two ears is not asserted.

**Observable.** Toggle `ecg-artifact`, state `awake`, six subjects, each with its own build and neck
position. In every subject the three largest `bipolar-ap` rows are left posterior (currently 6 of
6); P3-O1, T5-O1 and T3-T5 are at least 1.5 times their right homologues (smallest currently
1.75); the frontal rows are at most 0.35 of the largest row (worst currently 0.22); the largest
row is 0.25–1 of its own background peak to peak (median currently 0.63); the largest
ear-referenced channel is at least 1.5 times the largest double-banana row (smallest currently
1.75); the largest subject's ear-referenced channel is at least 1.4 times the smallest's
(currently 1.51). On `reference-ipsi`, left over right exceeds 1 (currently 5.1) and the R
wave at Cz-A1 is 7–60 µV (currently 37.1 µV).

**Mechanism.** *(non-binding)* The heart's field reaches the head through the neck, nearer on the
left, and the ear electrodes sit low, by the neck; a heavier build or shorter neck brings the head
nearer the thorax. The model's neck-patch position and the far field's 0.2 weight were found by
search; the build's 0.7–1.6x gain and the neck patch's ±0.8 cm movement are designs.

**Check.** `validateEngine.ts` Step 25 — `check('ecg-artifact R wave at Cz-A1, reference-ipsi
(measured 4 uV before the fix)', …)`, `check('ecg-artifact left / right, reference-ipsi
(LEARNINGEEG: more prominent on the left)', …)`, `check('ecg-artifact: subjects whose three largest
double-banana rows are left posterior (C3-P3, P3-O1, T3-T5, T5-O1), of 6', …)`,
`check('ecg-artifact: left / right double-banana rows (P3-O1, T5-O1, T3-T5 over the right),
smallest of 6', …)`, `check('ecg-artifact: frontal double-banana rows / the largest row, worst of
6', …)`, `check('ecg-artifact: largest double-banana row / its own background, peak to peak, median
of 6 (learningeeg figure: about 0.5)', …)`, `check('ecg-artifact: largest ear-referenced channel /
largest double-banana row, smallest of 6 (eegpedia: most prominent with earlobe references)', …)`,
`check('ecg-artifact: largest ear-referenced channel, largest / smallest subject of 6 (Tatum 2011:
build changes it)', …)`.

**Status.** unverified in code · **Source.** learningeeg (Artifacts): "sharp, QRS-locked
deflections, usually more prominent on the left"; "more prominent or solely seen on the left side";
its figure boxes C3-P3/P3-O1 and T3-T5/T5-O1, with blips about 0.4–0.5 of their rows. eegpedia:
"most prominent in referential montages using earlobe electrodes A1 and A2". Tatum, Dworetzky &
Schomer, "Artifact and Recording Concepts in EEG", J Clin Neurophysiol 2011;28:252: "Patients who
are overweight or have short stocky necks may be predisposed to this type of EKG artifact because
the QRS complex is amplified"; reduction "may be possible if the technologist is able to alter the
position of the head and neck". The frontal ceiling (0.35), the build floor (1.4) and the Cz-A1
ceiling (60 µV) have no source. Approved by the user 2026-11-26 ("find more build, because it
should be slightly generalizable").

### IK-054 — Muscle artifact is fast activity over the contracting muscle, least at the vertex, absent in REM

**Claim.** Muscle (EMG) artifact is fast activity, faster than beta (about 20–100 Hz as displayed),
over the muscles contracting: temporalis at T3/T4 and F7/F8, frontalis at Fp1/Fp2, the neck muscles
posteriorly. There is little at the vertex, and it is near-absent in REM sleep.

**Observable.** Toggle `muscle`, `bipolar-ap`, state `awake` unless named. Central rows / mid-temporal
rows at most 0.3 (currently 0.044); midline rows / mid-temporal rows at most 0.3 (currently
0.053); frontopolar rows / mid-temporal rows 0.3–2 (currently 0.74); frontalis alone, Fp1 / O1
20–70 Hz power at least 2 (currently 39); neck alone, O1 / Fz at least 2 (currently 11);
REM / N2 at T3 at most 0.25 (currently 0.006).

**Mechanism.** *(non-binding)* Motor-unit potentials of scalp and neck muscles, picked up by the
electrodes over them.

**Check.** `validateEngine.ts` — `check('muscle central rows / mid-temporal rows (LEARNINGEEG:
temporal; measured 0.87 before the fix)', …)`, `check('muscle midline rows / mid-temporal rows
(LEARNINGEEG: "minimal ... near the vertex")', …)`, `check('muscle frontopolar rows / mid-temporal
rows (LEARNINGEEG: frontal as well as temporal)', …)`, `check('frontalis EMG: Fp1 / O1 20-70 Hz
power', …)`, `check('nuchal EMG: O1 / Fz 20-70 Hz power', …)`, `check('REM muscle / N2 muscle at
T3 (REM atonia: near-absent muscle)', …)`.

**Status.** unverified in code · **Source.** learningeeg (Artifacts): "most commonly found in the
frontal or lateral temporal regions", "typically only minimal myogenic artifact near the vertex",
"tends to be even faster in frequency" than excess beta; (Sleep) in REM "muscle activity should be
near-absent". eegpedia: "Frequency 20 to 100 Hz", "Most common muscles: frontalis and temporalis".
Approved by the user 2026-11-26.

### IK-055 — Chewing is intermittent bursts of fast muscle activity, generalized with a temporal maximum

**Claim.** Chewing gives sudden-onset, intermittent bursts of generalized very fast (muscle)
activity, one per jaw closure, largest temporally. It is not generalized paroxysmal fast activity,
which is slower and lower.

**Observable.** Toggle `chewing`, state `awake`. Temporal (T3/T4) high-frequency power on / off at
least 4 (currently 45); temporal / Cz high-frequency power at least 2.5 (currently
12); on `bipolar-ap`, parasagittal rows / temporal rows 0.1–1 (currently 0.20). Every
chewing episode is boxed, one box per episode and side.

**Mechanism.** *(non-binding)* Temporalis contraction with each closure of the jaw.

**Check.** `validateEngine.ts` — `check('temporal (T3/T4) high-freq power, chewing on/off', …)`,
`check('temporal / midline (Cz) high-freq power, chewing on', …)`, `check('chewing parasagittal
rows / temporal rows (LEARNINGEEG: "generalized", temporal maximum)', …)`, `check('boxes: chewing
boxes per episode and side (one each)', …)`.

**Status.** unverified in code · **Source.** learningeeg (Artifacts): "sudden onset, intermittent
bursts of generalized very fast activity (muscle artifact)", from the temporalis. The rate (about
1.5 chews a second) has no source. Approved by the user 2026-11-26.

### IK-056 — Electrode pop is a steep rise and a slower fall on one electrode, with no field

**Claim.** An electrode pop is a very sudden, steep upslope with a slower downslope on a single
electrode, with no field: on a bipolar montage only the rows sharing that electrode change. It is
caused most often by a loose electrode.

**Observable.** Toggle `electrode-pop`, `bipolar-ap`, state `awake`, isolated contribution over 300
s. Every pop rises to its peak faster than it falls to a third of it (currently 1.00); the
largest row not sharing the popped electrode is at most 0.01 of the pop (worst currently
0.000).

**Mechanism.** *(non-binding)* A sudden change in the electrode–skin junction's potential, which
then recovers.

**Check.** `validateEngine.ts` Step 28 — `check('electrode pop: share rising faster than they fall
(learningeeg: "steep upslope with a slower downslope")', …)`, `check('electrode pop: largest row
not sharing the electrode / the pop, worst (learningeeg: "absolutely no field")', …)`.

**Status.** unverified in code · **Source.** learningeeg (Artifacts): "a single electrode showing a
very sudden, steep upslope with a slower downslope and absolutely no field", "caused most often by
a loose electrode". Approved by the user 2026-11-26.

### IK-057 — A poorly connected electrode shows on the rows that share it, and nowhere else

**Claim.** A high-impedance or loose electrode shows noise, mains or a flat line on the bipolar
rows that share it and nowhere else. That confinement is how an electrode is told from a brain
generator.

**Observable.** Toggle `bad-electrodes`, any montage: every row of a bad contact, or mains on it,
that is plainly on is boxed (currently 0 unboxed); with one poor contact, the largest
other row is at most a small fraction of the band (see [[IK-048]]).

**Mechanism.** *(non-binding)* A poor junction raises the electrode's impedance and its pickup of
noise and mains; a broken one leaves nothing to record.

**Check.** `validateEngine.ts` Step 27 — `check('pages: rows of a bad contact, or mains on them,
plainly on and not boxed (any montage)', …)`.

**Status.** unverified in code · **Source.** learningeeg (Artifacts), its 60 Hz figure: "the Fp1
electrode is likely not well connected". Tatum et al. 2011: "High-impedance electrodes are
especially common during EEG recordings in the intensive care unit". Approved by the user
2026-11-26.

### IK-058 — Sweat artifact is a very slow, low-amplitude sway of the baseline

**Claim.** Sweat gives very slow (under 0.5–1 Hz), relatively low-amplitude sways of the baseline.
It can be bilateral, unilateral, or confined to a few electrodes. Scope: speed and size; the
simulator draws it over the forehead only, which is one of the distributions the sources allow,
not all of them.

**Observable.** Toggle `sweat`, `bipolar-ap`, state `awake`: Fp1-F3 drift, on minus off, 2.5–20 µV RMS
(currently 8.0 µV); its dominant frequency under 0.5 Hz (currently 0.21 Hz).

**Mechanism.** *(non-binding)* Sweat changes the skin's potential under the electrodes.

**Check.** `validateEngine.ts` — `check('sweat Fp1-F3 drift, toggle on minus off (RMS; measured 0.1
uV before the fix)', …)`, `check('sweat Fp1-F3 dominant frequency (LEARNINGEEG: typically < 0.5
Hz)', …)`.

**Status.** unverified in code · **Source.** learningeeg (Artifacts): "very slow (typically less
than 0.5 Hz), relatively low amplitude", "can be bilateral, unilateral, or even focal". eegpedia:
"slow baseline sways", "<1 Hz". Approved by the user 2026-11-26.

### IK-059 — Movement artifact is chaotic, high-amplitude activity on many channels, unlike any cerebral field

**Claim.** Moving the head, the body or the leads gives chaotic, high-amplitude activity that does
not mimic any cerebral pattern: it is on many channels at once, each with its own waveform, not one
field decaying smoothly from a generator. Where it lands depends on what moved; with the head
resting on a pillow, head movement is more prominent posteriorly.

**Observable.** Toggle `movement` at 6 a minute, `bipolar-ap`, state `awake`, three subjects, each
movement read over its own marked span, isolated contribution. Per movement, the median number of
rows past 2 mm at 7 µV/mm is at least 4 (currently 8); the median largest row is at least 50
µV (currently 213 µV); the median |r| between the rows it is on is at most 0.5 (currently
0.26; a single generator gives 1.0); 45–95% of movements are largest at the back of the head
(currently 0.82).

**Mechanism.** *(non-binding)* Movement disturbs each electrode's contact with the skin and pulls on
its lead, so the artifact is made at the contacts, independently at each, rather than conducted
from one source. In the model half the movements are the head on the pillow and the rest anywhere;
that share, the size, the 0.2–0.9 s duration and the spectrum are designs.

**Check.** `validateEngine.ts` Step 28 — `check('movement: rows past 2 mm per movement, median
(learningeeg: high amplitude, on many channels)', …)`, `check('movement: largest row per movement,
median (high amplitude; a design floor of 7 mm at 7 uV/mm)', …)`, `check('movement: |r| between the
rows it is on, median over movements (chaotic, no generator; one source gave 1.0)', …)`,
`check('movement: share of movements largest at the back of the head (learningeeg: posteriorly on a
pillow)', …)`.

**Status.** unverified in code · **Source.** learningeeg (Artifacts): "Movement artifact has a
plethora of appearances, usually of chaotic looking, high amplitude activity that doesn't mimic any
actual cerebral patterns"; "varies widely depending on the type and location of movement"; head
shaking "is usually more prominent posteriorly if the patient is resting their head on a pillow".
Until 2026-11-27 the simulator drove movement through the eye sources, one smooth frontal field,
which this entry was first drafted against as violated; the model was rebuilt at the user's
request ("fix the model then"). Approved by the user 2026-11-26.

### IK-060 — The ICU is an electrically hostile setting

**Claim.** Recordings in intensive care carry more, and different, artifact than routine ones:
high-impedance electrodes, mains, and artifacts from the ventilator, IV drips and nursing care;
muscle and blinks are reduced in a sedated patient.

**Observable.** Recording conditions `ICU bedside`: mains on the occipital rows is at least twice
their own background, peak to peak (smallest of 3 currently 2.63); with the notch on, mains
left over the background is at most 0.25 (worst of 3 currently 0.23).

**Mechanism.** *(non-binding)* Many powered devices close to the patient, and electrodes left on
for days.

**Check.** `validateEngine.ts` Step 29 — `check('icu: mains on the occipital rows / their own
background, peak to peak, median row, smallest of 3 (it buries them)', …)`, `check('icu: with the
notch on, mains left / the background, median occipital row, worst of 3 subjects (readable again)',
…)`.

**Status.** unverified in code · **Source.** Tatum et al. 2011: "electrically 'hostile
environments'". ICU continuous-EEG reviews list "ventilator cycling, suctioning, IV drip pumps".
The level recipes are the owner's design. Approved by the user 2026-11-26.

### IK-063 — On a lateralised seizure, fast irregular activity on the other side is muscle until shown otherwise

**Claim.** When one side carries regular, evolving rhythmic activity (changing in frequency,
amplitude or spread) and the other side carries fast, irregular, low-amplitude activity that does
not share the rhythm's shape or timing, the second is read as artifact, most often muscle, and not as
bilateral spread. It does not make the seizure bilateral and does not remove the lateralisation. Scope: this
holds while the fast activity is irregular from cycle to cycle and does not itself evolve. If the
morphology and spatiotemporal evolution in that hemisphere fit the seizure overall, the activity
there is read as real seizure spread. If it fits neither the seizure's morphology nor its evolution,
look for the artifact's source: muscle first, but also technical (electrode) or other physiological
causes (owner).

**Observable.** `bipolar-ap`, a lateralised ictal rhythm on one side and the `muscle` toggle on the
other: the muscle side shows fast activity over the frontopolar and temporal rows (IK-054) with no
cycle-by-cycle resemblance to the ictal rhythm. The simulator does not currently let muscle be
unilateral together with a lateralised seizure (not checked by running it), so it cannot yet show
this.

**Mechanism.** *(non-binding)* Muscle potentials from the temporalis and frontalis on that side,
picked up by the electrodes over them, not volume-conducted from the generator. Not asserted.

**Check.** —

**Status.** unverified in code · **Source.** user (SKS), 2026-12-11; slide 1 of the owner's EEG deck,
about 75 s in: a left-sided rhythm with fast artifact on the right chains. Approved by the user
2026-12-11. Builds on IK-054; the two do not conflict.

## 5. Normal variants

Benign patterns mistakable for pathology — mu rhythm, wicket spikes, lambda waves, RMTD, 14&6
positive spikes, SREDA, benign epileptiform transients of sleep — with the features that
distinguish them from abnormalities.

### IK-033 — Mu is a benign variant, present in a minority and often lateralized

**Claim.** Mu is a **benign variant**, not a component of the normal awake background. It is
present in a minority of normal adults, and when present is often predominant over one hemisphere
rather than exactly symmetric. Two consequences follow for the display. In a subject **without**
mu, the awake antero-posterior bipolar chain shows **no phase reversal at C3/C4**, because nothing
in a normal awake background is focal there. In a subject **with** mu, a central phase reversal is
expected and correct — it is how the rhythm is recognised ([[IK-003]]), not a defect to suppress.

Scope: the prevalence, the laterality tendency, and the presence/absence of the central reversal.
Mu's frequency band, arciform morphology, and its blocking with movement are not asserted here;
its non-reactivity to eye opening is [[IK-007]]. This entry is the reason [[IK-006]]'s central
clause is scoped to subjects who have mu.

**Observable.** Montage `bipolar-ap`, state `awake`, no toggles, 30 mm/s, 7 µV/mm. Across subjects
that `sampleSubject` gives no background mu, the mean correlation of F3-C3 vs C3-P3 and F4-C4 vs
C4-P4 is not appreciably negative (currently +0.182). Holding the subject fixed and introducing mu
makes that pair measurably more inverted (currently by 0.428). Mu is present in 4–22% of sampled
subjects (currently 16%). The `mu-rhythm` toggle summons mu deliberately in any subject regardless
of the draw. Absolute amplitudes are not asserted.

**In the app the subject's own mu is not drawn** (2026-10-13). There, nothing is on the page
unless its toggle is on, and a background rhythm that a third of sessions carried unasked broke
that: the owner, with nothing but Eyes Open switched on, had to ask what the left central rhythm
was. The app turns the trait off (`EegEngine.setBackgroundMu`); mu there is the `mu-rhythm`
toggle. The trait, and every check below, belongs to the engine's default mode, which the gate and
the renderers run.

**Corrected 2026-10-13 — prevalence.** The band was 20–50%, this entry's own number with no
source, and the draw sat at one subject in three. Niedermeyer has scalp mu in "a minority of
subjects"; a 100-subject series found it on visual review in 4%, and a sleep-EEG cohort in 22%.
The band is now those two figures and the draw about one in six. Which figure is right for a
routine adult record is not settled by these sources — visual review undercounts and a sleep
cohort is not a routine record — so the draw sits between them rather than on either.

**Mechanism.** *(non-binding)* Conventionally the idling rhythm of sensorimotor cortex, focal at
the hand area and therefore a genuinely local generator — which is why it produces a real, correct
phase reversal on a bipolar chain when it is there at all. Not asserted; the observable fixes only
prevalence, laterality and the reversal's dependence on mu being present.

**Check.** `validateEngine.ts` §6g — `check('subjects with background mu (benign variant, minority
finding)', …)`, `check('no-mu subjects: mean F3-C3 vs C3-P3 and F4-C4 vs C4-P4 correlation (no
central reversal)', …)`, and `check('same subject, mu present makes the central pair MORE inverted
(reversal tracks mu)', …)`. The third is paired on one subject rather than compared across
subjects: between-subject spread is large (sd ~0.19 on a 120 s record), and an unpaired
six-subject comparison measured a 0.009 difference against a true ~0.13.

**Status.** enforced (automated) · **Source.** Claude, 2026-08-28 — drafted by the assistant and
approved by the user. Written after a reported bilateral central phase reversal in the default
awake record turned out to be partly caused by every simulated subject carrying an always-on,
symmetric mu. [[IK-029]] had already recorded, three days earlier, that real mu "is present in a
minority of adults and is not a universal background component"; nothing acted on it until the
defect was reported. Clinical wording not independently confirmed by the user.

### IK-015 — Wicket spikes span 6–11 Hz and carry no after-going slow wave

**Claim.** Wicket spikes are a benign temporal variant seen **mostly in drowsiness, and also in
relaxed wakefulness and light sleep**: monomorphic arciform (mu-like) transients, single or in runs, over the temporal
region. Runs go from a few waves to several seconds: short runs have a diamond (crescendo-decrescendo)
envelope, a single being the sharpest wave of a run (Gélisse et al., J Neurol 2024), and longer
runs wax and wane. The waves of a run are alike but not identical copies of one another, and the
adjacent temporal links that share the reversing electrode carry them at different sizes and shapes
rather than as inverted copies of each other. Each arch is pointed on its surface-**negative** side and rounded on the other, spanning
roughly the **6–11 Hz** band — not confined to the alpha range. The single feature that keeps
them benign is that a wicket spike is **not** followed by an after-going slow wave and does not
distort the background; a temporal sharp transient *with* a following slow wave is read as
epileptiform instead (contrast [[IK-012]]). Scope: benign morphology, polarity, band and the
states they occur in — this entry does not assert a discharge rate or amplitude.

**Observable.** Montage `bipolar-ap` / `reference-car`, toggle `wicket`, at the left-temporal
chain (T3/T5). Turning the toggle on in state `drowsy` raises both 7–11 Hz **and** 6–7.5 Hz power
at T3 above its toggle-off value (the band is wider than alpha alone). The same toggle in state
`awake` produces the same bursts (currently 62 µV at their largest at T3); it is available in
`awake`, `drowsy`, `n1` and `n2`, and selecting it from deeper sleep or REM moves the background
to `drowsy`. At T3 the sharpest point of a burst is negative-going. The wicket contribution at
T3-T5 carries no after-going slow wave: its delta-band power stays a small fraction of its
arciform-band power. Between 15% and 50% of events are a single wicket rather than a run (currently 0.27).
Over 300 s of `drowsy`, the median run lasts 0.8–2 s (currently 1.30), the longest 2.5–4.5 s
(currently 3.87) and the shortest no more than 0.7 s (currently 0.44). In a short run (8 waves or
fewer) the largest wave falls in the middle (median position 0.3–0.7, currently 0.57). Wave to wave
within a run, the share of each cycle spent below zero varies (median CV 0.05–0.4, currently 0.055).
A single is the size of a run's largest wave (median single ÷ median run peak 0.8–1.2, currently
0.99). In `bipolar-ap` the wicket contributions on F7-T3 and T3-T5 (and F8-T4 and T4-T6) are
anti-correlated, reversing at T3/T4, but not mirror images (correlation −0.85 to −0.4, both sides
averaged, currently −0.71). Only the band width, the polarity of the sharp side, the absence of a
slow wave, the presence of singles, the run lengths, the mid-run peak of a short run, the
wave-to-wave variation, the imperfect mirror, and presence in wakefulness as well as drowsiness are
asserted.

**Mechanism.** *(non-binding)* Conventionally regarded as a benign sharply-contoured fragment of
the temporal drowsy rhythm rather than a cortical irritative discharge, which is why it lacks the
paroxysmal depolarising shift's after-going hyperpolarisation (the slow wave). Not asserted — the
observable distinguishes wicket from an epileptiform sharp wave by morphology alone.

**Check.** `validateEngine.ts` — `check('T3 7-11 Hz power, wicket on / off (drowsy)', …)`,
`check('T3 6-7.5 Hz power, wicket on / off (drowsy; widened range)', …)`, `check('T3 wicket burst
peak while awake (EEGPEDIA: present in relaxed wakefulness too)', …)`, `check('wicket T3 (sharp
side) renders UP (-1)', …)`, and `check('wicket T3-T5 has no after-going slow wave (delta/arciform
power ratio)', …)`, with `check('wicket share of events that are a single wave', …)` (2026-10-27),
`check('wicket median single / median run peak (Gelisse 2024: a single is the sharpest wave of a
run)', …)` (2026-11-16), and from the second 2026-11-16 revision `check('wicket run length, median
(owner 2026-11-16: single waves to runs of seconds)', …)`, `check('wicket longest run in 300 s
(learningeeg figure: about 4 s)', …)`, `check('wicket shortest run in 300 s (short runs remain)',
…)`, `check('wicket position of the largest wave in a short run (8 waves or fewer), median
(diamond: mid-run)', …)`, `check('wicket wave-to-wave shape variation in a run, median CV of the
share below zero (owner: not identical)', …)` and `check('wicket F7-T3 against T3-T5 correlation,
both sides (owner 2026-11-16: reversing at T3, not mirror images)', …)`. The earlier `wicket waves
per run` and `wicket position of the largest wave in a run` checks are retired.

**Corrected 2026-11-16 — run length, regularity and mirroring.** Earlier the same day this entry
asserted runs of "a handful of waves" (median 4–7) with a diamond envelope throughout. The owner's
reference records show longer runs: a learningeeg figure carries one of about 4 s (some 25 waves,
waxing and waning several times rather than as one diamond), and a second record carries runs of
1–2 s. They also show adjacent temporal links that are not inverted copies of each other. The
simulator drew every run as a short diamond of near-identical arches and every T3-T5 as an exact
inverse of F7-T3. Both are corrected. One conflict is recorded, not resolved: learningeeg's text
describes "very brief non-evolving runs", while its own figure shows the ~4 s run. The figure and
the owner's records are followed here, and "non-evolving" still holds — the frequency within a run
stays fixed (cycle-length CV, currently 0.04).

**Corrected 2026-10-13 — state and shape.** This entry called wickets "a drowsy-state finding …
absent in relaxed wakefulness", and its check asserted that the toggle did nothing awake. The
sources do not say that: eegpedia has them "present in relaxed wakefulness, drowsiness, light
sleep", learningeeg says they "tend to be seen more in the drowsy state", and the IFCN glossary
places them "during drowsiness" without excluding the rest. The source is now available awake and
in light sleep. Two things came with it. The arches are now arches — pointed on the negative side
(IFCN: "spike-like monophasic surface negative … waves"); the shared arciform helper added its
second harmonic in a phase that tilts the wave rather than pointing it. That was put right in the
helper itself later the same day, so mu (pointed on the negative side, as wickets are) and the
14 & 6 bursts (pointed on the positive side, [[IK-016]]) are arches as well. And the band question parked in §11 since 2026-08-25 is closed: eegpedia gives
"short runs of 6–11 Hz", so 6–11 Hz stands beside learningeeg's "usually 7–11 Hz".

**Status.** enforced (automated) · **Source.** Claude, 2026-08-24 — drafted by the assistant at
the user's request and approved in the batch this session; recording behaviour the validation
battery guards. Clinical wording not yet independently confirmed by the user. Singles added
2026-10-27 from the SCORE normal-variants study ("single discharges or runs"), eegpedia ("sometimes
single spike") and the IFCN glossary ("single waves or trains"). Approved by the user 2026-10-27.
Diamond runs and single-as-sharpest-wave added 2026-11-16 from Gélisse, Benbadis, Crespel & Tatum,
J Neurol 2024 271:3869 ("diamond or lozenge-shaped"; a single's morphology "is identical to the
morphology of the most sharply contoured waveforms in the runs") and the owner's reference records.
Approved by the user 2026-11-16. Longer runs, wave-to-wave variation and the imperfect mirror added
later on 2026-11-16 from the owner's reference records and the learningeeg figure; approved by the
user 2026-11-20.

### IK-016 — 14 & 6 positive bursts are posterior-temporal, ~14/6 Hz, and surface-positive

**Claim.** The 14-and-6-per-second positive burst is a benign variant of light sleep/drowsiness:
brief arciform bursts over the posterior-temporal region with a **~14 Hz** (and a slower ~6 Hz)
comb — the sources differ on the sides: on both sides or on one, the side shifting from burst to
burst and the right more often than the left, 0.5–1 s (eegpedia, the SCORE study), or always both
sides together, 1–2 s (learningeeg); the simulator offers both (Sides, under the toggle) — **positive at the surface** — so, on a negative-up display, they deflect **down** where the
posterior-temporal electrode is the reference input, and invert on a bipolar link where that
electrode is input 2 (compare the montage-dependence of [[IK-008]]). They are a drowsy/light-sleep
finding, absent in relaxed wakefulness. Scope: band, topography, surface polarity, state
gating, and sides and length under each choice; amplitude and burst rate are not asserted. Each
burst is at 14 Hz, at 6 Hz, or a mix of both, and whichever it is, it is the same on every row
it reaches at that moment.

**Observable.** Toggle `14-6-pos`, posterior-temporal electrodes T5/T6. In state `drowsy`, 13.5–
15.5 Hz power at T5/T6 rises above its toggle-off value; in state `awake` the same toggle produces
no change (state-gated). In `reference-contra` the burst renders **downward** at T6-A1 (surface-
positive → down). On `bipolar-ap` link T4-T6, where T6 is input 2, the same burst **inverts** and
deflects upward — the sign is a property of the montage, not of the source. With Sides `shifting`
(the default) 30–70% of bursts are on both sides (currently 0.47), one-sided bursts are on the right
more often than the left (currently 1.31 times), and every burst lasts 0.49–1.01 s; with Sides
`bilateral` every burst is on both sides and lasts 0.99–2.01 s. In `drowsy` over 300 s, bursts at
14 Hz alone, at 6 Hz alone and mixed are each 15–55% (currently 0.39, 0.34 and 0.27), and no
burst's 14:6 balance differs across the rows it is on by more than 0.05 (currently 0.00).

**Mechanism.** *(non-binding)* Conventionally a benign posterior-temporal sleep variant of no
pathological significance; the two combs (~14 and ~6 Hz) are the usual descriptive labels, not
asserted generators. Not asserted — the observable fixes only band, topography, surface polarity,
and state.

**Check.** `validateEngine.ts` — `check('T5/T6 13.5-15.5 Hz power, 14-6-pos on / off (drowsy)',
…)`, `check('T6 13.5-15.5 Hz power, 14-6-pos while awake (state-gated off)', …)`, `check('14-6-pos
renders DOWN at T6-A1, reference-contra (surface-positive)', …)`, and `check('14-6-pos polarity
inverts at T4-T6, bipolar-ap (T6 is input2)', …)`; and since 2026-10-27 `check('14-6-pos share of bursts
on both sides', …)`, `check('14-6-pos one-sided bursts on the right / on the left (eegpedia: R>L)',
…)`, `check('14-6-pos shortest burst (eegpedia, SCORE: 0.5-1 s)', …)`, `check('14-6-pos longest
burst', …)`, `check('14-6-pos, Sides bilateral: share of bursts on both sides (learningeeg:
"bilateral and synchronous")', …)`, `check('14-6-pos, Sides bilateral: shortest burst (learningeeg:
1-2 s)', …)` and `check('14-6-pos, Sides bilateral: longest burst', …)`; and since 2026-11-27 `check('14-6-pos:
share of bursts at 14 Hz alone (learningeeg: "either 14 Hz ... or 6 Hz ... or an admixture")', …)`,
`check('14-6-pos: share of bursts at 6 Hz alone', …)`, `check('14-6-pos: share of bursts mixing
both', …)` and `check('14-6-pos: largest spread of one burst\'s 14:6 balance across the rows it is
on (one frequency on every row at once)', …)`.

**Status.** enforced (automated) · **Source.** Claude, 2026-08-24 — drafted by the assistant at
the user's request and approved in the batch this session; recording behaviour the validation
battery guards. Clinical wording not yet independently confirmed by the user. Sides added
2026-10-27: eegpedia, "Unilateral (R>L) or bilateral asynchronous or synchronous", "Duration:
0.5-1 second"; the SCORE study, "0.5–1 s bursts", "shifting predominance"; learningeeg,
"bilateral and synchronous", "1-2 second bursts" — both pictures are offered, at the user's
request. Approved by the user 2026-10-27. Frequency per burst added 2026-11-27: learningeeg, "come
in frequencies of either 14 Hz (13-17 Hz) or 6 Hz (5-7 Hz), or an admixture of both". "The same on
every row" is a neurology consultant's feedback relayed by the owner (2026-11-25); no source says
it in words, but it agrees with learningeeg's "bilateral and synchronous" and with one generator
per burst. The one-third shares are a design. Approved by the user 2026-11-26.

### IK-041 — RMTD is one frequency, 5–7 Hz, in trains of seconds over the mid-temporal region

**Claim.** Rhythmic mid-temporal theta of drowsiness comes as trains of rhythmic theta at 5–7 Hz,
each train at one frequency that does not change over it, lasting from a couple of seconds to about
ten, maximal over the mid-temporal region with little on the parasagittal chain, on one side or on
both out of step, with stretches of ordinary background between the trains; in drowsiness and
light sleep, and occasionally in relaxed wakefulness. The fixed
frequency is what separates it from a temporal seizure (contrast [[IK-020]]).

**Observable.** Montage `bipolar-ap`, toggle `rmtd`, isolated contribution, state `drowsy`, 240 s.
Every train lies in 4.9–7.1 Hz (currently 5.13–7.00 Hz); no train's cycle length varies by more than 6%
(CV, currently 0.001); trains last 1.9–10.1 s (currently 2.1–9.9 s); the largest parasagittal
row is at most 0.5 of the largest temporal row (currently 0.04). Trains appear in `awake`, `n1`
and `n2` too. Over 600 s a train is on, on either side, for 10–55% of the record (currently
0.38), and the longest stretch with no train is at least 8 s (currently 26.7 s).

**Mechanism.** *(non-binding)* None asserted.

**Check.** `validateEngine.ts` — `check('RMTD lowest train frequency (eegpedia, SCORE: 5-7 Hz)',
…)`, `check('RMTD highest train frequency', …)`, `check('RMTD largest cycle-length CV within a train
(one frequency: "does not change in frequency or form")', …)`, `check('RMTD shortest train
(learningeeg: "a few seconds")', …)`, `check('RMTD longest train (eegpedia: 5-10 s)', …)`,
`check('RMTD largest parasagittal row / largest temporal row (temporal maximum)', …)`, and
`check('RMTD trains in awake (SCORE: drowsiness and light sleep, occasionally awake)', …)` with its
`n1` and `n2` twins; and since 2026-11-27 `check('RMTD share of the record with a train on either
side (intermittent)', …)` and `check('RMTD longest stretch with no train (background between
trains)', …)`.

**Status.** enforced (automated) · **Source.** Claude, 2026-10-27 — eegpedia: "Trains of rhythmic
theta waves 5-7Hz", "Duration 5-10sec", "Located in midtemporal region", "Often unilateral", "May
be bisynchronous, with shifting asymmetry", "Present in relaxed wakefulness and drowsiness", "Does
not change in frequency or form"; SCORE normal variants study (Clin Neurophysiol Pract 2022,
PMC9294211): 5–7 Hz, "mostly seen during drowsiness and light sleep … occasionally … awake",
"maximum is usually mid-temporal but may sometimes spread to the parasagittal", "arch-shaped and
often notched"; IFCN glossary: "4–7 c/s waves whose morphology is frequently notched by faster
waves"; learningeeg: "a few seconds", its runs measured at ~2 s and ~6 Hz. Approved by the user 2026-10-27.
Gaps added 2026-11-27, at the owner's report that RMTD ran continuously (2026-11-25): eegpedia
"Trains"; the 10–30 s between trains has no source. Approved by the user 2026-11-26.

### IK-042 — Small sharp spikes are brief, small, steeply falling, and leave the background alone

**Claim.** Small sharp spikes (benign epileptiform transients of sleep) are temporal spikes under
50 ms and under 50 µV, mono- or diphasic, whose descending limb is steeper than the ascending one;
some are followed by a small slow wave, never a prominent one (the sources disagree on how often:
IFCN "often", eegpedia "occasionally", learningeeg "characteristically lack"); drowsiness and
light sleep only. They are largest over the temporal region but have a broad field reaching the
other leads, and not every one reverses phase on a bipolar montage.

**Observable.** Montage `bipolar-ap`, toggle `bets`, state `drowsy`, isolated contribution over
400 s, each spike on its own side's T3-T5 / T4-T6 row. At least 80% fall faster than they rise
(currently 1.00); 10–45% are diphasic (currently 0.26); 15–60% are followed by a slow
wave (currently 0.32), none larger than 0.2 of its spike (currently 0.065). The largest
on T3-T5 is under 50 µV and under 50 ms at the base (currently 42 µV, 28 ms). On
`reference-car`, at least 60% of channels carry a fifth of the largest or more (currently 1.00),
and the largest channel is temporal (F7, T3, T5 or their right homologues). On `bipolar-ap`,
20–80% of spikes reverse phase at T3/T4 (currently 0.50).

**Mechanism.** *(non-binding)* None asserted.

**Check.** `validateEngine.ts` — `check('BETS share falling faster than they rise ("a steep
descending arm")', …)`, `check('BETS share diphasic (eegpedia: "occasionally diphasic")', …)`,
`check('BETS share followed by a slow wave (IFCN "often", eegpedia "occasionally")', …)`,
`check('BETS largest slow wave / its spike ("not prominent and of low amplitude")', …)`,
`check('BETS T3-T5 base width (site/patterns.ts: <50 ms)', …)`, `check('BETS T3-T5 peak amplitude
(patterns.ts: <50 uV)', …)`;
and since 2026-11-27 `check('BETS field: average-referenced channels carrying a fifth of the largest
or more (owner: across all the leads)', …)`, `check('BETS field: largest average-referenced channel
is temporal (F7, T3, T5 or their right homologues)', …)` and `check('small sharp spikes with a phase
reversal at T3/T4 on the double banana, share (owner: "not necessarily ... each time")', …)`.

**Status.** enforced (automated) · **Source.** Claude, 2026-10-27 — SCORE study: "a mono- or
diphasic spike with a steep descending arm. If present, the following slow wave is not prominent
and of low amplitude", "drowsiness/light sleep (N1, N2)"; eegpedia: "<50 microV … <50 ms",
"Usually monophasic, occasionally diphasic", "Occasionally followed by a slow wave, however do not
disturb the background"; IFCN glossary: "often followed by a small theta wave". The shares are a
design between "often" and "occasionally"; no source gives a figure. Approved by the user 2026-10-27.
Field and phase reversal added 2026-11-27, at the owner's request (2026-11-25: across all the
leads, not always a phase reversal): learningeeg "having a field", "most often in the temporal
chains"; eegpedia "Located temporal uni- or bilateral"; IFCN "in the temporal regions". "Across all
the leads" goes beyond these sources, which say only temporal and a field; it is built as a broad
field that keeps the temporal maximum. The half-and-half split between spikes that reverse at
T3/T4 and spikes that do not, and the 0.55 size of the second kind, are designs. Approved by the
user 2026-11-26.

### IK-043 — The 6 Hz phantom spike-and-wave has two forms: FOLD posterior and small, WHAM anterior and large

**Claim.** 6 Hz spike-and-wave comes in brief bilateral runs in two forms. FOLD (female,
occipital, low-amplitude spike, drowsy) is posterior, its spike under 25 µV and smaller than its
wave, in drowsiness — the benign form. WHAM (waking, high-amplitude spike, anterior, male) is
fronto-central, its spike over 45 µV, and occurs awake as well; eegpedia associates it with
epilepsy. Each run is at its own frequency in 5–7 Hz, and FOLD's slow wave is about the size of
its spike, as tiny as it.

**Observable.** Montage `reference-ipsi`, toggle `6hz-sw`, isolated contribution. With Form WHAM
in `drowsy`, F3-A1 is at least 5 times O1-A1 (currently 470) and its largest deflection is
45–150 µV (currently 72 µV); in `awake` WHAM is drawn. With Form FOLD, O1-A1 is at least
twice F3-A1 (currently 2.56) and nothing is drawn awake. With Form FOLD in `drowsy`, runs lie in
4.8–7.2 Hz (currently 4.95–6.90 Hz), and the spike is about its wave's size at O1 (spike / wave
currently 0.91).

**Mechanism.** *(non-binding)* None asserted.

**Check.** `validateEngine.ts` — `check('6 Hz WHAM F3-A1 / O1-A1 ("anterior")', …)`, `check('6 Hz
FOLD O1-A1 / F3-A1 ("occipital")', …)`, `check('6 Hz WHAM largest deflection on F3-A1 (spike
">45uV")', …)`, `check('6 Hz WHAM drawn awake ("Waking")', …)`, `check('6 Hz FOLD not drawn awake
("Drowsy")', …)`, with the FOLD checks of Step 13 (`check('6hz-sw O1 spike / slow wave (StatPearls:
wave of equal or greater amplitude)', …)`, `check('6hz-sw O1 / Fz (FOLD: posterior maximum)', …)`); and since 2026-11-27 `check('6hz-sw lowest
run frequency (eegpedia: 5-7 Hz)', …)` and `check('6hz-sw highest run frequency', …)`.

**Status.** enforced (automated) · **Source.** Claude, 2026-10-27 — eegpedia: "WHAM: Waking, High
amplitude spike (>45uV), Anterior, Male", "Associated with epilepsy especially when high amplitude
spikes, rate <5-6Hz and persists during deep sleep", "FOLD: Female, Occipital, Low amplitude spike,
Drowsy", "Not associated with epilepsy"; SCORE study: "low-voltage-spikes (<25 µV) of brief duration
(<30 ms)", WHAM's "amplitude is mostly higher over the fronto-central regions"; eegpedia's WHAM
figure, read as a picture (its rows could not be traced through the discharge). Approved by the user 2026-10-27.
Run frequency and FOLD's wave added 2026-11-27, at the owner's report that the 6 Hz phantom was "a
little wrong" (2026-11-25): eegpedia "6Hz (5-7Hz)"; learningeeg "5-7 Hz", "an equally tiny slow
wave". Approved by the user 2026-11-26.

### IK-044 — Breach rhythm is larger, faster activity at the electrode over a skull defect, and stops at its edge

**Claim.** Over a skull defect the EEG is larger than at the homologous electrode — by less than
three times — with its fast activity raised most, giving a spiky appearance with alpha or mu; the
change stops at the margin of the defect, so on a bipolar montage only the rows sharing the
electrode over it change. It is a sign of the bone, not of the brain, and does not touch
extracranial artifacts such as muscle.

**Observable.** State `awake`, toggle `breach`, Site C4 (default), 60 s, three subjects. C4-AVG is
1.5–3 times C3-AVG peak to peak (median currently 2.06); on `bipolar-ap` F4-C4 and C4-P4 are at
least 1.3 times what they are without the defect (smallest currently 1.43) and no other row
changes at all; against the ear (C4-A2) the beta gain is 2.6–3.05 (currently 2.66), and both the
beta and the alpha gain exceed the delta gain (currently 1.45 and 1.58 times). With Site F8,
F8-AVG is 1.5–3 times F7-AVG (currently 2.36). With Site F8 and muscle on, the muscle on
F8-T4 is unchanged.

**Mechanism.** *(non-binding)* The skull attenuates and spatially smears the cortical field, fast
and focal activity most; a defect removes that filter locally. Not asserted.

**Check.** `validateEngine.ts` — `check('breach C4-AVG / C3-AVG peak to peak, median of 3 subjects
(AES >=1.5; IFCN <3)', …)`, `check('breach F4-C4 and C4-P4 against the same subject without it,
smallest', …)`, `check('breach: largest change on any row not sharing C4 (abrupt margin)', …)`,
`check('breach C4-A2 beta gain (13-30 Hz), median (IFCN: "less than 3")', …)`, `check('breach C4-A2
beta gain / delta gain, median', …)`, `check('breach C4-A2 alpha gain / delta gain,
median', …)`, `check('breach at F8: muscle on F8-T4 changed by the defect', …)`,
`check('breach at F8: F8-AVG / F7-AVG peak to peak (AES >=1.5; IFCN <3)', …)`.

**Status.** enforced (automated) · **Source.** Claude, 2026-10-27 — IFCN glossary: "of increased
amplitude when compared to homologous areas on the opposite side of the head (usually by a factor of
less than 3)", "fast activity with a spiky appearance along with alpha and/or mu rhythms, due to lack
of attenuation and distortion by the skull"; eegpedia: "Mostly in beta range", "Spiky and sharp",
"Abruptly diminish beyond the margins of the defect", "Better identified with bipolar montage", and
its right central figure (F4-C4 1.8x, C4-P4 2.9x their twins, measured); SCORE study: "focal,
asymmetric high amplitude beta activity"; EEG Atlas online: "increased amplitude of high and low
frequencies"; an AES abstract on 117 EEGs over defects scoring amplitude "≥50% greater than the
contralateral homologous site" (89%), beta (60%), sharp morphology (72%). Approved by the user 2026-10-27.

### IK-045 — Posterior slow waves of youth are isolated waves within the alpha rhythm; fused with a sharp wave they mimic spike-and-wave

**Claim.** Posterior slow waves of youth are isolated slow waves intermixed with the posterior
dominant rhythm, of high amplitude, occipital, awake with the eyes closed. A slow-fused transient is
one of them preceded by a sharply contoured wave of the posterior rhythm, which together look like
a spike-and-slow-wave; on the same record the sharp wave and the slow wave also occur apart, which
is how it is told from an epileptiform discharge.

**Observable.** Montage `reference-car`, state `awake`. With `pswy` (180 s), every event is a single
wave (currently 1.00 of events) and the largest is 0.7–2 times the background's peak to peak at
O1-AVG (currently 1.03). With `slow-fused` (300 s), 25–55% of events are fused pairs
(currently 0.42), 15–50% a slow wave alone (currently 0.31) and 15–50% a sharp wave alone
(currently 0.28); in at least 90% of fused pairs the sharp wave comes first and both render up
(currently 1.00).

**Mechanism.** *(non-binding)* None asserted.

**Check.** `validateEngine.ts` — `check('PSWY O1-AVG largest wave / the alpha background peak to
peak ("rather high amplitude")', …)`, `check('PSWY events that are one isolated wave (arrow, no
box)', …)`, `check('slow-fused: share of events that are a fused pair', …)`, `check('slow-fused:
share that are a slow wave alone (SCORE: "dissociated from each other")', …)`, `check('slow-fused:
share that are a sharp transient alone', …)`, `check('slow-fused: fused pairs with the sharp wave
first and both UP', …)`.

**Status.** enforced (automated) · **Source.** Claude, 2026-10-27 — IFCN glossary: posterior slow
waves of youth, "Isolated slow waves intermixed with the posterior dominant rhythm in young people
(typically 4–25 years of age)"; slow-fused transient, "A sharply contoured component of the normal
posterior dominant rhythm precedes a posterior slow wave of youth, giving the false impression of a
spike-and-slow-wave"; learningeeg (Pediatric): "rather high amplitude, spike-like waveforms that
exist within the PDR and similarly attenuate with eye opening"; SCORE study: "Browsing the entire
recording the two phenomena … are usually observed several times, dissociated from each other". The
shares, the size and the waves' surface-negative polarity are a design; no source gives them. Approved by the user 2026-10-27.

### IK-071 — Lambda waves are sharp, diphasic occipital waves, several a second while the eyes scan

**Claim.** Lambda waves are sharply contoured, "sail-like" diphasic transients over both occipital
regions, seen awake with the eyes open during visual scanning. The main component is
surface-positive and is followed by a smaller negative one. They are generally under 50 µV. While
scanning continues they recur several times a second, at irregular intervals.

**Observable.** State `awake`, toggles `lambda` and `eyes-open`, isolated contribution over 120 s.
On `bipolar-ap` they sit on P3-O1, T5-O1, P4-O2 and T6-O2, main wave **up** (O1/O2 are input 2);
on `reference-car` it points **down** at O1-AVG ([[IK-008]]). On T5-O1, medians: width at half
height 36–72 ms (currently 48); opposite phase 0.42–0.82 of the peak (currently 0.67); peak to
trough 27–72 ms (currently 56); interval 217–344 ms (currently 276). On O1-AVG, median peak to
trough 20–50 µV (currently 37). C3-P3 carries at most 0.35 of P3-O1 (currently 0.19). Closing the
eyes switches them off.

**Mechanism.** *(non-binding)* Time-locked to saccades; plausibly a visual evoked response to the
new image after each one.

**Check.** `validateEngine.ts` — `check('lambda width at half height, median (LEARNINGEEG figure:
54 ms)', …)`, `check('lambda opposite phase after the peak / the peak, median (IFCN "diphasic";
LEARNINGEEG figure: 0.65)', …)`, `check('lambda peak to trough, median (LEARNINGEEG figure: 45
ms)', …)`, `check('lambda interval within a run, median (LEARNINGEEG figure: 262 ms)', …)`,
`check('lambda O1-AVG peak to trough, median (IFCN: "generally below 50 uV")', …)`,
`check('lambda field C3-P3 / P3-O1 (LEARNINGEEG: "very occipitally focused"; measured 0.51 before
the fix)', …)`, `check('toggle rules: closing the eyes switches Lambda off', …)`.

**Status.** enforced (automated) · **Source.** Claude, 2026-12-23 — IFCN glossary: "Diphasic sharp
transient", "The main component is positive relative to other areas", "Time-locked to saccadic eye
movements", "generally below 50 µV"; learningeeg (Normal Variants): "bilateral, symmetric sharply
contoured positive occipital waves with a sail-like appearance". Widths, phase ratio and intervals
are from 39 waves traced on learningeeg's one lambda figure, which has no µV calibration. The
3–5 s runs, the pauses between them and the 20 µV floor are designs; no source gives them.
Approved by the user 2026-12-23.

## 6. Interictal epileptiform activity

Spikes, sharp waves, and spike-wave complexes: duration criteria, morphology, after-going slow
wave, field distribution, and state-dependence.

### IK-012 — Spike vs sharp wave is duration; "-and-slow-wave" is the after-going slow wave

**Claim.** An epileptiform **spike** is a pointed transient roughly **20-70 ms** wide at its base;
a **sharp wave** is the same pointed shape but broader, roughly **70-200 ms**. Duration is the
only thing that separates the two. Either becomes a **spike-and-slow-wave** or
**sharp-and-slow-wave** complex only when it is followed by an after-going slow wave; a bare spike
or sharp wave has no such slow wave. So there are four distinct morphologies, told apart by two
independent axes — base width (spike vs sharp) and presence of the after-going slow wave (bare vs
complex.)

The slow wave has **the polarity of the transient it follows**. A surface-negative spike is
followed by a surface-negative slow wave, so on a referential montage both point up.

**Observable.** Montage `bipolar-ap` or `reference-car`, state `awake`, at the left-temporal (T3)
focus, one toggle at a time: `ied-spike`, `ied-sharp`, `ied-spike-wave`, `ied-sharp-wave`. The
surface-negative sharp component of `ied-spike` is about 20-70 ms wide at 10% of its peak; that of
`ied-sharp` is about 70-200 ms and visibly broader. `ied-spike` and `ied-sharp` are followed by no
slow wave; `ied-spike-wave` and `ied-sharp-wave` are each followed by an after-going slow wave
**of the same polarity** — surface-negative, pointing up at T3 as the sharp component does — a
slow lobe roughly 0.3-0.8× the sharp component's amplitude (currently 0.646 and
0.725), peaking 0.12 s after a spike and 0.16 s after a sharp wave and over within about a
quarter of a second. On `bipolar-ap` T3-T5, where T3 is input 1, spike and slow wave
likewise deflect the same way. The same holds for the wave of a rhythmic run: 110 ms after a
spike of `3hz-gsw` the trace at Fz is on the spike's side of the baseline, and on Fz-Cz the slow
wave peaks 100 ms after its spike, the same way up. Base width, presence/absence of the slow wave
and its polarity are asserted; absolute amplitude, discharge rate, and the localised phase
reversal (a separate teaching axis, see the `focal-spikes-*` foci) are not.

**Mechanism.** *(non-binding)* Conventionally the spike/sharp width reflects how synchronously and
over how large a cortical patch the paroxysmal depolarising shift discharges, and the after-going
slow wave reflects the following prolonged hyperpolarisation that terminates it. Not asserted here;
the entry is about what the display shows, not why.

**Check.** `validateEngine.ts` — `check('ied-spike base width (IK-012: spike 20-70 ms)', …)`,
`check('ied-sharp base width (IK-012: sharp wave 70-200 ms)', …)`, `check('ied-sharp broader than
ied-spike (IK-012: duration separates them)', …)`, `check('ied-spike has no after-going slow wave
(IK-012)', …)`, `check('ied-sharp has no after-going slow wave (IK-012)', …)`, `check('ied-spike-wave
carries an after-going slow wave (IK-012)', …)`, and `check('ied-sharp-wave carries an after-going
slow wave (IK-012)', …)`. Each isolates the toggle's contribution at T3 by subtracting a same-seed
run with it off, measures the sharp lobe's base width at 10% of peak and the slow lobe as a
fraction of that peak, and asserts on that — the same observation space as the claim. For the
polarity: `check('ied-spike-wave: the after-going slow wave has the polarity of its spike (-1;
IK-012)', …)`, `check('ied-sharp-wave: the after-going slow wave has the polarity of its sharp
wave (-1; IK-012)', …)`, their display-space counterparts `check('ied-spike-wave T3-T5: the slow
wave deflects the same way as its spike (-1; IK-012)', …)` and `check('ied-sharp-wave T3-T5: the
slow wave deflects the same way as its sharp wave (-1; IK-012)', …)`, and for a rhythmic run
`check('3 Hz gen. spike-wave Fz: the wave after the spike renders UP too (-1; IK-012)', …)` and
`check('3hz-gsw Fz-Cz: spike and slow wave deflect the same way, both up …', …)`.

**Corrected 2026-10-13 — the slow wave's polarity was backwards.** From 2026-08-18 this entry said
the after-going slow wave was surface-**positive**, and the engine drew it so: a spike up, then a
long sag down. Two sources say otherwise. The IFCN glossary (Kane et al. 2017), under *Sharp wave*:
the main component "is generally negative relative to other areas, and may be followed by slow wave
of the same polarity". learningeeg's *Montages* chapter, of a referential figure: "this upward
going spike and wave at F3 is a negative F3 maximal discharge". The disagreement was found in the
2026-10-12 alignment audit and left standing because the code and this entry agreed with each
other; that agreement was one error written down twice, not evidence. Changed with the entry, in
`morphology.ts` and its callers: the isolated complexes (`focal-spikes-*`, the two `ied-*-wave`,
hypsarrhythmia's spikes), the rhythmic runs (`3hz-gsw`, `absence-ictal`, the clonic phase of
`gtc-ictal`, `polyspike-wave`), `lpeds` and `6hz-sw`. A rhythmic complex is now a trough, the
spike rising out of it, and the slow wave, swinging about the baseline as an AC-coupled record
does — which also removed most of the discharge's net offset, the thing [[IK-017]] has to
discount after an absence. `gpeds` keeps its small positive second phase: that is the second half
of a diphasic sharp wave, not an after-going slow wave.

**Timing corrected the same day.** The isolated slow wave peaked 0.4 s after its spike and lasted
about 0.7 s, figures with no source. learningeeg's *Epileptiform* chapter shows one discharge with
its after-going slow wave boxed: the box, spike and wave together, is 0.345 s wide against the
figure's 1 s grid, and inside it the wave follows the spike at once. Where the wave peaks was read
twice and the readings differ — 0.09 s after the spike by eye, 0.16 s by a pixel trace of the F8-T4
row — so the engine puts it at 0.12 s with a 0.24 s base, which is a middle value and not a
measurement; the IFCN glossary asks of a slow wave only that it be longer than 1/8 s. The spike of
the `focal-spikes-*` foci was 94 ms at its base, a sharp wave by this entry's own rule, and is now
60 ms. Still without a source: the 0.3–0.8 size, beyond learningeeg's remark that the slow wave
"may be higher amplitude than the preceding sharp or spike".

**Status.** enforced (automated) · **Source.** Claude, 2026-08-18 — proposed by the assistant and
approved by the user that session. Polarity corrected 2026-10-13 from the IFCN glossary and
learningeeg, at the user's direction ("IK are not above mistakes, do research to fix them").

## 7. Ictal patterns

Electrographic seizure evolution — onset, buildup, spread, offset, post-ictal state — for
absence, focal, and generalized tonic-clonic seizures.

### IK-005 — A lateral focal onset stays on its own chain; the other side comes later

**Claim.** At the onset of a focal seizure arising laterally, the discharge appears on the
bipolar chain over the involved side and is at most marginal on the mirror chain. Contralateral
involvement, when it occurs, appears **later in the event**, not at onset — it is evolution in
time, not the instantaneous outward decay of [[IK-003]].

**Scope.** Lateral sources — temporal, and by extension the lateral frontal chain. The entry does
**not** claim that a field stops at the midline, and does **not** extend to midline or
parasagittal sources.

**Observable.** Montage `bipolar-ap`, state `awake`, toggle `focal-temporal-ictal`, onset side
left. In the first seconds of the event, T3 carries at least 2× the 3.5–6 Hz power of T4
(currently 78×). Later in the same event, T4's 3.5–6 Hz power is at least 2× its own onset value
(currently 26×). Setting the onset side to right mirrors both. The entry asserts the ordering —
ipsilateral first, contralateral later — not the ratios.

**Mechanism.** *(non-binding)* Candidate: distance decay alone. A temporal generator is far
enough from the opposite temporal chain that a smoothly falling field is already small there,
without any barrier being invoked.

The proposition that the field stops at the midline *because the brain is divided into two
hemispheres* is explicitly **not** asserted and is not what the simulator models: the forward
model's falloff is a function of inter-electrode distance only and contains no hemisphere term,
and clinically the midline is crossed routinely — bifrontal discharges arise from unilateral
generators by volume conduction, and parasagittal lesions project to the opposite hemisphere. The
correct reading of the observable is *"a lateral source is far from the other side"*, not
*"a source cannot cross the midline"*. Contralateral appearance in this engine is separately
timed propagation, not field spread.

**Check.** `validateEngine.ts` — `check('T3 / T4 theta, focal-temporal early (onset
lateralised)', …)` and `check('T4 theta late / early (contralateral spread appears)', …)`, plus
their right-onset mirrors.

**Status.** enforced (automated) · **Source.** user, 2026-08-14 — observation accepted; the
mechanism as originally stated is corrected above and not asserted.

### IK-017 — Absence returns instantly to baseline: no post-ictal slowing

**Claim.** A typical absence seizure **stops dead** at offset — the 3 Hz spike-wave discharge ends
abruptly and the background resumes at once, with **no post-ictal slowing** and no decrescendo.
That instant recovery is itself diagnostic: it separates absence from focal and generalised
tonic-clonic seizures, which **do** leave post-ictal attenuation/slowing ([[IK-019]]). Scope:
the offset transition — this entry asserts that nothing oscillatory outlives the discharge, not
the discharge's own morphology ([[IK-018]]).

**Observable.** Montage `reference-car`, state `awake`, toggle `absence-ictal`, at Fz-AVG.
Isolating the discharge's own contribution (same-seed run with the toggle off, subtracted) and
reading the 2.6 s window just past the first discharge's offset, the **oscillatory** 1–2.5 Hz band
power is essentially nil (currently 0.003 µV², bounded below 2). A prior port added a ~2 s fading
0.8–2.1 Hz delta burst after each discharge; that oscillatory tail would drive this band well above
the bound (it measured ≥3.6 µV² with the fade present) and is a clinical error — real absence has
no such tail. **Not** counted against this claim: the smooth *monotonic* baseline-recovery decay
left by the amplifier high-pass after the discharge's net-DC offset — that is a universal display-
chain artifact, not post-ictal slowing, and the Welch estimate rejects it as per-segment DC.

**Mechanism.** *(non-binding)* Conventionally, the thalamocortical 3 Hz oscillation of absence
terminates synchronously without the sustained cortical depression that follows a convulsive
seizure, so the record normalises immediately. Not asserted — the observable fixes only that no
oscillatory delta survives offset.

**Check.** `validateEngine.ts` — `check('absence has NO post-ictal oscillatory delta (instant
recovery, IK-017)', …)`, which bounds isolated 1–2.5 Hz band power in the post-offset window below
2 µV².

**Status.** enforced (automated) · **Source.** Claude, 2026-08-24 — the fade was removed and this
check added this session, at the user's request. Clinical wording not yet independently confirmed
by the user.

### IK-018 — Typical absence is a ~3 Hz generalised, frontally-maximal spike-wave discharge

**Claim.** A typical absence discharge is **generalised** 3 Hz spike-and-slow-wave: bilateral and
synchronous, present across the head, but **frontally maximal**. The rate is about 3 Hz. It may begin a little faster, up to about 4 Hz in
the first second or two, then slow towards about 2.5 Hz as the discharge ends, while the spike
component becomes less prominent. Amplitude is typically high (about 200–300 µV). The
established rate, about 3 Hz (range 2.5–4 Hz), is what separates typical absence from the
≤2.5 Hz slow spike-wave of the epileptic encephalopathies. Scope: the discharge itself (rate, generalised distribution, frontal maximum) —
its abrupt offset is [[IK-017]].

**Observable.** State `awake`, toggle `absence-ictal`. Over the discharge, the Fz-AVG spike-wave
peak frequency lands in 2.5–3.5 Hz (currently 2.93; a rate does not depend on the montage). The
field is **generalised**: on `bipolar-ap` the smallest row of the double banana carries at least a
quarter of the largest (currently 0.38; learningeeg's two generalised spike-wave figures read 0.27
and 0.35), and O1 still carries real 2.5–3.5 Hz power. It is **frontally predominant**, read on
`reference-ipsi`: Fz-A1 carries at least 2.25× the 2.5–3.5 Hz power of O1-A1 (currently 7.79).
ACNS 2021 §C.1.a calls a generalised pattern frontally predominant from a 50% voltage excess,
which is 2.25× in power. Only rate, the generalised reach, and the frontal predominance are
asserted. The generator drifts from 3.2 to about 2.5 Hz over the discharge (`ictal.ts`), but
neither that drift nor the fading of the spike component is checked, and the spikes do not
fade.

**Mechanism.** *(non-binding)* Conventionally a thalamocortical generalised oscillation with a
frontal-predominant scalp projection. Not asserted — the observable fixes rate and topography, not
the generator.

**Check.** `validateEngine.ts` — `check('absence Fz-AVG discharge peak frequency (typical: 2.5-3.5
Hz, not atypical)', …)`, `check('absence O1-AVG carries real 2.5-3.5 Hz power (generalised field
reaches occiput)', …)`, `check('absence Fz-A1 / O1-A1 2.5-3.5 Hz power, reference-ipsi (ACNS:
frontally predominant from 2.25)', …)`, and `check('absence-ictal smallest / largest row of the
double banana (LEARNINGEEG figures: 0.27, 0.35)', …)`.

**Corrected 2026-10-13 — the frontal predominance was being read on the wrong montage.** The
Observable asserted that "frontal predominance survives the common-average reference". For a
genuinely generalised discharge it does not, and should not be expected to: the average of a
generalised discharge is the discharge, so subtracting it hands the quietest electrodes an inverted
copy about as large as what is left at the loudest. The check passed only while the source was a
single patch under Fz — a frontal-midline focus too small to move the average, which is the defect
the 2026-10-12 audit found on the page (the discharge on Fz-Cz, a tenth of it on the temporal
chains). Once the field was made generalised the same ratio read 0.96. ACNS 2021 §C.1.a names the
montages on which predominance is judged; the ipsilateral ear is the one used here.

**Status.** enforced (automated) · **Source.** Claude, 2026-08-24 — drafted by the assistant at
the user's request and approved in the batch this session; recording behaviour the validation
battery guards. Rate and evolution updated 2026-12-21 from the 2025 ILAE seminar
(Alcala-Zermeno et al., Epileptic Disord 2025;27:803–866, §4.3.1, Figure 29, Table 4), approved
by the user 2026-12-21.

### IK-019 — A generalised tonic-clonic seizure evolves: recruiting → clonic slowing → post-ictal suppression

**Claim.** A GTC seizure is defined by its **evolution in time**, and that evolution is what the
display must show: (1) a **recruiting** low-voltage fast (beta-range) rhythm as the seizure
generalises; (2) a **clonic** phase of rhythmic spike-wave that **slows** as the jerks space out
(≈3 Hz down toward 1.5 Hz); and (3) **post-ictal suppression** — the background is *attenuated*,
not instantly normal (contrast absence, [[IK-017]]). A static rhythm at a fixed frequency is not a
GTC. Scope: the ordered frequency/amplitude evolution; absolute durations are not asserted.

**Observable.** State `awake`, toggle `gtc-ictal`. Timing and suppression are read at Fz-AVG
(`reference-car`): the isolated recruiting contribution peaks in the beta range (~17 Hz) and is
on the page from the first second of the seizure; the clonic phase's peak frequency is higher
early than late (organised slowing toward ~1.5 Hz); and after the clonic phase the display-space
amplitude collapses relative to it — post-ictal suppression, visible as attenuation rather than
silence. The generalised reach is read on `reference-ipsi`, at Cz-A1, where the clonic discharge
is several times the pre-ictal trace (currently 8.27×), and on `bipolar-ap`, where the smallest row
carries at least a quarter of the largest (currently 0.38). Only the ordering (fast → slowing
spike-wave → suppression) and the generalised reach are asserted.

With the seizure's **muscle** option on — the app's default — the record carries what a real one
does. Muscle artifact overlies the whole tonic phase, on T3-T5 at least as large as the fast rhythm
under it, on most rows of the page and least at the vertex; in the clonic phase it comes as one
burst with each jerk, the muscle let go between bursts, at the discharge's own slowing rate; and
after the seizure there is none. Every clause above is read with the option off, where the
discharge stands alone.

**Mechanism.** *(non-binding)* Conventionally the recruiting rhythm is the electrographic
correlate of tonic stiffening, the slowing clonic spike-wave of the jerks spacing out, and the
suppression of post-ictal cortical depression. Not asserted — the observable fixes only the phase
sequence.

**Check.** `validateEngine.ts` — `check('GTC Fz-AVG recruiting contribution peak frequency (beta-
range, ~17 Hz)', …)`, `check('GTC Fz-AVG clonic peak frequency, early / late (organised slowing)',
…)`, `check('GTC Cz-A1 clonic / pre-ictal p2p, reference-ipsi (generalised field reaches Cz)',
…)`, `check('gtc-ictal smallest / largest row of the double banana (LEARNINGEEG figures: 0.27,
0.35)', …)`, and `check('GTC Fz-AVG post-ictal / clonic p2p (display-space suppression)', …)`,
with their supporting per-window peak-frequency and p2p checks. For the muscle:
`check('GTC muscle / seizure rhythm RMS on T3-T5, tonic phase …', …)`, `check('GTC muscle: rows
carrying at least a quarter of the largest row, tonic phase, of 18 …', …)`, `check('GTC muscle on
Cz-Pz / on T3-T5, tonic phase …', …)`, `check('GTC muscle: share of the clonic phase with the
muscle let go …', …)`, `check('GTC muscle bursts per second, early clonic …', …)`, `check('GTC
muscle bursts per second, late clonic …', …)` and `check('GTC muscle RMS on T3-T5 after the seizure
(flaccid: none)', …)`. Each reads the difference between the same seizure with its muscle and
without, so that only the muscle is measured.

**Added 2026-10-13 — the muscle.** The seizure had none. learningeeg's *Seizures* chapter makes it
the mark of the tonic phase — "an initial period of continuous, tonic motor activity that clinically
appears as stiffening and on EEG appears as significant and usually diffuse myogenic artifact" —
and of the clonic: "intermittent bursts of spike / polyspike and slow waves, with each spike burst
corresponding to the clonic jerks". It is built from the four muscle sources the Muscle toggle
uses, on the seizure's own timeline, and offered as an option under the toggle because it buries
the rhythm this entry is about: on in the app, off for anything that measures the discharge. Its
size (35 µV RMS at each muscle, the figure a chew uses) has no source.

**Corrected 2026-10-13.** The generalised-reach clause was read at Cz-AVG, on the common average,
which nearly nulls Cz for a generalised field (see the note under [[IK-018]] and [[IK-029]]'s
montage caveat): it measured 1.5× where the ear reference reads many times that. The history in
the Status line below — a source "re-anchored across Fz and Cz" — is superseded: since 2026-10-12
the seizure is a generalised, frontally predominant field (`fields.ts`), on every chain. A timing
audit on 2026-10-13 found the recruiting rhythm grew from nothing and reached 10 µV on no row
until 3.2 s into its 4 s, so the seizure had no onset a reader could point to; it now begins at a
third of its size. The phases were also compressed: a 4 s fast phase, 14 s of clonic activity and then 17 s of a
fading delta "decrescendo" that no source describes. Later the same day the seizure was given
about its real length — 10 s tonic, 45 s clonic, 35 s of suppression, 30 s of recovery — against
10.5 ± 3.6 s, 49 ± 27 s and 39 ± 24 s for the first three in an adult video-EEG series
(PMC3799796; read from search excerpts, the page itself could not be opened). Recovery, about two
minutes in that series, is the one phase still shortened. Durations stay outside what this entry
asserts.

**Status.** enforced (automated) · **Source.** Claude, 2026-08-24 — drafted by the assistant at
the user's request and approved in the batch this session; recording behaviour the validation
battery guards. Clinical wording not yet independently confirmed by the user. The
generalised-reach clause was briefly `violated` on 2026-09-01 at 1.457 against a 1.5 floor, and
resolved the same day. Widening the source could not fix it — 0.7 → 0.95 gained 0.17 on the Cz
ratio and 0.95 → 1.10 a further 0.007, because Cz/Fz asymptotes as the field broadens — which was
the clue that the problem was the anchor, not the width: the source sat on Fz alone, and a
generalised seizure is by definition not a focal frontal event. Re-anchoring it across Fz **and**
Cz took the ratio to **3.782**, and is the more faithful geometry besides.

### IK-020 — A focal seizure evolves in frequency over its course; it is not a fixed rhythm

**Claim.** A focal electrographic seizure **evolves in frequency** across the event rather than
holding one rate; this evolution, not any one frequency, marks it as ictal. The simulator's two
focal toggles each show **one common onset pattern**: the temporal toggle's power moves from a
higher band at onset to a lower one later, and the frontal toggle starts as low-voltage fast
activity and slows. **These are examples, not lobe signatures.** No onset morphology is specific
to a lobe: repetitive spiking, evolving rhythmic activity, low-voltage fast activity and
electrodecrement can each arise from temporal or extratemporal cortex. The pattern may reflect
the underlying pathology more than the lobe. Scope: the fact of directional frequency evolution
on the involved chain; contralateral timing is [[IK-005]].

**Observable.** Montage `reference-car`, state `awake`. Toggle `focal-temporal-ictal`: at T3-AVG
the high/low band ratio (4.8–8 vs 2.5–4 Hz) sits high near onset (power near 6 Hz) and shifts low
later (toward 3.5 Hz), so onset/late band-ratio differs — an evolution, not a static rhythm.
Toggle `focal-frontal-ictal`: F3-AVG's peak frequency is high at onset (low-voltage fast, ~18 Hz)
and evolves down toward ~3 Hz late, so onset/late peak-frequency falls. Only the direction and the
fact of change are asserted, not the exact bands.

**Mechanism.** *(non-binding)* Conventionally a seizure recruits progressively larger, less
synchronous cortical territory, lowering the dominant rhythm as it evolves. Not asserted — the
observable fixes only that the frequency moves and in which direction.

**Check.** `validateEngine.ts` — `check('focal-temporal T3-AVG onset / late band-ratio (evolution,
not a static rhythm)', …)` with its onset and late band-ratio checks, and `check('focal-frontal
F3-AVG onset / late peak frequency (evolves DOWN, the FLE hallmark)', …)` with its onset and late
peak-frequency checks.

**Status.** enforced (automated) · **Source.** Claude, 2026-08-24 — drafted by the assistant at
the user's request and approved in the batch this session; recording behaviour the validation
battery guards. Corrected 2026-12-21 by the owner: no onset morphology is lobe-specific
(the 2025 ILAE seminar agrees, Table 5 and §4.4.2); the "frontal-lobe-epilepsy hallmark"
wording is withdrawn. Checks unchanged. Approved by the user 2026-12-21.

### IK-064 — A seizure is a clear change from the background that evolves; no single frequency or shape defines it

**Claim.** An electrographic seizure is recognised by (1) a clear change from the preceding
background in morphology and frequency, followed by (2) spatiotemporal evolution: change in
amplitude, frequency and/or morphology over time, and spread of the field to neighbouring and
later more distant electrodes. Onset and offset may each be abrupt or gradual, in focal and in
generalised seizures alike. A typical absence starts and stops abruptly (IK-017, IK-018), and
it is ictal with little spatial evolution; a gradual onset or offset of an absence points to
an atypical absence. The pattern is called ictal only once artifact (movement, muscle,
electrode; IK-059, IK-054, IK-063) and benign rhythmic variants (e.g. RMTD, IK-041) have been
excluded: those may change suddenly but do not evolve. No particular onset frequency or
morphology defines a seizure. The onset pattern varies with the region of onset and with the
underlying pathology (e.g. hippocampal sclerosis, focal cortical dysplasia, tumour).

Duration: the ACNS criterion applies. A pattern with definite evolution lasting 10 s or more
is an electrographic seizure. A rhythmic pattern that changes in morphology and frequency and
evolves in space and time but lasts **less than 10 s** is not dismissed. It is checked
clinically, in particular by asking the patient about an aura, because a time-locked clinical
correlate makes it a seizure whatever its duration.

Frequency evolution of the two focal toggles is IK-020; ipsilateral-before-contralateral timing
is IK-005.

**Observable.** `bipolar-ap`, state `awake`, toggles `focal-temporal-ictal` and
`focal-frontal-ictal` in turn. For each, the involved chain's rows differ in morphology and
frequency from the same rows in the preceding background, and over the event the activity
changes in amplitude and frequency and spreads beyond the onset rows. The two toggles start
with visibly different onset patterns (region dependence). Toggle `absence-ictal` starts and
stops abruptly. Pathology dependence, gradual onsets, atypical absence and sub-10 s events are
not modelled. Falsified by an onset indistinguishable from the background, or a focal discharge
that holds one amplitude, frequency and field throughout. Not checked by running it.

**Mechanism.** *(non-binding)* Recruitment of progressively more cortex, and changing synchrony
within it, are the usual explanations for evolution. Differences in onset pattern have been
linked to the pathology and to the depth of the generator. Not asserted.

**Check.** — (IK-020 and IK-005 guard frequency evolution and spread timing of the existing
focal toggles, and IK-017 the abrupt absence offset; nothing yet checks a contrast between
onset and background.)

**Status.** unverified in code · **Source.** user (SKS), 2026-12-14; slides 1–2 of the owner's
EEG deck (left PHR and left occipital onsets, which start with different patterns). Owner's
additions 2026-12-14: onset and offset may be abrupt or gradual in focal and generalised
seizures; gradual absence onset or offset indicates atypical absence; the ACNS 10 s criterion
holds, and shorter evolving rhythmic patterns are checked clinically for an aura. Approved by
the user 2026-12-14.

## 8. Non-epileptiform abnormalities

Focal and generalized slowing, FIRDA, triphasic waves, PLEDs/GPEDs, burst-suppression,
electrocerebral inactivity, and what each implies clinically.

### IK-021 — Triphasic waves are anterior-predominant with an anterior→posterior time lag

**Claim.** Triphasic waves show a **three-phase** morphology (the tall middle phase surface-
positive, so it renders **down** on a negative-up display — see [[IK-008]]), each successive phase
slightly longer than the one before. They are **generalised** — on every chain — and
**anterior-predominant** in amplitude, repeat at about **1–2 per second**, and carry a
characteristic **anterior-to-posterior time lag**: the frontal channels lead, and the posterior
channels reproduce the same waveform later, by **more than 100 ms** from the first row of a
longitudinal chain to the last. That lag and the anterior amplitude maximum together distinguish
triphasics from a synchronous generalised discharge. Scope: morphology, distribution, the
amplitude gradient, the rate and the AP lag; this entry does not assert an aetiology.

**Observable.** Toggle `triphasic`, state `awake`. On `bipolar-ap`, Fp1-F3 **leads** P3-O1 by
0.1–0.2 s (currently 0.124 s) — the lag from the first row of the chain to the last, which is how
ACNS defines it. On `reference-ipsi` (ear reference, avoiding common-average self-subtraction)
Fz-A1 leads Pz-A1 and O1-A1 by a positive lag (currently 0.052 and 0.068 s) with a real, positive
lagged correlation; those lags are shorter than the chain's because the ear itself carries some
of the anterior field. Fp1-A1's peak-to-peak is at least 1.5× O1-A1's (currently 2.31). The waves
are on every row of the double banana — the median row is at least 0.3 of the largest (currently
0.47) — and repeat at 1–3 per second (currently 1.14). Only the lead direction, a chain lag
over 100 ms, the anterior amplitude maximum, the generalised distribution and the rate are
asserted.

**Mechanism.** *(non-binding)* Conventionally attributed to a fronto-central generator whose field
propagates postero-temporally, and clinically associated with metabolic/toxic encephalopathy — but
neither the generator nor the aetiology is asserted here. The observable fixes only the amplitude
gradient and the lag.

**Check.** `validateEngine.ts` — `check('triphasic Fp1-F3 leads P3-O1, bipolar-ap (ACNS: an A-P
lag is > 100 ms)', …)`, `check('triphasic Fz-A1 leads Pz-A1 (positive lag = posterior follows
anterior)', …)`, `check('triphasic Fz-A1 leads O1-A1 …', …)`, their two lagged-correlation checks,
`check('triphasic Fp1-A1 p2p / O1-A1 p2p, reference-ipsi (ACNS: frontally predominant from 1.5)',
…)`, `check('triphasic median / largest row of the double banana …', …)`, and `check('triphasic
repetition rate (LEARNINGEEG: 1-3 Hz)', …)`.

**Corrected 2026-10-13 — "a small positive lag (~8–200 ms)" was not a lag.** ACNS 2021 §C.4.c: an
anterior-posterior lag is "a consistent measurable delay of >100 ms from the most anterior to the
most posterior derivation in which it is seen". This entry accepted anything from 8 ms, and the
engine supplied 60 ms between its two halves (36 ms measured on the chain) — by the definition,
no lag at all. Worse, the posterior half fell a further 0.11 s behind on every complex, so the
lagged correlations sat on their floors (0.19 and 0.13). Both were fixed on 2026-10-12; the entry
is brought into line here. Added from the same sources: that the waves are generalised
(learningeeg: "most often generalized") rather than a frontal-midline focus, and their rate (IFCN
glossary: "about 1 to 2 per second"; learningeeg: 1–3 Hz), where the engine had run at 0.65 per
second. The amplitude clause moved from Fz to the frontal pole, where the field is largest.

**Status.** enforced (automated) · **Source.** Claude, 2026-08-24 — drafted by the assistant at
the user's request and approved in the batch this session; recording behaviour the validation
battery guards. Clinical wording not yet independently confirmed by the user.

### IK-022 — FIRDA is frontally-maximal, ~1.5–3 Hz, and rhythmic

**Claim.** Frontal intermittent rhythmic delta activity (FIRDA) — in current ACNS terms,
**generalized rhythmic delta activity (GRDA) with frontal predominance** — is **bilateral and
frontally maximal**, **rhythmic** (monomorphic, sinusoidal-ish) delta, conventionally at
**1.5–3 Hz** — distinct from the polymorphic, arrhythmic delta of focal structural slowing
([[IK-023]]). Its rhythmicity and frontal maximum are the defining features. Scope: topography,
band, and rhythmicity; amplitude and intermittency rate are not asserted.

**Observable.** Toggle `firda`, state `awake`. Topography is read on `reference-ipsi`: Fp1-A1
peak-to-peak is at least 1.5× O1-A1's and exceeds T3-A1's (currently 3.32 and 2.91). On
`bipolar-ap` the frontopolar rows are the largest and the posterior rows carry under a fifth of
them — the bursts do not travel back. Band and rhythmicity are read at Fz-AVG (they do not depend
on the montage): the discharge frequency lands in 1.5–3 Hz (currently 2.44) with a tight spectral
peak, and its autocorrelation shows a strong secondary peak at a lag within one cycle. Only
topography, band, and rhythmicity are asserted.

**Mechanism.** *(non-binding)* Conventionally a non-specific marker of deep midline/diencephalic
dysfunction or raised intracranial pressure in adults; not asserted. The observable fixes only
where the rhythm is maximal, its band, and that it is rhythmic.

**Check.** `validateEngine.ts` — `check('firda Fp1-A1 p2p / O1-A1 p2p, reference-ipsi (ACNS:
frontally predominant from 1.5)', …)`, `check('firda Fp1-A1 p2p / T3-A1 p2p, reference-ipsi
(frontal, not temporal)', …)`, `check('firda frontopolar rows / Fz-Cz …', …)`, `check('firda
posterior rows / frontopolar rows …', …)`, `check('firda Fz-AVG discharge frequency (delta;
conventionally 1.5-3 Hz, learningeeg example 1.5 Hz)', …)`, `check('firda Fz-AVG spectral peak is
tight (rhythmic, not polymorphic)', …)`, and the two autocorrelation-rhythmicity checks.

**Corrected 2026-10-13.** Three things. The topography was asserted on the common average, as
"Fz-AVG exceeds O1-AVG and T3-AVG" — which a bilateral frontal field fails, for the reason given
under [[IK-018]], and a frontal-midline focus passes. It is now read against the ear, and at the
frontal pole, where learningeeg's figure has it largest. The check's label credited learningeeg
with "~1.5–3 Hz": learningeeg says only "delta" and shows one example at 1.5 Hz, so the label now
says the figure is the conventional one. And the modern name is recorded. This closes the item
parked in §11 since 2026-08-25.

**Status.** enforced (automated) · **Source.** Claude, 2026-08-24 — drafted by the assistant at
the user's request and approved in the batch this session; recording behaviour the validation
battery guards. Clinical wording not yet independently confirmed by the user.

### IK-023 — Focal temporal slowing is lateralized delta/theta over one temporal chain

**Claim.** Focal (temporal) slowing is **lateralized**: delta/theta activity concentrated over one
temporal region, markedly larger there than over the homologous contralateral chain. The lateral
asymmetry is the finding — a focal structural or functional disturbance under the slow chain —
distinct from the symmetric, generalised slowing of [[IK-024]] and from the rhythmic frontal delta
of [[IK-022]]. Scope: lateralization and the delta/theta band; amplitude and aetiology are not
asserted.

**Observable.** Montage `bipolar-ap`, toggle `focal-delta-temporal`, left-temporal onset. T3-T5
peak-to-peak greatly exceeds the homologous T4-T6 (lateralized), and the T3-T5 discharge frequency
sits in the delta/theta range. Only the lateralization and the band are asserted.

**Mechanism.** *(non-binding)* Conventionally focal slowing overlies a regional cortical/white-
matter disturbance; not asserted. The observable fixes only the side and the band.

**Check.** `validateEngine.ts` — `check('focal-delta-temporal T3-T5 p2p >> T4-T6 p2p (lateralized,
LEARNINGEEG: unilateral)', …)` and `check('focal-delta-temporal T3-T5 discharge frequency is
delta/theta range', …)`.

**Corrected 2026-10-13 — the field.** The slowing was one patch under T3, with F7 and T5 at 0.28
and 0.20 of T3's voltage. It now takes the regional field fitted to learningeeg's temporal seizure
([[IK-003]]): F7 0.42, T5 0.39, C3 0.38. learningeeg's own slowing figure ("Continuous left
hemispheric polymorphic delta slowing, maximal temporally") is too coarse to fit a field to, but
traced, its four left temporal rows carry 1–4 Hz activity at 0.63, 1, 0.65 and 0.85 of the largest,
which a maximum at T3 would make F7 0.40 and T5 0.54 of it. That agreement is noted, not asserted:
no check holds the slowing to a figure.

**Status.** enforced (automated) · **Source.** Claude, 2026-08-24 — drafted by the assistant at
the user's request and approved in the batch this session; recording behaviour the validation
battery guards. Clinical wording not yet independently confirmed by the user.

### IK-024 — Generalized slowing is diffuse, with no focal outlier

**Claim.** Generalized slowing is a change of the **whole background**, not a source at a point.
Theta and then delta build up across **every region**, the page stays **symmetric** between the
hemispheres, the **A–P gradient is lost**, and the **PDR slows**: to 6–7 Hz in mild slowing, to
fragments no faster than ~5 Hz in moderate, with delta, reduced reactivity and discontinuity
marking severe. Regional evenness is what separates it from focal slowing ([[IK-023]]), where one
region stands out. The `gen-slowing` toggle models the **moderate** grade: mostly theta with admixed
delta, and the PDR reduced to posterior theta fragments. Scope: the distribution, symmetry, lost
gradient and slowed PDR; absolute amplitude and the degree of encephalopathy are not asserted.

**Observable.** Montage `reference-ipsi`, state `awake`, toggle `gen-slowing`, averaged over 3
seeds. Across all nineteen channels, 1–8 Hz amplitude stays within **0.6–1.6×** of the median
channel: no region spared, no focal maximum. Every homologous pair (Fp1/Fp2 … O1/O2) agrees within
**50%**, the amplitude-asymmetry limit learningeeg calls abnormal. (O1+O2)/(Fp1+Fp2) p2p falls to
**≤ 2** (currently 1.19, against 5.26 without slowing). The O1/O2 spectral peak in 3–14 Hz sits at **3–7 Hz**. Not
`reference-car`: a common average subtracts whatever every electrode shares, and a diffuse field
is exactly that.

**Mechanism.** *(non-binding)* Conventionally a marker of diffuse cerebral dysfunction —
encephalopathy of many causes, or medication. In the simulator: independent polymorphic theta+delta
patches under all nineteen 10-20 sites, the normal PDR and mu gated down, and bursty ~5 Hz
posterior fragments standing in for the slowed PDR. Not asserted.

**Check.** `validateEngine.ts` — `check('gen-slowing quietest region / median, 1-8 Hz amplitude
(diffuse: no region spared)', …)`, `check('gen-slowing loudest region / median, 1-8 Hz amplitude
(diffuse: no focal maximum)', …)`, `check('gen-slowing O1/O2 1-8 Hz amplitude (symmetric: within
50%)', …)` and its seven homologous-pair counterparts (Fp1/Fp2 … P3/P4), `check('gen-slowing (O1+O2)/(Fp1+Fp2) p2p (A-P gradient lost;
~5 without slowing)', …)` and `check('gen-slowing O1/O2 spectral peak, 3-14 Hz (PDR slowed to
theta fragments)', …)`.

**Rewritten 2026-09-11 — the old entry was enforced and wrong.** It asserted that Fp1, O1 and T3
each carried delta+theta power "comparable to Cz (each regional ratio near unity)", but its checks
accepted 0.05–0.4 and passed at 0.126 / 0.132 / 0.103: **Cz carried about 8× the power of every
other region.** A check that divides by Cz cannot see a peak at Cz, and its spread test only asked
whether the *other* regions resembled each other. The generator behind it was a single radial
patch under Cz, whose isolated 1–8 Hz amplitude was **3.5× the median electrode** (2.1× along the
midline, 0.9–1.0 at the periphery). A blind read of an engine page mistook it for REM sawtooth
waves, because the midline rows dwarfed everything else (`scripts/read-lab/JOURNAL.md`). The claim
was rewritten from learningeeg's Non-Epileptiform chapter. After the rebuild, the isolated
amplitude is **0.91–1.20×** the median everywhere, with L/R pairs 0.93–1.07. The earlier report
that the old field "leaned left" is withdrawn: it came from `measureField`'s signed single-sample
peak, and the field's RMS was symmetric to within 1%.

**Status.** enforced (automated) · **Source.** Claude, 2026-08-24; rewritten 2026-09-11 at the
user's request ("fix it based on your own research only … if IK is wrong, fix it"), from
learningeeg.com's *Non-Epileptiform* chapter. Clinical wording not independently confirmed.

### IK-025 — GPEDs are periodic, roughly regular, and generalized

**Claim.** Generalized periodic epileptiform discharges (GPEDs / GPDs) recur at a **periodic,
nearly regular** interval — the low variability of the inter-discharge interval is what makes
them *periodic* rather than random: learningeeg draws the line at an interval varying by under
25%, ACNS 2021 at most cycle pairs varying by under 50%. They are **generalized**: bilaterally
synchronous and symmetric, on every chain (contrast the lateralized LPEDs, [[IK-026]]). The
simulator's run about every 1.7 s (0.59 Hz), slower than the 1 Hz at which GPDs begin to count
toward the ictal-interictal continuum. Scope: periodicity and generalized distribution; amplitude
and aetiology are not asserted.

**Observable.** Toggle `gpeds`, state `awake`. Timing, read at Cz-AVG: the mean inter-discharge
interval is 1–2.5 s (currently 1.69 s) with a low coefficient of variation, and the largest change
from one interval to the next is under 25% (currently 0.125). Distribution, read on `bipolar-ap`:
the smallest row of the double banana carries at least a third of the largest (currently 0.45,
against 0.42 and 0.53 on learningeeg's two GPD figures), no homologous pair of rows differs by
more than half, and F3-C3 and F4-C4 move together (correlation ≥ 0.9). The field is neither a
midline focus nor frontally or occipitally predominant: midline/parasagittal voltage on
`reference-car` and anterior/posterior voltage on `reference-ipsi` both stay inside 1/1.5–1.5.
Only the periodicity and the generalized distribution are asserted.

**Mechanism.** *(non-binding)* Conventionally associated with severe diffuse encephalopathy
(e.g. anoxic); not asserted. The observable fixes only the timing regularity and the distribution.

**Check.** `validateEngine.ts` — `check('gpeds Cz-AVG mean inter-discharge interval (no faster
than 1 Hz: below the ictal-interictal continuum)', …)`, `check('gpeds Cz-AVG interval coefficient
of variation stays low (periodic, not random)', …)`, `check('gpeds largest change between
consecutive intervals (LEARNINGEEG: periodic < 25%)', …)`, `check('gpeds cycle pairs varying < 50%
…', …)`, `check('gpeds smallest / largest row of the double banana (LEARNINGEEG figures: 0.42,
0.53)', …)`, `check('gpeds largest left/right difference between homologous rows …', …)`,
`check('gpeds F3-C3 vs F4-C4 correlation (ACNS: bilaterally synchronous)', …)`, `check('gpeds
midline / parasagittal voltage, reference-car …', …)`, `check('gpeds anterior / posterior voltage,
reference-ipsi …', …)`, and the two older ones, `check('gpeds present at O1-AVG too (generalized,
not focal)', …)` and `check('gpeds Cz-AVG / O1-AVG p2p ratio stays within a generalized (not
sharply focal) range', …)`.

**Corrected 2026-10-13 — "generalized" was being tested through two electrodes, and the interval
was a misreading.** This entry's whole evidence for a generalized field was a ratio between Cz
and O1 on the common average, with a ceiling of 6; the engine read 6.04, and the discharge was a
spike at the vertex — 123 µV on Fz-Cz, 1–2 µV on the temporal chains (2026-10-12 audit). A check
that reads two electrodes cannot tell a generalized field from a midline one; smallest row over
largest row can, and is now asserted. Second, the interval "of order ~1–2.5 s", which the check's
label credited to learningeeg: learningeeg's "1–2.5" is in **hertz**, and is where GPDs meet the
ictal-interictal continuum ("when they trend >1–2.5 Hz"). The bounds are kept — read as an
interval they say *slower than 1 Hz*, which is where the simulator's GPDs are meant to sit — and
the label now says what they mean.

**Status.** enforced (automated) · **Source.** Claude, 2026-08-24 — drafted by the assistant at
the user's request and approved in the batch this session; recording behaviour the validation
battery guards. Clinical wording not yet independently confirmed by the user.

### IK-026 — LPEDs are periodic like GPEDs but lateralized to one side

**Claim.** Lateralized periodic epileptiform discharges (LPEDs / PLEDs / LPDs) share the
**periodic, roughly regular** timing of GPEDs ([[IK-025]]) but are **lateralized** — confined to,
or markedly larger over, one hemisphere. The lateralization is the distinguishing feature; the
periodicity is common to both. Within its hemisphere the discharge is **regional**, not confined
to one electrode. Scope: periodicity, lateralization and regional spread; amplitude and aetiology
are not asserted.

**Observable.** Montage `bipolar-ap`, toggle `lpeds`, left onset. The T3-T5 mean inter-discharge
interval is about one second (0.67–1.5 s; currently 1.05 s) with a low coefficient of variation
and no interval differing from the last by 25% (periodic), and T3-T5 peak-to-peak greatly exceeds
the homologous T4-T6 (lateralized, unlike GPEDs). Each discharge is a sharp wave and the slow wave
that follows it, of the same polarity ([[IK-012]]), with a clear interval before the next. The
left parasagittal chain carries it too: F3-C3, less its right-side twin F4-C4, has 0.38–0.98 of
what T3-T5 has less T4-T6 (currently 0.49; learningeeg's "Left temporal LPDs at 1 Hz" reads 0.68),
and F7-T3 and C3-P3 are held to the same figure's shares (0.84 and 0.27; currently 0.97 and 0.35).
Periodicity, lateralization and that regional spread are asserted.

**Mechanism.** *(non-binding)* Conventionally associated with an acute or subacute focal
destructive lesion (e.g. herpes encephalitis, stroke) and often a marker of an irritable,
potentially ictal focus; not asserted. The observable fixes only the timing regularity and the
side.

**Check.** `validateEngine.ts` — `check('lpeds T3-T5 mean inter-discharge interval (LEARNINGEEG:
"roughly once per second")', …)`, `check('lpeds T3-T5 interval coefficient of variation stays low
(periodic, not random)', …)`, `check('lpeds largest change between consecutive intervals
(LEARNINGEEG: periodic < 25%)', …)`, `check('lpeds T3-T5 p2p >> T4-T6 p2p (lateralized, unlike
GPEDs)', …)`, and for the regional spread `check('lpeds F7-T3 less F8-T4, as a share of T3-T5 less
T4-T6 (LEARNINGEEG figure: 0.84)', …)`, `check('lpeds F3-C3 less F4-C4, as a share of T3-T5 less
T4-T6 (LEARNINGEEG figure: 0.68)', …)` and `check('lpeds C3-P3 less C4-P4, as a share of T3-T5 less
T4-T6 (LEARNINGEEG figure: 0.27)', …)`. Those three use one estimator on the figure and on the
engine: the median peak-to-peak per 1 s window of the page as drawn, each left row less its
right-side twin, as a share of T3-T5's. Their bounds are the figure's value ±0.3, which is how far
that estimate moved on the figure between the median window and the 80th-percentile one.

**Corrected 2026-10-13.** The interval "~0.8–2 s" was credited to learningeeg, which says
"recurring roughly once per second" and shows an example at 1–1.5 Hz; the engine ran one every
1.4 s. It now runs one every ~1.05 s, and the bound is the source's. The discharge itself was the
shared spike-and-slow-wave shape cut off a quarter of a second in, before its slow wave had
arrived, which left a 60 µV step at the end of every complex; it is now a whole sharp-and-slow
complex. The field was a single patch under T3, where learningeeg's LPDs are spread "over one hemisphere or
region". Later the same day it was fitted to learningeeg's figure "Left temporal LPDs at 1 Hz",
measured row by row (`fields.ts`, `LEFT_TEMPORAL_REGIONAL`): a maximum at T3 and a lower one at
C3, nothing across the midline. The single patch already gave the temporal rows; what it left out
was the parasagittal chain — F3-C3 at 0.09 of T3-T5 by its leadfield, where the figure has 0.68 and
the engine now 0.49. No smooth field gives the figure's F3-C3 and its C3-P3 (0.27) at once, and the
fit splits the difference. It is one figure of one patient; learningeeg's "Right hemispheric LPDs"
is broader and frontal, and was looked at but not measured.

**Status.** enforced (automated) · **Source.** Claude, 2026-08-24 — drafted by the assistant at
the user's request and approved in the batch this session; recording behaviour the validation
battery guards. Clinical wording not yet independently confirmed by the user.

## 9. Amplitude, frequency, and calibration conventions

Normal amplitude ranges by rhythm and region, standard display settings (paper speed,
sensitivity, filters), and the calibration relationship between µV and screen millimetres.

### IK-014 — Sensorimotor beta is a low, even admixture, not spiky transients

**Claim.** In the awake background, sensorimotor beta is a low-amplitude, relatively even central
admixture. Beta is genuinely bursty, but no individual burst towers over the background enough to
read as a discrete sharp transient — a reader should not mistake a beta burst for muscle or an
epileptiform discharge.

Second, and separately from burst shape: beta is a **minority of the row it sits on**. A central
derivation in an awake eyes-closed record is not mostly beta, and beta does not out-amplitude the
posterior rhythm. This is the "low-amplitude" half of the word *admixture*, and it is asserted
because leaving it unasserted is what allowed beta to reach 17 µV and 70% of the 2–45 Hz power on
F3-C3 and F4-C4 while both of this entry's checks stayed green.

Scope: awake central beta, in relative terms. Absolute µV and discharge rate are still not
asserted — per-subject amplitude varies legitimately — only the bounded prominence of the tallest
burst and beta's bounded share of its own row.

**Observable.** Montage `bipolar-ap`, state `awake`, no toggles. On F3-C3/C3-P3/F4-C4/C4-P4 the
~20 Hz packets ride within the background envelope rather than projecting above it. Falsified by
beta bursts several times taller than the typical excursion.

Independently, in display space and averaged over ≥5 seeds: the 13–30 Hz share of the 2–45 Hz
power on F3-C3 and F4-C4 sits between 0.30 and 0.60 (currently 0.515), and **exceeds by no more
than 0.25 the same share on rows carrying no beta source** — T3-T5 and P3-O1 (currently 0.332).

The excess form is the load-bearing one, and the floor is part of the observable rather than an
implementation detail: the aperiodic background carries its own 13–30 Hz content worth ~33–36% of
any row, so no setting of the beta generators drives the raw share toward zero. What can be
asserted is what beta *adds* over a row that has none. Equally, beta/alpha on a central row stays
above 1 however far beta is reduced, because those rows carry little alpha by design — so
beta/alpha is **not** a usable test here, and the share is.

**Check.** `validateEngine.ts` — `check('beta burst crest factor (peak/RMS; tamed amplitude
tail)', …)`, which bounds the seed-averaged crest factor below 9, for the burst-shape clause; and
`check('beta share of a central row (F3-C3, F4-C4) in display space', …)` with
`check('central beta share MINUS a row with no beta source (the excess beta adds)', …)` for the
admixture clause. The crest check measures the generator in isolation and the two share checks
measure the rendered row, which is why both are needed: the crest factor read 7.937 against its 9
ceiling throughout the period when beta was 70% of the row.

**Status.** enforced (automated) · **Source.** user, 2026-08-19 — admixture clause added
2026-09-02 after a user reported the default record looking "really bad", with the central and
midline rows reading as serrated against clean temporal ones. Measured across ten seeds, beta was
17 µV and 67–70% of F3-C3/F4-C4 against 33–36% on rows with no beta source, and louder than alpha
there (beta/alpha 1.7–1.8). Corrected by taking `betaRms` from 2.5–6.0 to 1.25–3.0 µV (≈7–18 µV
peak-to-peak, the textbook awake range) and widening `betaL`/`betaR` to 1.6×, which is also one of
only two sources never re-derived after the forward model's falloff was replaced.

**Rescaled 2026-09-22.** `betaRms` taken to 0.875–2.1 µV (0.7×, ≈5–12 µV p-p) when the aperiodic
floor was halved (`backgroundRms` 6–14 → 3–7 µV). Beta is an absolute amplitude, so the quieter floor
raised its share of the central rows to this entry's ceiling (excess 0.248 against 0.25). At 0.7× the
excess reads 0.180. learningeeg's clean eyes-closed pages put F3-C3's 0.5–30 Hz beta share at 0.03–0.09
against the engine's ~0.23, so this moves toward the reference and does not reach it. The share floor
of 0.30 was derived from the old floor's own 13–30 Hz content and is now worth re-deriving.

### IK-027 — The display calibration is internally consistent and marked, not literal

**Claim.** The trace is drawn to an **internally consistent** calibration, and the reader scales
from the calibration bar rather than from the grid. Three things hold. Horizontal time obeys the
paper speed: a fixed 4 px per claimed millimetre, so 30 mm/s is 120 px/s at any window size.
Vertical deflection is proportional to voltage at the stated µV/mm **in the display's own
millimetre**. And the sign obeys **negative-up** ([[IK-008]]) — a channel whose input 1 is more
positive than input 2 (`computeChannelVoltage` = input1 − input2 > 0) deflects **down** (canvas y
increases), a more-negative input 1 deflects **up**.

**The vertical millimetre is not a physical millimetre, and this entry previously claimed it was.**
It is `canvasHeight / totalRowUnits / 10`, so it changes with window size while the horizontal
millimetre is fixed. Measured at the 96 dpi CSS reference, the label "7 µV/mm" covers a real
sensitivity from about **4.5 to 10.9 µV per millimetre** across a plausible range of canvas
heights, and the grid squares are square at exactly one height. ACNS Guideline 1 §3.4 anticipates
precisely this — "because the dimensions of computer monitors will vary, clear scale markers must
be available as part of the display" — and the app implements that mitigation: the 100 µV
calibration bar scales correctly with the display and is what the reader must judge amplitude
from. So the display is not uninterpretable; it is self-consistent and marked. The word *literal*,
which this entry asserted from 2026-08-24 until 2026-09-01, was false.

Scope: the calibration relationships and the sign convention, which every other display-space claim
depends on. Absolute physical size is explicitly **not** asserted.

**Observable.** The rendered trace (`renderTrace`, the same geometry `EEGCanvas` draws). At 30 mm/s
the width difference between an 11 s and a 1 s span is 10 s × 120 px/s. At 7 µV/mm a 50 µV
calibration input produces the expected millimetre deflection. `computeChannelVoltage(Fp1=+50,
F3=0)` is surface-positive and deflects **down** (rendered y − centerY > 0); `computeChannelVoltage
(Fp1=−50, F3=0)` is surface-negative and deflects **up** (y − centerY < 0). Only the calibration
proportions and the sign convention are asserted.

**Mechanism.** *(non-binding)* These are display conventions, not physiological facts — inherited
from paper-and-pen electroencephalography. Nothing about the underlying signal changes if any of
them is altered, which is exactly why they are pinned: a global sign flip or a mis-scaled axis
passes every power/correlation assertion in the battery (compare [[IK-008]]'s note).

**Check.** `validateEngine.ts` — the same labels as before, but the two polarity assertions,
`check('surface-positive (+50 µV) deflects DOWN (y - centerY > 0)', …)` and its surface-negative
counterpart, now call the **production** `traceY()` from `utils/displayGeometry.ts` rather than
recomputing `v * pxPerUV` locally. That distinction is the entry's whole enforcement value. Until
2026-09-01 all six checks were tautologies — `pxPerUV * sensitivity == pxPerMm` reduces to
`(pxPerMm/s · s)/pxPerMm ≡ 1`, and the polarity pair multiplied a voltage by a positive number and
asserted the product was positive — so **not one of them could fail**, and none touched
`EEGCanvas` at all. A global sign flip in the renderer, exactly the regression the Mechanism
paragraph below says this entry exists to catch, would have passed all six. Both renderers now draw
through one shared `traceY()`, and the fix was mutation-tested: flipping its sign turns the gate
red on these checks (and on `check('ECG R wave (+1 mV) renders UP …', …)`), where previously it
turned nothing red.

**Status.** enforced (automated) · **Source.** Claude, 2026-08-24 — drafted by the assistant at
the user's request and approved in the batch this session; recording invariants the validation
battery guards. Claim corrected 2026-09-01 after an adversarial audit found the entry overclaimed
(*literal*), its checks were circular with it and unfalsifiable, and the code had a real
window-dependence the entry denied. Clinical wording not independently confirmed.

### IK-028 — Adult scalp amplitudes are ~10–100 µV, and amplitude rises from front to back (the AP gradient)

**Claim.** In a normal awake adult record, scalp EEG amplitudes sit in roughly the **10–100 µV**
range, and amplitude follows the **antero-posterior gradient**: the posterior background is
**higher-amplitude** than the frontopolar region (mirroring the posterior-dominant-rhythm topography
of [[IK-006]] and the frequency/amplitude gradient of the plan's AP-gradient claim). An occipital
channel that renders larger than the frontopolar channel in the eyes-closed awake state is the
normal picture; the reverse would be abnormal. Scope: the amplitude band and the posterior >
frontopolar ordering; exact per-region microvolt values are not asserted.

**Observable.** Montage `reference-car`, state `awake`, eyes closed, no toggles. O1-AVG peak-to-
peak amplitude lands within the adult scalp range (~10–100 µV), and O1-AVG peak-to-peak exceeds
Fp1-AVG peak-to-peak (posterior > frontopolar, the AP amplitude gradient). Only the amplitude band
and the ordering are asserted.

**Mechanism.** *(non-binding)* Conventionally the posterior maximum reflects the alpha generator's
occipital projection; the overall amplitude band is a scalp-recording convention. Not asserted —
the observable fixes only the range and the gradient direction.

**Check.** `validateEngine.ts` — `check('O1-AVG p2p amplitude, awake eyes-closed (LEARNINGEEG §1:
adult scalp 10-100 µV)', …)` and `check('O1-AVG p2p > Fp1-AVG p2p (AP gradient in amplitude space,
LEARNINGEEG §3)', …)`.

**Status.** enforced (automated) · **Source.** Claude, 2026-08-24 — drafted by the assistant at
the user's request and approved in the batch this session; recording behaviour the validation
battery guards. Clinical wording not yet independently confirmed by the user.

### IK-029 — Amplitude rises front-to-back along the antero-posterior gradient

**Claim.** In a normal awake adult, background amplitude increases monotonically from frontopolar
to occipital along each parasagittal chain and along the midline, with occipital roughly **2–5×**
frontopolar. This is a claim about the **background**, distinct from the posterior alpha rhythm
that rides on it ([[IK-006]]); it is the amplitude half of the gradient whose coarse form
[[IK-028]] states, restated link by link rather than only at the two ends of the chain.

**Observable.** Montage `reference-ipsi`, state `awake`, eyes closed, no toggles, peak-to-peak per
channel averaged over ≥3 seeds. Amplitude rises Fp1 < F3 < C3 < O1 and Fp2 < F4 < C4 < O2; O1 > P3
and O2 > P4; the midline runs Fz < Cz < Pz. (P3+P4)/(F3+F4) ≥ 1.15 and (P3+P4)/(Fp1+Fp2) ≥ 1.5, so
parietal is not the floor of the head. (O1+O2)/(Fp1+Fp2) ≥ 1.8, gradient present. The **magnitude**
is asserted on the bipolar chain, where a real figure anchors it: (P3-O1+P4-O2)/(Fp1-F3+Fp2-F4)
p2p in 2–6, against **3.75** on learningeeg's `ap-gradient` figure traced with the same estimator
(the engine reads ~3.9). The 10–100 µV envelope applies to channels that do not sit beside their
own ear reference. F7/T3/T5 and F8/T4/T6 read a short-distance difference, and F7-A1 is the page's
quietest row (9.9 µV) for that reason alone. Averaging over seeds is
part of the observable, not a convenience: normal hemispheric asymmetry runs to 50%, and a single
seed's asymmetry must not be what decides an ordering. **(P3+P4)/(C3+C4) ≥ 1.0**, parietal at or
above central. The margin legitimately narrows in subjects who carry mu ([[IK-033]]), since a
central rhythm raises the central rows. Over 8 subjects (2026-09-11) it read 1.05–1.10 in the
three with mu and 1.26–1.62 in the five without.

**Mechanism.** *(non-binding)* In the simulator this is carried by a mean-preserving antero-
posterior tilt of the aperiodic background (`engine.ts`, `AP_AMPLITUDE_TILT`), not by the alpha
sources: a spatially flat 1/f floor leaves nothing for the gradient to act on, because that floor
carries most of the variance. Not asserted — the observable fixes only the orderings.

**Montage caveat.** Deliberately **not** `reference-car`, unlike [[IK-028]]. With only 19
electrodes the common average is a poor stand-in for infinity: it subtracts a posteriorly-weighted
mean from every channel and nearly nulls Cz, which sits close to the array's electrical centroid.
On the same signal and seeds it therefore measures this gradient *backwards* — Fp1 above F3, and
Fz > Cz > Pz — and reads front-to-back as 2.49 where the ear reference reads 4.41. A polarity or
topography claim is only meaningful with its montage named (`CLAUDE.md` §4), and for amplitude
topography the ear reference is the one a reader judges on.

**Check.** `validateEngine.ts` — the amplitude assertions labelled `LEARNINGEEG §3` in the
`reference-ipsi` AP-gradient block, including `check('(P3+P4) / (C3+C4) p2p (parietal at or above
central, LEARNINGEEG §3)', …)` (added 2026-09-11) and `check('(P3-O1+P4-O2) / (Fp1-F3+Fp2-F4) p2p
(front-to-back magnitude, bipolar; learningeeg figure 3.75)', …)`, plus `check('quietest channel p2p,
…')` and `check('loudest channel p2p, …')` for the 10–100 µV envelope across the thirteen channels
not adjacent to their reference.

**Resolved 2026-08-28 — the parietal exception is gone.** This entry previously carried a known
exception: (P3+P4)/(C3+C4) measured **0.949**, central outranking parietal, attributed to
`STATE_GAINS.awake.mu = 1.00` giving every subject an always-on mu worth ~5.5 µV RMS at C3. It now
measures **1.183** and the whole ordering holds.

The recorded diagnosis was only half right, and the wrong half mattered. Mu was a contributor, and
that has been fixed as this entry anticipated — mu is now a per-subject benign variant ([[IK-033]])
rather than a universal background component, which is exactly what the old note said real mu is.
But the **dominant** cause was the posterior field itself: the PDR source carried a -0.4 inferior
offset that left P3 at 20% of O1 while posterior-temporal T5 sat at 69%, so parietal was starved at
the source rather than merely out-shouted by mu. Correcting that geometry is what moved the ratio.
[[IK-006]] now asserts the parietal / posterior-temporal balance directly so the same defect cannot
recur unnoticed.

Until 2026-09-11 the Observable above still read "Parietal > central is **not** claimed — see the
known exception", pointing at an exception this section had already retired, and the gate never
gained the check. Both now say what is true.

**Corrected 2026-09-11 — two bounds carried a precision the source does not have.** A warm-up fix
(artifact gates off during `SimulationSource`'s warm-up) removed a start-up transient that had been
inflating every frontal row. With the frontal rows honest, two checks went red:
- **Front-to-back ≤ 5** on the ear-referenced ratio (read 5.26). That ceiling came from an eyeball
  read of learningeeg's *bipolar* figure, applied to an *ear-referenced* ratio. Measured properly
  on the bipolar chain, the real figure reads 3.75 and the engine 3.06 ± 0.39, so the engine's
  gradient is, if anything, slightly shallower than the reference. The ear-referenced ratio keeps
  a floor, and the magnitude moved to the bipolar check.
- **Quietest channel ≥ 10 µV** (read 9.92, F7-A1). A channel beside its own reference measures
  proximity, not scalp amplitude, so the envelope now excludes those six channels.
Neither change relaxes the claim. Both remove a number that was never the source's.

**Status.** enforced (automated) · **Source.** user, 2026-08-25 — proposed by the assistant from
learningeeg.com's *Normal Awake* chapter ("slower, higher amplitude frequencies … in the back") and
approved by the user. Clinical wording not independently confirmed.

### IK-030 — Frequency content is faster anteriorly than posteriorly

**Claim.** In a normal awake adult the background is **faster at the front and slower at the back**
— the frequency half of the antero-posterior gradient, and the half that neither [[IK-028]] nor
[[IK-029]] covers. learningeeg's own reference figure labels the two ends: **low-amplitude beta**
over the frontal rows, **moderate-amplitude alpha** over the posterior ones. Scope: the relative
balance of fast to alpha-band activity, front against back.

**Observable.** Montage `bipolar-ap`, state `awake`, eyes closed, no toggles, 3 seeds. The ratio of
beta (13–30 Hz) to alpha (8–13 Hz) power on Fp1-F3 and Fp2-F4, divided by the same ratio on P3-O1
and P4-O2, is **≥ 2**. Read with the same image reader on real records it gave **7.5** on
learningeeg's `ap-gradient` figure and **25.3** on its `term-alpha` figure. On 12 engine pages it
gave 7.8 ± 1.7.

**Mechanism.** *(non-binding)* Frontal beta is weighted frontally (`engine.ts`, `BETA_FRONTAL_GAIN`),
and the PDR is posterior ([[IK-006]]). Not asserted.

**Check.** `validateEngine.ts` — `check('beta/alpha, Fp1-F3+Fp2-F4 vs P3-O1+P4-O2 (AP gradient in
FREQUENCY: faster in front, LEARNINGEEG §3)', …)`. It responds to what it claims: 3× beta raised it
1.5–2.5×, and posterior alpha at 0.3× lowered it 30–40%.

**Rewritten 2026-09-11 — the claim's mechanism and its metric were both wrong.** The original Claim
added that the gradient "is a spectral-slope difference and not merely an alpha effect". The
source never says that. It attributes the gradient to frontal beta and posterior alpha, and the
engine's own measurements (below) showed the aperiodic slope cannot carry it anyway. The original
Observable, a 2–30 Hz spectral centroid ≥ 1.1 on Fp vs O, measured the wrong thing. Read on real
records with one image reader, it gave **1.16** on `ap-gradient` but **0.79** on `term-alpha`, a
normal record with obvious frontal fast activity whose frontal rows also carry blinks. A centroid
is pulled down by any low-frequency power, ocular or 1/f, so its floor would have failed a real
normal record. The engine read 0.93–0.97 on it. That was the metric, not the engine: on beta/alpha
the engine sits inside the real range. The history below is the centroid's, kept because every
attempt to satisfy it is a recorded negative result.

**History of the retired centroid check.**

It read 1.010 until 2026-09-02, when pre-existing bad electrodes were gated behind a toggle
and stopped running by default. That they moved this figure at all is worth recording: a
noisy electrode adds broadband high-frequency noise, so 84% of subjects were carrying
electrode noise that inflated the frontopolar centroid. Part of what this check was reading
as "faster anteriorly" was bad contact, not brain.

It read 1.066 against the 1.1 floor for part of 2026-09-01. The bound was never relaxed — the bound
*is* the claim — and two candidate fixes were ruled out by measurement before the third worked.

*The aperiodic exponent tilt cannot supply it.* Raising `AP_EXPONENT_TILT` from 0.20 to 0.35 **and**
its clamp from 1.85 to 2.0 moved the ratio by −0.006. The forward model's algebraic tail makes every
electrode average all sixteen background patches, so per-patch exponent differences wash out however
large they are made. Both edits were reverted rather than left in place.

*Frontal beta cannot buy it either.* Beta is genuinely frontally predominant in the awake adult, and
weighting it so does raise the frontopolar centroid — but amplifying beta at Fz raises Fz's
peak-to-peak along with it, and [[IK-029]] requires Fz < Cz. Measured across three seeds:
gain 1.00 → centroid 1.066, Cz/Fz 1.114; gain 1.20 → 1.095, 0.978; gain 1.35 → 1.117, 0.886. Cz/Fz
falls below 1.0 before the centroid reaches 1.1, so **no value satisfies both**. The seam is kept,
inert at 1.0, with the numbers recorded in `engine.ts`.

*A third attempt passed every check and was reverted anyway.* The two failures
above share a cause: both tried to buy the gradient with amplitude at Fz, which IK-029 has already
spent. But the centroid is measured at **Fp1/Fp2**, not Fz — a different electrode with a different
and looser constraint (Fp1 < F3). Re-anchoring the frontal beta source to reach the frontopolar
electrodes, weighted `Fz, Fz, Fz, F3, F4, Fp1, Fp2`, puts fast content where the measurement is and
leaves Fz's amplitude untouched. Sweeping that weighting:

| anchor | centroid | F3/Fp1 |
|---|---|---|
| `Fz, F3, F4, Fp1, Fp2` | 1.383 | 0.959 — Fp1 too loud |
| `Fz, Fz, F3, F4, Fp1, Fp2` | 1.278 | 1.015 — 1.5% margin |
| `Fz, Fz, Fz, F3, F4, Fp1, Fp2` | **1.204** | **1.031** — taken |

with every other bound satisfied and the gate fully green. It was still wrong. Concentrating beta
into a frontal-midline focus made its bursts stand proud of the background as discrete
high-amplitude packets on Fz-Cz and Cz-Pz — precisely what [[IK-014]] forbids — and a reader opening
the default record saw it immediately. The beta crest-factor check reads one seed-averaged number
(7.94 against a 9 ceiling) and did not catch it. Reverted; see engine.ts's betaF comment.

The lesson belongs to this entry, not just the code: this check can be satisfied by changes that
make the display worse, so a green figure here is necessary and not sufficient.

This entry previously listed **distinct anterior and posterior aperiodic generators** as still open.
Under the corrected claim this entry no longer needs them: the source attributes the gradient to
beta and alpha, not to the aperiodic slope.

**Status.** enforced (automated) · **Source.** user, 2026-08-25; claim and observable rewritten
2026-09-11 at the user's request ("fix them if wrong") — proposed by the assistant from
learningeeg.com's *Normal Awake* chapter ("faster, lower amplitude frequencies … towards the
front") and approved by the user. Clinical wording not independently confirmed. Spent part of
2026-09-01 as `violated`, correctly: the entry had read `enforced (automated)` while its own check
was red, which is the state that status exists to describe. Resolved the same day.

### IK-031 — The awake PDR waxes and wanes without towering into a transient

**Claim.** In the awake posterior background, the posterior-dominant rhythm waxes and wanes
continuously — that spindling morphology is normal and expected. But no individual waxing packet
towers over the running background enough to read as a discrete sharp transient: a reader should
not mistake the crest of a waxing alpha run for an epileptiform discharge. Scope: awake posterior
alpha; the absolute amplitude band is not asserted here (that is [[IK-028]]'s ~10–100 µV ceiling
and [[IK-029]]'s front-to-back gradient), only the bounded prominence of the tallest burst relative
to the background. The alpha counterpart of [[IK-014]].

**Observable.** Montage `reference-car`, state `awake`, eyes closed, no toggles. On O1-AVG/O2-AVG
the ~10 Hz packets wax and wane within the background envelope; the tallest burst stays within a
bounded multiple of the channel's own RMS rather than projecting far above it, and stays under the
~100 µV p2p posterior ceiling of [[IK-028]]. Falsified by an alpha burst several times taller than
the typical excursion, or one whose peak-to-peak breaks the [[IK-028]] ceiling.

**Mechanism.** *(non-binding)* The generator is a noise-driven damped oscillator whose waxing/waning
comes from a log-normal envelope multiplier (`engine.ts`, `PDR_ENVELOPE_DEPTH`); the width of that
multiplier's tail sets how far the tallest burst overshoots the mean. Narrowing it lowers the crest
without changing mean alpha power (the oscillator recalibrates its RMS). Not asserted — the
observable fixes only the bounded prominence, not the mechanism.

**Check.** `validateEngine.ts` — `check('PDR alpha crest factor (peak/RMS; tamed waxing tail)', …)`,
which bounds the seed-averaged crest factor of the production PDR oscillator below 5.4. The absolute
amplitude ceiling is guarded separately by [[IK-028]]'s O1-AVG p2p check.

**Status.** enforced (automated) · **Source.** user, 2026-08-25 — proposed by the assistant and
approved by the user. Clinical wording not independently confirmed.

## 10. Age and state modifiers

How the above shifts with age (neonatal through elderly) and with medication, anaesthesia,
hyperventilation, and photic stimulation.

### IK-009 — Photic driving is occipital, flash-locked, frequency-tuned, and symmetric

**Claim.** During intermittent photic stimulation a normal subject shows a **photic driving
response**: rhythmic activity over the occipital electrodes, time-locked to the strobe, at the
flash rate (and its harmonics). It is best elicited when the flash rate is **near the subject's
own alpha**, roughly **8–20 Hz**, and is minimal at very low rates (1–2 Hz) and above ~30 Hz. It
must be **symmetric** — a persistently one-sided driving response is the abnormality, not the
driving itself. The response is **intermittent**, present only while the lamp flashes. The
*absence* of driving is not by itself abnormal.

**Observable.** State `awake`, toggle `photic`, occipital channels `O1`/`O2`. The series steps
through flash rates in 6 s trains separated by 3 s rests (clinically the trains are ~10 s with
≥7 s between; the simulator compresses them so the whole sweep fits in ~2 minutes). During the
14 Hz train, 13–15 Hz power at O1 rises far above the same window with the lamp off, and above
Cz in the same window; O1 and O2 stay within a small factor of each other. During the 18 Hz
train the peak moves to 17–19 Hz — it follows the lamp, not a fixed band. In the rest gap after
a train, and during the 2 Hz train, O1 is no different from baseline. Direction and absolute
amplitude are not asserted.

**Mechanism.** *(non-binding)* Driving is conventionally read as entrainment of occipital
cortex by the visual input; the frequency tuning near alpha and the occipital maximum follow
from the visual system's own resonances. Nothing here is asserted — the observable establishes
only *where*, *when*, and *at what rate* the rhythm appears.

**Check.** `validateEngine.ts`, "Photic driving" block — the six checks:
`O1 13-15 Hz during 14 Hz train, on / off` (29.4), `O1 / Cz 13-15 Hz during 14 Hz train
(occipital)` (66.7), `O1 / O2 driving power (symmetry)` (1.00), `O1 17-19 / 13-15 Hz during
18 Hz train (tracks flash rate)` (36.8), `O1 13-15 Hz in the rest gap, on / off` (1.00), and
`O1 1.5-2.5 Hz during 2 Hz train, on / off` (1.09).

**Status.** enforced (automated) · **Source.** Claude, 2026-08-17 — drafted by the assistant at
the user's request, recording behaviour the validation battery already guards; the check figures
above were measured that session and refreshed 2026-10-13. Clinical wording not yet independently
confirmed by the user.

### IK-010 — The hyperventilation build-up grows, is frontal in adults, and resolves

**Claim.** Hyperventilation produces a **build-up**: generalised rhythmic slowing that *grows*
through the procedure rather than switching on at fixed size, begins as theta and *deepens into
delta* as it develops, is **frontally predominant in adults**, and **resolves** within about a
minute of stopping. The posterior alpha rhythm is **attenuated, not abolished** — loss of the
PDR is a different finding. A build-up is a **normal** response, more marked in children and
young adults, so its presence is not by itself abnormal; persistence well beyond ~1 minute after
stopping is.

**Observable.** State `awake`, toggle `hyperventilation` (~3 min of overbreathing, then
recovery). Measured on Fz, 2–7 Hz slowing in the last minute of the procedure far exceeds the
first minute; a minute after stopping it is back to baseline. At full build-up Fz carries more
2–7 Hz slowing than O1 (frontal predominance). The delta-to-theta balance shifts through the
procedure — theta leads, delta follows — measured on the source's own contribution
(on − off, same seed), since a 1/f background already carries more delta than theta and swamps
the effect otherwise. O1 alpha is reduced but well clear of zero at full build-up. Absolute
amplitudes are not asserted; frontal predominance is scoped to adults.

**Mechanism.** *(non-binding)* Conventionally attributed to hypocapnic cerebral
vasoconstriction from blowing off CO₂; the greater response in the young and the frontal maximum
are the usual clinical correlates. Not asserted — the observable establishes only the time
course, the topography, and the theta-then-delta ordering.

**Check.** `validateEngine.ts`, "Hyperventilation build-up" block — the five checks:
`Fz 2-7 Hz late / early in the procedure (build-up)` (133.7), `Fz 2-7 Hz after recovery, on / off`
(1.00), `Fz / O1 2-7 Hz at full build-up (frontal)` (38.2), `Fz delta/theta contribution, full /
mid build-up (theta first, then delta)` (2.97), and `O1 alpha power at full build-up, on / off`
(0.44).

**Status.** enforced (automated) · **Source.** Claude, 2026-08-17 — drafted by the assistant at
the user's request, recording behaviour the validation battery already guards; the check figures
above were measured this session. Clinical wording not yet independently confirmed by the user.

## 11. Conflicts and open questions

Facts that contradict the engine's behaviour, contradict each other, or are unresolved.
Parked here deliberately rather than silently resolved — a conflict recorded is safer than a
conflict guessed.

### Resolved 2026-08-19 — the `eyes-open` toggle gated mu as well as alpha (contradicted [[IK-007]])

`eyesOpen` in `variants.ts` returned `bandGate: () => ({ alpha: 0.35, mu: 0.35 })`; the `mu` term
attenuated the central rhythm on eye opening, erasing the differential reactivity that separates
mu from posterior alpha. The clinical question was settled in favour of [[IK-007]] (mu does not
react to eye opening) and resolved by deleting the `mu` term, so eye opening now attenuates only
alpha. [[IK-007]] is now enforced by a check — mu-band power at C3/C4 is unchanged across the
eyes-open transition while posterior alpha collapses — and has moved off `proposed`.

### Resolved 2026-10-13 (open since 2026-08-25) — wicket band: [[IK-015]] asserts 6–11 Hz, learningeeg.com says 7–11 Hz

[[IK-015]] claims wicket spikes span roughly **6–11 Hz** ("not confined to the alpha range"), and
that claim is *enforced*: `check('T3 6-7.5 Hz power, wicket on / off (drowsy; widened range)', …)`
asserts a power rise in the 6–7.5 Hz sub-band, and the engine is tuned to produce it. learningeeg.com
(normal-variants chapter) instead calls wickets an "alpha range (usually **7–11 Hz**)" rhythm — its
lower bound is 7 Hz, and it does not describe sub-alpha wicket power.

Both are defensible: some references extend wickets down to ~6 Hz (the mu-like arciform fragment
they resemble runs 7–11 Hz per the same chapter), so 6–11 Hz is a wider-but-not-wrong reading, while
7–11 Hz is what learningeeg teaches. This is **parked, not resolved** — settling it toward 7–11 Hz
would mean changing the entry, retiring/adjusting the 6–7.5 Hz check, and re-tuning the engine's
wicket band, so it is a clinical decision to make deliberately rather than silently. Until then
[[IK-015]] stands as written and stays enforced at 6–11 Hz.

**Resolved 2026-10-13.** eegpedia.org, the owner's second reference, gives "short runs of 6–11 Hz
spikes … usually within alpha frequency range". The two sources bracket the band the same way —
6–11 Hz at its widest, usually 7–11 — so [[IK-015]] stands at 6–11 Hz and the 6–7.5 Hz check stays.

### Resolved 2026-10-13 (open since 2026-08-25) — FIRDA frequency and terminology: [[IK-022]]'s "~1.5–3 Hz" is not a learningeeg figure

[[IK-022]]'s check `check('firda Fz-AVG discharge frequency (LEARNINGEEG: ~1.5-3 Hz)', …)` credits
learningeeg.com for the ~1.5–3 Hz band, but learningeeg's nonepileptiform/rhythmicity chapters give
**no precise FIRDA frequency** — they state only delta (≤4 Hz), and they treat "FIRDA" as *older
terminology*, now "**GRDA with frontal predominance**." The ~1.5–3 Hz figure is clinically standard
(FIRDA is conventionally ~2–3 Hz) but is not sourced from learningeeg, so the label's `LEARNINGEEG:`
attribution overstates the source.

The *clinical claim* of [[IK-022]] (frontally-maximal, rhythmic delta) is confirmed by learningeeg
and is not in question; only the attribution of the specific number, and whether to record the modern
GRDA nomenclature as a synonym, are open. **Parked, not resolved** — fixing it would re-word the
enforced check's label (and optionally the entry's title/claim to note the GRDA synonym), which is an
edit to make deliberately. Until then [[IK-022]] stands as written and stays enforced.

**Resolved 2026-10-13.** The check's label now reads "delta; conventionally 1.5-3 Hz, learningeeg
example 1.5 Hz", and [[IK-022]]'s claim records the GRDA name.

### Retracted 2026-08-28 — [[IK-006]] asserted a bipolar derivation the source does not name

[[IK-006]] read, from 2026-08-14 until today, that the awake alpha background "is read off the
posterior links of an antero-posterior chain — P3-O1 / P4-O2 and T5-O1 / T6-O2". That clause is
**withdrawn**. Two independent reasons, either sufficient:

1. **Not in the source.** learningeeg.com's *Normal Awake* chapter says only that the PDR is "the
   resting frequency of the occipital region when eyes are closed", and that "slower, higher
   amplitude frequencies are found in the back". Its *Montages* chapter names no derivation for
   the PDR. The clause was an assistant-authored specific that was never in the cited material.
2. **Self-defeating arithmetic.** A bipolar link measures the field's *gradient*, not its height.
   With a realistic referential topography (O 100%, P 75%, C 40%) the parietal link carries
   C-P = 35 against the posterior link's P-O = 25 — so the clause asserts the opposite of what a
   correct topography produces.

It was enforced by `check('P4-O2 / C4-P4 alpha power (PDR on the posterior link, not
central-parietal)', …)`, floor 1.2, and satisfying that bound required holding parietal
artificially low. The engine duly did so: a `-0.4` inferior offset on the PDR source (3.8 cm below
O1, off the cortex) left P3 at **20%** of O1 while posterior-temporal T5 sat at **69%**. The
visible consequence was a parasagittal chain carrying no discernible rhythm until its final link,
against a temporal chain that showed it on two — reported by the user across several sessions
before the cause was found. A code comment recorded that widening the field had been "tried and
reverted" because it broke the check, which kept the wrong geometry in place.

Resolved by: retracting the clause; retiring that check; correcting the PDR source to
`extent: S.smearing * 1.5, offset: [0, -0.1, 0]`; and asserting the *referential* topography
directly instead (`P3 / T5` and `P4 / T6` alpha power in 0.5–3), which is the claim the source
actually supports and the one that fails loudly if parietal is starved again.

### Resolved 2026-08-28 — the Gaussian falloff was replaced with an algebraic one

`forward.ts` modelled every source's scalp field as `exp(-d²/2σ²)`. A Gaussian has no algebraic
tail, and at the distances of a real 10-20 array that is not a small error: at the PDR's width
(σ ≈ 4.1 cm) the gain 19 cm away at Fp1 was `exp(-19²/(2·4.1²))` ≈ **2 × 10⁻⁵**. The posterior
rhythm did not reach the front weakly — it did not reach it at all, and every distant field in the
model was carried by whatever source happened to be anchored nearby.

Replaced by `(1 + (r/σ)²)^(-3/2)`: the same peak and near-field width, with a power-law tail going
as `(σ/r)³` — the decay of a dipole's lateral field. The same 19 cm now gives **5.2 × 10⁻²**.

**Measured effect.** `check('posterior / anterior alpha power', …)` went **520 → 68**, and the
check's ceiling came down from the placeholder 600 to **150**. `P3 / T5` alpha reads 0.82 and
`P4 / T6` 0.86, and the two posterior links of the parasagittal chain now carry the rhythm
equally (`C4-P4` vs `P4-O2` = 1.001) instead of the chain showing nothing until its last link.

**A correction to this note's earlier wording.** It previously said real records put frontal alpha
at 15–20% of occipital, "a power ratio near 33", and called the model 16× too steep. That
comparison was not sound: the check measures **raw electrode potentials**, whereas the clinical
figure describes **referenced** recordings, where the reference itself injects a copy of the
occipital signal into every channel. The two are not the same quantity, and no target for the raw
ratio was ever established. The Gaussian's 2 × 10⁻⁵ was indefensible on its own terms — it is not
a physical falloff at any distance — so the change stands, but it should not be read as having
hit a clinical number, and the ceiling of 150 remains a regression guard rather than a claim.

**Two alternatives were tried and rejected**, both recorded in `forward.ts` so they are not
retried. (1) The exact infinite-medium point dipole, `V ∝ (p·d)/|d|³`. It is the more faithful
formula for an unbounded medium and it unifies the radial and tangential cases, but an unbounded
medium gives it a negative return lobe comparable to its own peak spread across the whole head,
which a bounded head does not have. It failed 50 checks — blinks and K-complexes rendered with
inverted polarity, because the far lobe became the column's maximum, and diffuse generators
cancelled against their own return field (GPEDs at O1 fell to 2.5 µV against a 15 µV floor).
(2) A single global conversion of every `extent` from Gaussian σ. The two profiles differ in
*shape*, not merely width — the algebraic one is the tighter out to r ≈ 2.2σ and only fatter
beyond — so no one factor transfers them: ×1.537 (half-width matched) left focal sources too
broad, ×1.0 left diffuse ones too focal, ×1.25 failed in both directions at once. Each source
family's extent was re-derived against its own clinical target instead.

**Still open after this change**, and not resolved by it. (All three have since been closed: the
mu spill by isolating mu's own contribution, [[IK-007]]; the centroid by replacing the metric,
[[IK-030]]; the GTC figure by reading it against the ear instead of the common average,
[[IK-019]].)

- `C3+C4 mu-band, eyes-open / eyes-closed` reads **0.764** against a floor of 0.8. The algebraic
  tail means posterior alpha genuinely reaches C3/C4, so its collapse on eye opening now drags the
  central 8–13 Hz band with it. [[IK-007]]'s check already described this spill; it is larger now.
  How much posterior field *should* reach central is a clinical question, not a parameter.
- `frontopolar / occipital spectral centroid` reads **1.063** against a floor of 1.1 ([[IK-030]]).
  This is structural: raising `AP_EXPONENT_TILT` from 0.20 to 0.35 *and* its clamp from 1.85 to
  2.0 moved it by −0.006, because with the broader tail every electrode averages all sixteen
  background patches and per-patch exponent differences wash out however large they are. Restoring
  a frequency gradient needs a different mechanism — distinct anterior and posterior aperiodic
  generators rather than a per-patch tilt — not a bigger tilt. Both ineffective edits were
  reverted rather than left in place.
- `GTC Cz-AVG clonic / pre-ictal p2p` reads **1.473** against 1.5, and is saturated: widening the
  source 0.7 → 0.95 gained 0.17, and 0.95 → 1.10 gained 0.007.

### Corrected 2026-10-13 — a source audit of every entry

At the user's direction ("IK are not above mistakes, do research to fix them"), every entry was
read against learningeeg.com, eegpedia.org, ACNS 2021 (Hirsch et al., *J Clin Neurophysiol* 38:1)
and the IFCN glossary of EEG terms (Kane et al. 2017, *Clin Neurophysiol Pract* 2:170). Entries are
corrected in place, each with a dated note saying what it got wrong, as [[IK-024]] and [[IK-030]]
were before.

| Entry | What was wrong | Source |
|---|---|---|
| [[IK-012]] | The slow wave after a spike was surface-positive. It has the spike's polarity | IFCN glossary; learningeeg, *Montages* |
| [[IK-015]] | Wickets "absent in relaxed wakefulness"; arches not pointed on the negative side | eegpedia; learningeeg; IFCN glossary |
| [[IK-018]], [[IK-019]], [[IK-022]] | A generalised field's topography asserted on the common average | ACNS 2021 §C.1.a |
| [[IK-021]] | An "8–200 ms" lag; nothing on distribution or rate | ACNS 2021 §C.4.c; learningeeg; IFCN glossary |
| [[IK-022]] | "~1.5–3 Hz" credited to learningeeg; no GRDA name | learningeeg |
| [[IK-025]] | "Generalized" tested between two electrodes; "1–2.5 s" was learningeeg's 1–2.5 **Hz** | learningeeg; ACNS 2021 |
| [[IK-026]] | "0.8–2 s" credited to learningeeg, which says about once a second | learningeeg |
| [[IK-008]] | Observable out of date (the 6 Hz site, the count, how a spike-wave run is read) | — |
| [[IK-003]], [[IK-033]], [[IK-036]] | Observables that no longer described the app | — |

**Read and found sound against the same sources:** [[IK-001]], [[IK-002]], [[IK-004]] to
[[IK-007]], [[IK-009]] to [[IK-011]], [[IK-013]], [[IK-014]], [[IK-016]], [[IK-017]], [[IK-020]],
[[IK-023]], [[IK-024]], [[IK-027]] to [[IK-032]], [[IK-034]], [[IK-035]].

**Found by the same audit, left open, and closed later the same day** at the user's direction
("fix the ones found and not changed"). Each entry named carries the detail:

- The isolated slow wave's timing: 0.4 s after the spike and ~0.7 s long, with no source. Now
  0.12 s after and 0.24 s long, from learningeeg's boxed spike-and-wave figure. The two readings of
  that figure differ, so the number is a middle value; and the slow wave's 0.3–0.8 size is still
  unsourced ([[IK-012]]).
- LPEDs were a single patch under T3. Now a regional field fitted to learningeeg's "Left temporal
  LPDs at 1 Hz", with three checks on the parasagittal chain ([[IK-026]]).
- The tonic-clonic seizure was 4 s + 14 s + a 17 s decrescendo. Now 10 s tonic, 45 s clonic, 35 s
  suppressed, 30 s recovering ([[IK-019]]).
- Mu's prevalence band was 20–50% with the draw at 36%. Now 4–22% and 16% ([[IK-033]]).
- The shared arciform shape tilted its wave. It is an arch now, for mu, wickets and the 14 & 6
  bursts alike ([[IK-015]]).

Found while checking the annotation arrows, and fixed with them: roving eye movements switched on
at full size in mid-swing, a step of up to 40 µV at the source (71 µV on F8-T4 in one record) —
faster than any roving movement ([[IK-036]]). They now ease in over a second.

**Noted, with nothing to change:**

- [[IK-017]] and [[IK-020]] read their rates at `Fz-AVG`, `T3-AVG` and `F3-AVG`. A rate does not
  depend on the montage, so nothing is wrong there; it is noted so that no topography clause is
  added to them on the common average.
