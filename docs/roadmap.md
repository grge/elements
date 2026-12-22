# Roadmap

What to work on, decided by what elements is for and the principles in the [README](../README.md).
*Next* is the plan, in order; *Later* is what comes after it; the rest is everything else that is
open, by area. The evidence behind the plan is in [review-notes.md](review-notes.md); how things work now is in
[architecture.md](architecture.md), and the target they move toward in [map.md](map.md). Done items leave this page (git history, design.md and book.md
keep what was built and why).

## Next

Five phases, in order (December 2026, George). The target is [map.md](map.md): words, modules and
theories on one side; planes, models and views on the other; one library of modules read in a
chosen plane, with no books. Each phase moves the code toward it.

The foundations work before this is done and recorded in [foundations.md](foundations.md):
- modules and strata;
- the module as the unit of content;
- Pasch and the side words;
- checking by module.

The order module stops at the blocked list. That list needs case splits, sizes or existence, not
more sides (*Later*).

### 1. The map in the code

A refactor. Every verdict, figure and bench count stays the same, and the suite and the bench are
the test of each step.

1. **Names and the library**: done (December 2026).
   - `kb/` is now `logic/`, `geometry/` is `figure/`, and the `.geo` files are in `library/`.
     `verdict.ts` and `pageCheck.ts` are in `standing/`. `evidence.ts` followed in step 5, since the
     planner used its margin.
   - `library/contents.json` lists the modules in order, and names the neutral theory until phase 2
     works it out. (Gone with the new library: the order is worked out from the modules' needs.)
   - `language/library.ts` is the one loader: the app, the worker, the tests, the bench and the
     scripts all go through it, `extra/` included.
   - There is no book type. `scripts/books.ts` became `scripts/theories.ts` (and in step 5
     `scripts/standing.ts`).
   - Tests hold the files to the order and the order to uses.

   The suite (1052) and the bench are unchanged.
2. **The word table and depiction**: done (December 2026).
   - `figure/relations.ts` is split in two:
     - `figure/words.ts` holds each word's meaning, written over a plane's measures, and what the
       planner reads of it;
     - `figure/depiction.ts` holds how a word is drawn, and its marks.
   - The measures are in `planes/plane.ts` (the interface) and `planes/euclidean/measure.ts`, which
     took the formulas.
   - `circle` is in depiction only: it is read and measured through its definition.
   - `right` keeps a meaning, because evidence measures a right angle directly: its definition brings
     in a point of its own.
   - Flips (`supplementary`) and differences (`eq-turn`, `eq-ratio`) come from the engine's proven structure.
     That gives `eq-ratio` the turn's reversal and pairs, which the table had left out.

   The suite and the bench are unchanged.
3. **The plane interface, with the Euclidean plane behind it**: done (December 2026).
   - **`planes/plane.ts` is the interface.** A plane supplies:
     - its measures;
     - its tools: which loci its ruler and compass give, and each as curves;
     - its domain: sampling, and where the solver's restarts begin;
     - the solver's energies;
     - its models.
   - **`planes/euclidean/`** has the Euclidean plane's, moved out of the planner and the solver.
   - **`planes/substrate.ts`** has the curves: lines, rays and circles, where they meet, and how a
     point sits along one.
   - **The word table says which loci each word's facts give**, as shapes of fact in
     `figure/loci.ts`. It also says which measures are equations, and which checks choose an order
     or keep points apart. The right angle is one of eq-angle's loci.
   - **`construction.ts` is now `figure/planner.ts`.** A plan carries its plane. The planner and the
     solver name no word and compute no geometry of their own, and `tests/planes.test.ts` holds
     them to it.
   - **Deferred:**
     - Möbius maps and motions come with the disk and the half-plane (phase 2), where they are first
       used.
     - The evidence's margins (`distinct`, `triangle` by name) move with it to `standing/` in step 5.

   The suite (1052, and the 12 new tests) and the bench are unchanged.
4. **Pens over figure objects**: done (December 2026).
   - **A plane's pens** (`planes/plane.ts`, `Pens`) say what the figure draws through its points, as
     curves and arcs of the substrate (`Arc`): the line through two points, the finite line between
     them, a circle about a centre, and the circle through three points. The Euclidean plane's are in
     `planes/euclidean/pens.ts`.
   - **`figure.ts` and `scene.ts` ask the pens** for the figure's circles, lines and finite lines, and
     the directions an angle's arms set out in. A plan's plane reaches the diagram's scene.
   - **Curved lines and finite lines** (the disk's) are rendered from phase 2.1, which brings the
     first plane that has them. Until then the scene leaves them out, and says so.

   Every defined word's page draws as before: its scene is the same to a millionth of a millionth
   of a pixel. The suite passes (1067, with the planes tests).
5. **Satisfaction and reach**: done (December 2026).
   - **Satisfaction** (`standing/satisfaction.ts`). Every axiom is sampled in every plane. An axiom
     is every rule of a module but a definition's own clause, and each is read as a claim, its head
     from its body.
     - Equality's laws are logic.
     - A rule concluding `false`, or that two points are one, holds when no figure of its body can
       be drawn with its points apart.
     - A body the planner cannot draw is drawn by the solver.
   - **The Euclidean column is pinned** (`tests/standing.test.ts`). Every module holds. Of 203 axioms,
     every one holds but Pythagoras by turns, whose quarter turn no figure draws (*Later*).
   - **Reach.** A ✓ keeps the modules its proof rests on (`logic/modules.ts`, `proofModules`).
   - **`scripts/standing.ts`** reports satisfaction in every plane and each ✓'s reach. With
     `--recheck` it checks again, in the named theory, the lemmas whose proofs reach beyond it. It
     replaces `scripts/theories.ts`.
   - **The evidence check moved to `standing/`.** It takes a plane, and its margins come from the
     word table (`apart`).

   The suite passes (1075, with the new tests). The bench is unchanged, with and without witnesses.
   Phase 1 is done.

### 2. The hyperbolic plane

The second plane, and the test of the map.

1. **The hyperbolic plane in the disk** (medium).
   - Done (December 2026):
     - **The disk's measures** (`planes/hyperbolic/measure.ts`): distance, side, the foot along a
       line, angle, area as defect, and where two lines meet. Each moves its figure by a motion of
       the disk, so that a point of it is at the centre.
     - **Möbius maps** (`planes/mobius.ts`).
     - **A word's meaning is chosen by the measures a plane has.** Each meaning says what it uses
       beyond the common measures; `otherwise` lists further meanings, and `meaningOf` picks the
       first the plane can measure. `eq-turn`, `eq-spread` and `concyclic` have no meaning in the disk,
       and `parallel` there means not meeting: a condition, not an equation.
     - **The disk's tools** (`planes/hyperbolic/tools.ts`): line, circle, bisector, perpendicular,
       rays at an angle, and the angle's bisector. Each is worked out with its point at the centre and
       carried back by a motion. There is no parallel ruler and no Thales circle.
     - **Arcs in the substrate,** and curves clipped to a rim (`clipToRim`). In the planner, a domain
       with a rim bounds sliders along arcs, reads orders along them, keeps meeting points and free
       points inside, and holds a dragged point just within.
     - **Sampling inside the rim,** with the solver's energies over the disk's measures (numerical
       gradients, the gauge by the disk's motions, every point confined), and its pens.
     - **Every neutral word draws in the disk,** all 23 of them, inside the rim with every fact
       holding (`tests/hyperbolic.test.ts`). The Euclidean bench is unchanged.
     - **The disk on the page.** The scene runs lines from rim to rim and draws a curved line or
       finite line as an arc, by its chord and bulge (`arcPath`). Ticks sit at the arc's middle, the
       rim is drawn faint, and the view fits the whole disk; the diagram and the thumbnails render
       it. The Euclidean scenes are unchanged, every page compared.
   - **The foot of a perpendicular** (19 December): with no Thales circle, the disk draws it by
     dropping the perpendicular (the `drop` locus). `bisector-feet` draws.
   - Still to do: existence only as far as the disk needs, since perpendicular bisectors can fail to
     meet there.

   *Done when* the neutral modules' figures draw in the disk.
2. **A plain plane switch**: done (December 2026; brought forward so the disk can be played with as
   soon as it draws).
   - **The settings pane's "Plane"** reads the page in the Euclidean plane or the disk, and is
     remembered in the browser.
   - **The workspace plans in that plane.** A fact whose word has no meaning there is unread, and the
     page says so (`inPlane`, extraction.ts).
   - **The figure's marks** come from the library lemmas whose proofs rest within the plane's theory,
     merged by the plane's own rules. In the disk I.5 marks a figure, and I.34 does not.
   - **A ✓ shows grey in the disk** when its proof rests beyond the disk's theory, with a note naming
     the modules. The checking worker sends each ✓'s reach.
   - **The library lemmas' reaches** are in `library/reach.json` (`scripts/standing.ts
     --write-reach`), held to the library by a test.
   - **The disk's theory is, for now, the neutral list and the modules of definitions only**
     (`standing/theory.ts`). Step 3 measures it.
   - **The contents' thumbnails** stay Euclidean.

3. **The matrix in two planes**: done (December 2026).
   - **The disk's column.** The neutral modules hold. `parallels` fails, with Playfair's
     counterexample drawn inside the rim. Pythagoras and the intercept theorem fail, so `quadrance`
     and `ratio` are mixed. `turns` and `concyclic` cannot be read there.
   - **Area divides.**
     - `area` keeps equal area as an equivalence, congruent triangles and cutting, and holds in both
       planes.
     - The shear (I.37) and the median (I.38) are a page of their own, `shear` ("Triangles between
       parallels"), which owns no words and fails in the disk.
     - `complements` moved to Parallelograms. The bench's work rose from 10.80M to 11.58M (75 proved,
       as before), the shear's rules now waiting in the middle search level.
   - **The matrix** is in `library/satisfaction.json` (`scripts/standing.ts --write`), pinned in
     `tests/standing.test.ts` and held to the library there. (Since 2026-12-22 it is the discovery
     record, `library/discovery.json`: a verdict for every module, meaningless and empty told apart,
     and a theory of the modules that hold whose needs do too.)
   - **A plane's theory is read from it** (`standing/theory.ts`): the modules that hold, and those of
     definitions only whose words the plane can read.
   - **The neutral theory is worked out** as the theory the two planes have in common, which now
     includes area. The list in `contents.json` is gone.
   - **Evidence and satisfaction read a fact with no meaning in the plane as unread.**

4. **The hyperbolic module**: done (December 2026).
   - **`hyperbolic.geo`** ("The hyperbolic plane") holds two axioms: no rectangles (`false` given four
     right angles round a quadrilateral), and similar triangles are congruent. It owns no words. In
     the library's order it comes just before `parallels`, the branch the map describes.
   - **The matrix:** both axioms fail in the Euclidean plane (the planner draws a rectangle, and
     similar triangles of two sizes), and hold in the disk. The module is in the disk's theory only.
   - **The library is read as a plane's theory, not as every module together,** since the two
     branches contradict each other.
     - The page checks its `?` lines with its plane's theory (`checkingKb`).
     - The thumbnails are drawn with the Euclidean theory.
     - A proof kept from an earlier check is replayed only if every module it rests on is present.
     - The tests' `libraryRules` are the Euclidean theory, read from `satisfaction.json`; `allRules`
       is every module.
     - The script and the reach test find a lemma's proof in the Euclidean theory, else in the
       disk's.
   - **`false` is no longer read as a defined word** (logic/definitions.ts), nor are its clauses taken
     as a definition by satisfaction: each is an axiom, sampled. The bench is unchanged in proofs and
     work (75 proved, 11.58M), with slightly fewer derivations.

5. **Standing in two planes**: done (December 2026).
   - **The sort** is in foundations.md, *Standing in two planes* (`scripts/standing.ts --recheck`).
     Of the 32 lemmas the neutral theory can state whose proofs reach beyond it, 2 prove there by
     another proof, 24 fail in the disk and are Euclidean (with counterexamples), and 6 hold in both
     planes with no neutral proof yet. Those six are listed as work: I.33, the midline, the chord's
     foot, the two tangents (twice), and the inscribed triangle.
     All but I.33 and the midline were proved on 19 December (foundations.md, *Standing in two
     planes*).
   - **A page's evidence is sampled in its plane,** and in the disk I.34 is ✗.
   - **A page's own rules are not assumed** in a plane whose theory leaves its module out, and the
     page says so.
   - **An axiom being read marks its figure,** in planes that have its module.
   - **A written proof's construction steps are drawn in the page's plane.**
   - **Left to the redesign:** showing a ✗'s counterexample, and how axioms' standing shows (map.md,
     *Open questions*).

6. **The half-plane, a second model**: done (December 2026).
   - **A plane's models** are now Möbius maps from its planning model: the disk is the identity, and
     the half-plane is the Cayley transform (`planes/mobius.ts`, `cayley`).
   - **The figure is planned in the disk either way,** and shown in the chosen model. Points are
     carried by the map, and lines, finite lines and circles through three of their points. An
     arm's direction is turned by the map's derivative, which keeps angles, so the marks stay true.
     The rim is drawn as the model shows it: a circle, or a line with the plane's side washed.
   - **The view fits the figure as the model shows it.** A point dragged in the half-plane is mapped
     back into the disk.
   - **The settings pane's "Model"** chooses the disk or the half-plane.
   - **Not done: recentring by motions as a view.** The machinery is there (the disk's motions), but
     the gesture is an interface decision, left to the redesign.

### 3. The affine plane

Done with the reorganisation's step 4 (December 2026), and the projective plane with it: both are the
Euclidean picture read with fewer words (`planes/affine`, `planes/projective`). Lengths, angles, order
and area are measures only some planes have; the affine plane reads equal lengths and angles as slides
and half turns. Its planner slides a segment to a new end, or halves it. Its equal angles, turns and
ratios have no locus yet; discovery draws those with the solver (question 36), and the drawing
checklist (`library/drawing.json`) lists them. The theories discovered are the proposal's lists. The
plan as it was:
- words with no meaning there, said so on the module;
- the parallel ruler as a tool;
- ordered affine modules, written so that parallelograms and midpoints no longer lean on length.

What it splits feeds the reorganisation. The sphere could follow, with separation in place of
order, if wanted then.

### 4. The reorganisation

Under way (December 2026). The decision register settled it, and its order of work is followed:
the engine changes, then `needs`, chapters, plane files and discovery (both on main), then the new
library (branch `new-library`): about sixty modules with their needs, ten chapters, each lemma proved
from its module's scope. What the planner cannot draw yet is listed (`library/drawability.json`; by plane and word,
`library/drawing.json`).
Then the planner (question 37): a right angle is placed from its definition, an angle equal to its own
supplement (the perpendicular at the vertex, or the circle on its arms), which takes the undrawn lemmas
from 98 to 45, none of them right angles; the square's equal sides moved to its right-angled corner,
so that its own facts place it. Then the affine and projective planes (phase 3, above). Next, the
interface (questions 41, 42 and 55).

The ledger ([consolidation.md](consolidation.md)) is worked through with the matrix and every
lemma's standing in hand:
- modules split where planes disagree, until no cell of the matrix is half true;
- the library's order, curated so that what holds in more planes comes first, branching at the
  parallel postulate;
- names, and where each thing lives; the words `circle` and `concyclic`, `right`, `supplementary` and
  `eq-spread`;
- which words are primitive and which defined;
- which rules are axioms and which theorems, with proved lemmas adopted as tools
  ([tools.md](tools.md), option B), which is how the axioms that are Euclid's theorems would be
  demoted;
- which construction words are descriptions and which are problems;
- what a reader sees of a proof.

Two things make it safe:
- The tests: every lemma must stay ✓ (the stress test, *Beyond the book*, left with the earlier book's words).
- The index and graph views, which show the vocabulary and what rests on what.

### 5. The interface redesign

Built on the map:
- the library read in a plane, with each module's state, and the order folding away what fails;
- plane and model as views;
- verdicts per plane, with their counterexamples;
- plane pages and the atlas;
- word pages across planes;
- plates;
- givens the reader chooses.

How these concepts sit together on the screen is decided here (map.md, *What the interface must
offer*).

## Later

After the five phases, in no order:
- **Existence**: construction steps that become rules. It would prove angle-side-angle, and let the
  hyperbolic plane's two parallels through a point be said directly.
- **Further planes**:
  - the sphere and the elliptic plane, with separation;
  - the inversive plane, with ∞ and `concyclic` as a primitive;
  - the projective plane, with lines as objects;
  - finite planes, checked by enumeration (map.md, *The planes one by one*).
- **Conic pens**: for Klein's disk, the globe and conics generally (below).
- **Motions as objects, and ideal points**: the modular group in the half-plane.
- **The algebraic lens**: measures read as polynomials.
- **Inequalities**, the second foundational gap: no `<` in the book. They would serve:
  - I.6, I.7 and I.16–25, with the triangle inequality (foundations.md, *What it teaches*, 6);
  - I.39–40 and the windmill's acute angle, from the blocked list;
  - angle sums: below two right angles in the disk, above them on the sphere.
- **Cases**: proof by cases, which Horn clauses cannot do (*Open questions*, cases; foundations.md,
  *Not sides*). Waiting on it:
  - side-side-side and III.20, from the blocked list;
  - chapter 1's circumcentre (x between c and d, or beyond d);
  - the shear and the median;
  - Pasch's "one side, the other or the line";
  - the case splits of E's proofs.
- **The quarter and Apollonius' median law**, quadrance's laws with coefficients, which one additive
  word cannot express. They would prove III.14 with the halves derived. Wanted: a way the engine could
  discover them from rules, not a declared linear form. The same question as Ceva and Menelaus: a
  product of three ratios is a 12-place word, a sum of three differences (book.md, chapter 7).
- **Conics.** The parabola is nearest: its definition can be written today, and its first theorems
  (the tangent bisects focus and foot; the reflection) look within reach. It needs drawing: a conic
  curve, a locus on it, its meetings with a line. The ellipse and hyperbola need length sums or ratio.
- **Signed area**: area with a direction, additive and free of sides as turns are, on the same lattice.
  For the deferred sums of areas (II.14, I.48).
- **The pentagon and fifteen-gon** (IV.10, IV.11): the golden triangle's proof needs III.37 and runs
  past its budget.
- **A quarter turn as a locus**: `eq-turn b a b c b c b a` is not placed, so the rule that takes it to
  `sum-of-squares` has no figure for numeric evidence. Planner work, for turns.
- **Words no plane draws yet** (the drawing checklist): `off-circle`, `touch`, `eq-cross-ratio`,
  `harmonic`, `separate` and `conic` everywhere they are read, and the disk's `limiting` and `horocycle`.
  They are measured, so claims about them are checked, but nothing places a point by them.
- **Proofs not explained yet**: six book lemmas are proved whose proof the engine cannot write out,
  or writes with a step read through the equality being proved. `proof.test.ts` lists them.
- **Hypotheses not shown consistent**: Pascal's and Pappus's lemmas (`hexagon-crossings`) are proved, but
  no figure of them is drawn and the search for a contradiction runs out of its budget.
- **Marks.**
  - One interface for marks, once there are enough cases: each level adding or restyling after its
    body has drawn, never deleting.
  - A mark for equal ratios.
  - A mark for quadrance (Byrne's squares, or Wildberger's own way: look closely first).
  - A class that tiles a figure shown as what it is; Byrne fills a square where we hatch its half.
- **Layout.**
  - Labels placed in the widest gap at their point.
  - Disconnected parts of a figure placed so they do not overlap.
- **The interface**: givens the reader chooses, Byrne's fills, overlapping figures.
- ***Beyond the book*'s cases, adapted** (George, December 2026): the stress test left with the
  earlier book's words (it is in git at b34fa66, `src/library/extra/beyond.geo`). Its lemmas are to
  come back in the new words, as a regression set or in the modules they belong to.
- **An extra clause on a defined word takes about 2 s**: the knowledge base proves it follows from
  the definition, with the whole library. To look into (George).
- **Speed, if pages need it**: lazy theories (bridges in only on demand); one closure for lemmas with
  the same hypotheses; fewer, less overlapping rules (the book's business).

Not now, each back if a chapter or an experiment needs it: composing plans per definition; a change of
logic (*Open questions*, below). Not a candidate: spread, Wildberger's other measure. Turns do the
angle chasing linearly and with direction; spread's strength is metric laws of products.

## The book

The chapters and what they wait on (book.md has each chapter's plan and notes):

| Chapter | State |
|---|---|
| 1, length | written |
| 2, angle | written; spreads set aside |
| 3, direction | written, with the midline, and turns after the postulate |
| 4, area | written, Euclid's way without sums, to Pythagoras and squaring a triangle; II.14's proof and I.48 wait for sums |
| 5, circle | first draft (November 2026): chords, tangents, turns in a circle, with `concyclic`; III.14 waits for the quarter, III.20 for the Euclid book |
| 6, ratio | first draft (November 2026): `eq-ratio` (a difference of logarithms, solved as turns are), the intercept theorem, similarity by turns; parallels, the midline, the medians, crossing chords, the angle bisector, the mean proportional |
| 7, regular figures | first draft (November 2026): the square and the hexagon's triangle in a circle; trisecting, the fourth proportional, the golden section; the pentagon and fifteen-gon wait for III.37 |

### Open questions

The big ones change the logic, so they follow the README's last principle: taken up when a chapter
cannot be written honestly without them, and designed as a whole.

- **Sums.** The angle sum (I.32), additivity of area (II.14, I.48) and products of ratios all add.
  Chapter 4 went Euclid's way, sums as figures cut into parts, and stopped where two sums of one figure
  must be compared. The common notions are now written three times (segments, angles, areas) in one
  shape, which is the shape of a relation the engine could recognise as additive, proven from its rules
  as equivalences are and solved by linear arithmetic over its classes. The alternative is Horn
  clauses through auxiliary constructions, as Euclid does. A hyperbolic area chapter (area as angle
  defect) needs sums too.
  The plan (November 2026): sums are of turns (`eq-turn`; architecture.md). A turn is the difference of two
  lines' directions, so its facts are linear equations mod a half turn; the engine is to prove from
  `eq-turn`'s rules that it is such a difference (an equivalence closed under exchanging middles), and
  a linear solver attached to the store turns its facts into equations and shares merges with the
  union-find, as SMT solvers share equalities. No sum word is needed for the circle's theorems;
  `add-turn` only if a theorem's turns do not chain. Undirected `add-angle`, with sides, is the Euclid
  book's. Built for angles. Still open: sums of areas (II.14, I.48) and of lengths (half
  of equal chords is equal: III.14), which are not differences of directions; the lattice could take
  them if an area or length relation is recognised as additive, but what makes one so is undecided. The step to accept deliberately: the solver sees directions no line of the figure has.
  Named quantities (`∠bac + ∠abc = …`, a change of language) only if statements with points alone
  read badly. Built with step 3's store, if step 2 shows the need.
- **Cases.** Horn clauses cannot split cases, and the least-model meaning depends on that. Waiting on
  them: the circumcentre; the shear and the median, axioms because Euclid's proofs split on where the
  apexes fall; every trivial case a `distinct` hypothesis excludes. Either stay with Horn clauses and
  state cases as lemmas joined by a covering one, or extend to coherent logic (disjunctions and
  existentials in heads, as provers such as ArgoCLP use), at the price of a lemma's meaning no longer
  being one least model. The one fork that changes what a lemma means.
- **Sides of a line.** The figure knows which side a point is on; the logic does not, so every proof
  across a line was told by a crossing point in its hypotheses. Done as far as sides go: the
  inventory, System E, the side words (`same-side`, `other-side`, `inside`) and Pasch are in
  foundations.md, and what is left needs cases, sizes or existence (*Later*). Options as first weighed:
  - `same-side` and `opposite-side` with their own axioms, as `between` has, following the
    diagrammatic consequences of Avigad, Dean and Mumma's system E (2009). Tarski defines the same two
    relations by exactly our crossing. Much is Horn; Pasch and "one side, the other or the line" need
    cases. "The same side" is a sameness with two classes, so it could be a chapter's sameness.
  - Spreads (`eq-spread`, in the engine, set aside for chapter 2) or full angles (Chou, Gao and
    Zhang): neither tells an angle from its supplement, which makes I.29 side-free and would collapse
    chapter 3's alternate, corresponding and same-side bookkeeping into one statement. Worth trying
    on chapter 3 first.
  - Meanwhile the figure could offer the side facts it shows as candidate hypotheses, never as proof.
- **The axioms taken for now.** Side-side-side, angle-side-angle, the shear, the median, I.29 with the
  postulate: each an axiom because its proof needs sides, cases or sums. For a reader they are fine
  when the book says so; as the logic grows, keep them in one list and pay them back where it can.
- **Hidden points in lemmas.** A definition's auxiliary points cannot be named from outside, so a
  lemma about one writes the definition out. Wider signatures, or leave it. (The parallelogram's
  diagonals no longer need it: its definition says sides, and the lemma names the crossing as a
  hypothesis that Pasch places.)
- **Lines and circles as objects.** `parallel a b c d` talks about lines through point pairs; a line
  object would read better and suit other geometries. Not needed yet.
- **Comparisons of size**, for the triangle inequality and Euclid I.16–25.
- **Which pages are Euclid's constructions.** Three things that came apart with `right` (November
  2026): what the clauses mean (the logic); how the figure is placed (the planner, by any method:
  carried lengths, copied angles as measured rays, perpendiculars, Thales, areas by their height, the
  solver as a last resort); and whether the clauses *are* a ruler-and-compass construction. The
  steps list blurs the second into the third: it shows the planner's route as if it were the
  construction. `right` is a definition (Euclid's own, definition 10), whose d need only exist;
  `perpendicular` is a construction (I.11), whose points are the method. A check would tell them
  apart: plan with Euclid's moves only (a line through two points, a circle about a point through a
  point, where they meet, any point on one; `plan(model, { euclid: true })`) and say on the page
  whether the figure still draws. Measured: 25 of the 39 pages that draw pass. Chapter 1 passes but
  for `eq-length`; chapter 2's constructions pass (`bisect`, `bisect-angle`, `perpendicular`,
  `drop-perpendicular`) but `copy-angle`, which carries lengths rather than transferring them (I.2,
  I.22); chapters 3 and 4 pass nowhere, since `parallel-through` is built on `copy-angle` and the
  rest are written with the relations `parallel` and `right` rather than constructions of them. The
  relations' own pages fail, rightly. To settle:
  - What is given. Euclid's problems say ("on a given straight line"); a definition does not.
    `midpoint m a b` passes only because the planner takes m and a as given and doubles a-m to b;
    that is not I.10. Givens are the points that take up the figure's freedom (all of it, no more; a
    point on a given line takes one degree), and `plan(model, { free, euclid: true })` already
    answers for a given set. A pass means the clauses spell out a construction from those givens; a
    fail only that they do not (whether one exists at all is algebra, not the planner's question).
    Different givens are different problems (an angle's trisector from the angle is impossible, the
    angle from its trisector easy). Ideas:
    - Try every set of givens and report which work ("from a and b, a construction; from a and m, a
      doubling"): a few hundred plans for the windmill, well under a second.
    - Let a reader choose the givens in the figure (*Interface*, givens the reader chooses).
    - Let the book say them, as Euclid's enunciations do: a line in a page's doc comment such as
      `# given a b`, read and handed to the planner. It is part of the problem's statement, read by
      the reader as prose, not a hint to the engine.
  - How the page says it: a mark on the page and in the contents, perhaps the steps list read as
    Euclid's construction when it is one.
  - Whether the book should then write more constructions where it now states relations (drop-corner
    with `parallel-through` rather than `parallel`), trading readability for a page that passes.

## The workbench

**Three lenses on one theory.** The Horn clauses are the theory; a geometry gives it models, each seen
three ways:

- **constructive**: loci, intersections, ruler and compass (the planner and the figure);
- **numeric**: residuals on sampled configurations (the solver, the checks, evidence and witnesses);
- **algebraic**: the same facts as polynomials, decided by Gröbner bases or Wu's method (Chou proved
  hundreds of Euclidean theorems this way). It proves what forward chaining cannot (facts needing case
  splits), and its non-degeneracy conditions ("provided a ≠ b") are the `distinct` hypotheses the book
  already writes. Rational trigonometry (quadrance, spread) makes every relation polynomial. A lemma
  `? H: B` is ideal membership; unfolding a definition's auxiliary points is elimination. It covers
  only the equality fragment (order is not algebraic), and proves generic truth over the complex
  numbers. What it would add, in order of value: an oracle while writing chapters (✗ as "true provided
  a ≠ b" versus "false"); a cross-check of `distinct` hypotheses; loci as curves, conics included; why
  a figure has no construction (a cubic in Wu's form, angle trisection); discovery of coincidences,
  certified. First step, before building anything: translate chapter 1's lemmas without `between`
  into polynomials, run Wu and Gröbner offline (sympy), and compare their conditions with the book's
  `distinct` hypotheses. JavaScript has no mature Gröbner library; giac has a WebAssembly build.

**Sibling books.** Chapters 1 and 2 use no parallel postulate, so a **hyperbolic** book in the Poincaré
disk can share them and fork at the postulate: the same propositions, the same ✓ (setting clauses
aside and re-checking would show it; *Skipped*, above). Its lines are arcs meeting the boundary at right angles and its circles Euclidean
circles with shifted centres, so every intersection is one the planner already makes. A **spherical**
book needs its own axioms from chapter 1 (antipodal points share many lines; `between` changes). A
**rational trigonometry** book would sit beside the algebraic lens.

**The geometry as a plug-in.** Now *Next*, phase 1 (map.md): the word table (`words.ts`) holds each
word's meaning over a plane's measures and its reading by the planner, and depiction (`depiction.ts`)
how it is drawn. Still outside them: loci and condition counts (`lociFor` and `countEquations` switch
on word names) and the solver's energies, which phase 1.3 moves behind the plane interface.

## Logic

- **Show a ✗'s counterexample**: clicking the mark draws the figure that breaks the lemma, the failing
  fact marked. Lemmas whose head introduces points of their own get no evidence yet: they need a
  witness search.
- **Fixed: sampled figures always took the same crossing** (found 19 December 2026, fixed 22 December).
  `search` took the first branch that satisfied the facts, so every figure from `configurations` chose
  alike, and a claim false only for the other crossing read "holds in all 24 sampled figures". Now each
  sampled figure starts its choices at random, seeded by the plan (`search`'s `starts`); the drawing on
  screen still prefers the first way. The example, `? eq-length a e c d: triangle a b c, eq-triangle a b
  d, eq-triangle b c e`, is now ✗ (tests/evidence.test.ts). Sampling the axioms again
  (`scripts/standing.ts --write`) changed nothing.
- **Proofs** (built November 2026, [engine.md](engine.md)): every ✓ carries the proof the engine
  found (not shown: consolidation.md, *What a reader sees of a proof*); proofs an author writes as `?` lines in a lemma's body, with
  constructions checked on the figures; proofs kept and replayed instead of searched again; the
  search made by the matching core (`core.ts`). Later, when we come back to the engine:
  - **Kept proofs in the browser's storage,** so a reload or a new session replays instead of
    searching. Today they live in the checking worker's memory, by the lemma's text. Stored, a
    proof's rules go by their text and are resolved again on load (`checkByReplay` already matches
    them so); a size cap and a way to clear them are needed.
  - **A page's lemmas checked in parallel workers.** They are independent, so a pool of workers is
    a multiplier on top of the core; the kept proofs would then be shared through storage.
  - **More speed in the core.** It is 6.7× `Saturation` (review-notes.md, *The matching core*),
    against the spike's 10× without solvers. The solvers are the place to look: the lattice is
    sparse maps reduced row by row; dense arrays, or reducing a query once per equation rather than
    per atom, may pay. The profile has no single hot spot left, so measure before building.
- **Lemmas promoted by profiling** (an idea, November 2026; after the current engine work). Profile
  the extracted proofs for steps an earlier lemma would give in one go: chapter 1's equal radii,
  `transfer`, `cut` and `parallel-through` would each shorten 16 to 22 later proofs. Promoting the
  profile's picks to rules of the search gained nothing and cost 6 to 7%. A lemma shortens a proof's
  depth, and the search's cost is its breadth (3 to 5 rounds). Worth more:
  - **citing lemmas in found proofs,** where they apply, for the reader (option A of tools.md);
  - **promotion revisited** if searches become deep, once rules are cheap in the new core, and only
    as a second pass that cannot lose a proof.
- **Show the recognised status** of each predicate: defined (by which clause) or open, and any
  recognised equivalence, substitution or symmetry.
- **Replace the `__object__` bootstrap** the checker uses for a lemma's head-only objects with an
  explicit initial universe.
- One arity per predicate name is what the parser enforces. `foo/1` beside `foo/2` needs a reason
  first.

## Construction and drawing

- **The solver and points that fold back.** A strip of equiangular triangles, and a rectangle with an
  equiangular triangle on a side, have degenerate answers in which a point lands on another; the
  separation term leaves it stuck beside the other, and the page says NOT MET. Worth trying: warm
  starts from several sampler attempts (which choose branches differently), or keeping such pairs
  apart by branch rather than by a barrier.
- **Plan from what the book proves**: before planning, ask the closure which facts in the planner's
  vocabulary the page implies (equal segments, right angles, collinear points) and use them as
  constraints, every fact still checked. A solved figure then becomes a construction (four equal
  angles make a rectangle, once the parallels chapter proves it).
- **Hybrid figures**: construct what can be, and solve only the rest numerically.
- **Figures above 18 points** are planned greedily, and at 19 that already fails on a figure the
  search builds. A bounded search would only move the cliff; planning per definition would remove it
  (*Later*, not now).
- **Continuity near tangencies**: nearest-branch tracking can jump; consider complex tracing.
- **Order facts on circles** restrict sliders to arcs (today they are only checked).
- **Annotations from proven facts**: a user's lemmas travelling to other pages; the lines a lemma is
  about (`bisect-angle` proves b-d is the bisector, but b-d is drawn only as the angles' arms).
- **Depth**: let the reader choose how many levels to show, and weight elements by role as well as
  depth (a construction's key properties in front of its guide circles).
- Step-by-step playback of a construction; undo for dragging.

## Interface

See [design.md](design.md#designed-not-yet-built) for what is designed but not built: reading and
editing modes, text that makes room for the figure, a better index, predicate views with lemma
layers, the boffin panel and an entry page.

- **Givens the reader chooses.** Which points are inputs is today a side effect of dragging, and an
  incomplete one. Pressing a point the construction determines re-plans with that one point free,
  forgetting any earlier choice; a point on a locus can only slide, never become an input; and
  nothing on the page records what was chosen. Instead, a page keeps a set of givens, and its plan is
  `plan(model, { free: givens })`: every given an input, the rest ordered by the planner.
  - Empty on load (the planner chooses, as now), or seeded by the page's `# given` line (*The book*,
    which pages are Euclid's constructions).
  - Making a point given works for every kind, by the test determined points already use: re-plan
    with it free and accept only if no fact is lost, some other point giving up the freedom (in
    `circle a b c`, c given makes b the slider). A given that over-determines the figure (a, b and m
    of a midpoint) is refused, and the point's title says why.
  - Givens accumulate until released, with one control to reset to the planner's choice.
  - The figure marks given points, apart from free, sliding and fixed ones. The steps list is the
    current plan's route, and can carry the Euclid's-moves check: "from a and c: a construction", or
    drawn with help.
  - The gesture, since dragging a sliding point already slides it: double-click (double-tap)
    toggles given (works on touch, leaves dragging alone); or shift-drag moves a point freely,
    making it given (direct, but nothing on touch); or dragging a sliding point well off its locus
    tears it free (playful, but surprising). Leaning to double-click.
- **More than one page, and a more playful layout**, in the same aesthetic: a front page, an explainer
  (the language, unfolding, the planner and the checker, each with live figures) and help. Sketch
  first; [the Plates concept](plates-concept/REDESIGN_CONCEPT.md) is a starting point.
- Save the scratchpad to the library in one step.
- Hovering a predicate name shows its arguments and doc comment; add its provenance and recognised
  status.
- Inline proof marks in reading mode.
- **A written proof's constructed points drawn in the figure**, marked as constructed, and its steps
  lighting up what they state. What a ✓ shows of a found proof, if anything, is parked with the
  reorganisation (consolidation.md, *What a reader sees of a proof*).

## Code structure

The layering (language → kb → geometry → composables → views) holds up. The target layout is in
[map.md](map.md), *The code*, and phase 1 moves to it. Worth doing when the code next changes nearby:

- **`PageView.vue` holds the whole page** (themes, layout, contents, the steps in words). Split it when
  the page is reshaped, not before.
