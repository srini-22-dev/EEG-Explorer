# Teaching notes — owner's clinical EEG deck

Notes from the owner's teaching sessions on a deck of real clinical EEGs (8 slides: 4 screen
recordings, 4 still images). The deck itself is **not** in this repository: it is not
anonymised, so it must never be committed. Re-upload it (ideally with names and IDs blacked
out) to continue.

> Scope note: these are working notes. Only what is in
> [INFORMING-KNOWLEDGE.md](INFORMING-KNOWLEDGE.md) is ground truth. Facts promoted so far:
> IK-062, IK-063 (2026-12-11), IK-064, IK-065 (2026-12-14).

---

## Slide inventory

| # | Owner's label | Format | Studied? |
|---|---|---|---|
| 1 | Left posterior head region (PHR) onset, ictal record | Video, real-time scroll, two seizures | Yes (2026-12-14) |
| 2 | Left occipital ictal onset ("left occipital electrographic events") | Video, page jumps | Yes (2026-12-14) |
| 3 | Status epilepticus: generalised periodic spike/polyspike-wave, then left hemispheric focal seizure with secondary generalisation (50–60 s), generalised slowing, then periodic discharges again | Video | No |
| 4 | Burst suppression on thiopentone, inter-burst interval 1–8 s (infusion up to 5 mg/kg/h) | Video | No |
| 5 | Left anterior temporal (sharp transients, apparent reversal at F7) | Still | Glanced |
| 6 | Right mid frontal (sharp waves around F4) | Still | Glanced |
| 7 | Tangential dipole, bipolar montage (inset marked +2 / −20) | Still | Glanced |
| 8 | Tangential dipole, common average (same record) | Still | Glanced |

## Slide 1 — left PHR onset

Longitudinal bipolar, 7 µV/mm.

- **Onset.** Low-to-medium amplitude, faster rhythm (theta–alpha range), smooth and only
  slightly sharp. It grows out of a fairly normal background with no preceding spike train,
  and its amplitude rises over about 30 s.
- **Field at onset.** Broad: all four left posterior rows together. C3-P3 is about as large as
  P3-O1, and T3-T5 is as large as T5-O1, so P3 and T5 take part from the start, not O1 alone.
  This is why it is PHR and not occipital (IK-062).
- **Spread.** Over about 40 s to F3-C3/Fp1-F3, the right posterior rows (P4-O2, T6-O2) and
  Fz-Cz.
- **End.** Slower and irregular, ending in left-sided irregular slowing, which is a postictal
  functional deficit. Rhythmic activity lingers in the right posterior rows.
- **Clinical marker.** Pressed about 40 s after the EEG onset. The EEG led the symptoms, which
  fits an onset in association cortex (IK-065).
- A second seizure follows about 10 min later, with muscle and movement artifact. A marker
  labelled "INDUCTION" appears afterwards; its meaning has not been asked.

## Slide 2 — left occipital onset

Longitudinal bipolar, 10 µV/mm, child.

- **Onset.** Slower (delta–theta), higher-amplitude rhythmic waves with sharp components. They
  emerge from a flatter stretch, then grow larger and more regular.
- **Field at onset.** Concentrated in P3-O1 and T5-O1, the rows that share O1. C3-P3 is clearly
  smaller at first, so "occipital" is defensible (owner's call).
- **End of chain.** O1 is the last electrode of both left chains, so a longitudinal montage
  cannot show a phase reversal there. An occipital maximum appears as the largest last link,
  and a referential view confirms it.
- **Spread.** Forward along the left chains, then to Fz-Cz and the right side.
- **Movement and muscle artifact pages.** These suggest clinical signs, probably from spread.
- **Right occipital runs.** Rhythmic sharp runs at P4-O2/T6-O2 appear on separate pages. They
  suggest the irritative zone may be bilateral. **Not yet classified by the owner.**
- **Bad electrode.** C4-P4 carries constant fast noise throughout, probably from an electrode
  (C4 or P4).

## Principles the owner taught (2026-12-14)

1. **Recognising a seizure** (now IK-064). What matters is a clear change in morphology and
   frequency, then spatiotemporal evolution, after artifacts and benign variants are excluded.
   - The exact frequency is not important.
   - Onset and offset can be abrupt or gradual, in focal and generalised seizures alike.
   - A typical absence starts and stops abruptly; a gradual onset or offset means atypical
     absence.
   - The ACNS 10 s criterion holds. An evolving pattern shorter than 10 s is checked clinically
     by asking about an aura.
2. **Onset patterns vary** with the region and the pathology (sclerosis, focal cortical
   dysplasia, tumour). There is no single onset template.
3. **Zones** (now IK-065). The scalp shows the ictal onset zone regionally and possibly late.
   It is not the epileptogenic zone. EEG and symptom onsets can come in either order:
   - a convexity onset in association cortex can show on the EEG before any symptom;
   - a small, deep or eloquent onset can give an aura before any scalp change.
4. The 6–10 cm² cortical-area figure applies to **interictal spike** detection, not to seizure
   onset (owner).

## Open questions and next steps

- How should the right occipital runs on slide 2 be classified: independent seizures, BIRDs,
  or interictal?
- What does the "INDUCTION" marker on slide 1 mean?
- Should the control panel's "Focus" option be renamed, given IK-065? (Open, not asserted.)
- Simulator gaps (decisions for the owner):
  - there is no posterior or occipital onset toggle (IK-062 cannot be shown);
  - there are no gradual onsets, atypical absence or sub-10 s evolving events;
  - there is no tangential dipole.
- Next session: study slides 3–8.

---

## Session 2026-12-16 — phone photos of a real record (not from the deck)

### Photo 1: vertex waves in sleep (now IK-066 to IK-069)

- Claude first read it as bilateral parietal epileptiform discharges. The owner read vertex
  waves: the patient was asleep, the field is central and expressed on both sides. The owner
  was right. Claude's error was taking the largest bipolar rows (Fp-F, P-O) as the field's
  maximum, when in a bipolar chain the largest rows mark the field's edges (IK-003, the flat
  top).
- The owner's principle (IK-066): scalp EEG suggests, it does not confirm. Recognition is a
  clinical judgement from converging context, not a numeric threshold.
- Features confirmed by the owner:
  - single, in irregular series, or random, with no relation between successive waves
    (IK-067);
  - a steep sharp component then a slower return, every wave a different shape, rows not
    copies of one waveform, and a field that shifts from wave to wave (IK-068);
  - the field grows with amplitude: small waves stay central, large ones reach Fp and O
    (IK-069).
- Rejected by the owner: a build-up across a series; smaller in-between waves; a fast burst
  before the series.

### Finding: the simulator draws cartoon vertex waves

Put beside the real recording, the simulator's vertex wave passes every field and polarity
check but does not look real:
- one smooth formula, only scaled and stretched;
- one time course copied to every channel, so Fz-Cz and Cz-Pz are near-exact mirrors;
- added on top of an unchanged background;
- one wave about every 8 s.

The cause is the shared design (`synchronousPatches` in `engine/forward.ts`: one time course
through one fixed field), used by about 20 patterns. These include K-complexes, slow waves,
lambda, spike-wave, the generalised and temporal seizures, FIRDA, triphasic waves, GPEDs and
LPEDs. The gate checks field, polarity, ratios and durations, but nothing about wave-to-wave
variability, channel-to-channel shape, or interaction with the background. That is why it
passed.

The owner's stated goal: realistic EEG, not aesthetically pleasing cartoon waveforms.

Agreed order of work:
1. Knowledge-base entries in words (done for vertex waves).
2. Checks for the missing qualities.
3. Change the model.
4. Compare against more real pages, row by row.

### Photo 2: open

A sudden run of rhythmic waves, roughly 3–4 Hz, maximal frontally, with fast activity riding
on it, starting and ending with large deflections across the whole head. Claude's
differential:
- eyelid flutter;
- generalised spike-wave;
- eyelid myoclonia with absence (Claude's leading suspicion).

The owner's reading has not been given yet.
