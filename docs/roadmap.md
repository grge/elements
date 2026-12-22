# Roadmap

What to work on, decided by what elements is for and the principles in the [README](../README.md).
*Next* is the plan, in order; *Later* is what comes after it; the rest is everything else that is
open, by area. How things work now is in [architecture.md](architecture.md), and the target they move
toward in [map.md](map.md). Done items leave this page; the git history keeps what was built and why.
So do the documents retired in December 2026, once their work was done (`docs/` at 5e86794): the
design notes for the engine, a book's tools and the foundations, their reviews, and the earlier book's
plan and ledger.

## Next

The map in the code, the hyperbolic plane, and the affine and projective planes are done (December
2026). So is the reorganisation, but for its last step: the engine changes, needs, chapters, plane
files and discovery, the new library, and the planner's work for it.

### The interface redesign

Built on the map:
- the library read in a plane, with each module's state, and the order folding away what fails;
- plane and model as views;
- verdicts per plane, with their counterexamples;
- plane pages and the atlas;
- word pages across planes;
- plates;
- givens the reader chooses.

How these concepts sit together on the screen is decided here (map.md, *What the interface must
offer*). Its first steps, built on 22 December 2026 (how it looks: [design.md](design.md)):
1. **The interface's text in one file,** `src/text.md`. Done.
2. **The contents by chapter,** then module, then word, read in the Euclidean plane. Done.
3. **The bar at the foot,** folded away at first: planes, and on the scratchpad tools and modules. Done.
4. **Marks in each chosen plane,** beside every statement, with the figure where one fails. A word's
   page lists its rules in groups. Done.

It also takes up:
- **the points-apart convention, said once,** rather than on each ✓ that needs it;
- **recentring the disk** by its motions, as a gesture. The motions are built (`planes/mobius.ts`);
- **what a reader sees of a proof.** A ✓ shows none now. A proof the engine finds is its search's
  trace, not an argument: it can take 101 steps where two triangles do. Open:
  - a step's size: a rule's, or Euclid's;
  - how a rule gets a name a reader can read (side-angle-side, common notion 3), from the book, not
    the code;
  - which facts are bookkeeping, recognised by structure or declared by the book, never named in code;
  - whether found proofs are shown at all, or only offered as a draft to write in, a written proof
    being the reader's proof;
  - citing the book's lemmas in a found proof, and "equals for equals" where a step rests on it;
  - the proof and the figure together, each step lighting what it is about.

### Memory in the tests and scripts

Found on 22 December 2026, to be done as part of the reorganisation. That day single Node processes hit
their heap limit (about 4 GB) in test runs, and the midline spike did even with 7 GB. The suite passes
as it stands, but `lemmas`, `pageChecks` and `written` each reach 1.5 to 1.8 GB run alone, much of it
still held at the end. In order:

1. **Limit kept searches across the engine.** `saturate` keeps up to 8 finished searches for each cut of
   the rules (`SEARCHES_KEPT`), with no limit on the number of cuts, and checking each module from its
   own scope makes many. This is the main suspect, not yet confirmed: count the searches still held at
   the end of a test file, then compare 8 for each cut with 8 in all, for memory and for time.
2. **Run three or four test files at once,** not nearly one a core, so that the suite leaves the
   machine usable.
3. **Give each search a memory limit,** so that one too large stops undecided instead of crashing. The
   midline spike finished once its allowance for a step went from 3 million join steps to 300,000.

Raising Node's heap limit only hides it.

## Later

In no order:
- **Beyond Horn clauses**: rules that offer alternatives, rules that say a point exists, and an order
  on lengths, angles and areas. The direction is decided and set out in
  [language.md](language.md#beyond-horn-clauses); several items below wait on it.
- **Existence**: the first of the three to build. It would prove angle-side-angle, and let the
  hyperbolic plane's two parallels through a point be said directly.
- **Further planes**:
  - the sphere and the elliptic plane, with separation;
  - the inversive plane, with ∞ and `concyclic` as a primitive;
  - lines as objects, for the projective plane's duality;
  - the finite planes, whose modules are written, checked by enumeration (map.md, *The planes one by
    one*).
- **Conic pens**: for Klein's disk, the globe and conics generally (below).
- **Motions as objects, and ideal points**: the modular group in the half-plane.
- **The algebraic lens**: measures read as polynomials.
- **Inequalities**, the second foundational gap: no `<` in the book. They would serve:
  - I.6, I.7 and I.16–25, with the triangle inequality;
  - I.40, and the windmill's acute angle;
  - angle sums: below two right angles in the disk, above them on the sphere.
- **Cases**: proof by cases, which Horn clauses cannot do (*Open questions*, cases). Waiting on it:
  - side-side-side and III.20;
  - the circumcentre (x between c and d, or beyond d);
  - the shear and the median;
  - Pasch's "one side, the other or the line";
  - the case splits of E's proofs.
- **The quarter and Apollonius' median law**, quadrance's laws with coefficients, which one additive
  word cannot express. They would prove III.14 with the halves derived. Wanted: a way the engine could
  discover them from rules, not a declared linear form. The same question as Ceva and Menelaus: a
  product of three ratios is a 12-place word, a sum of three differences.
- **Conics.** The parabola is nearest: its definition can be written today, and its first theorems
  (the tangent bisects focus and foot; the reflection) look within reach. It needs drawing: a conic
  curve, a locus on it, its meetings with a line. The ellipse and hyperbola need length sums or ratio.
- **Signed area**: area with a direction, additive and free of sides as turns are, on the same lattice.
  For the deferred sums of areas (II.14, I.48).
- **The pentagon and fifteen-gon** (IV.10, IV.11): the golden triangle's proof needs III.37 and runs
  past its budget.
- **A quarter turn as a locus**: `eq-turn b a b c b c b a` is not placed, so the rule that takes it to
  `sum-of-squares` has no figure for numeric evidence. Planner work, for turns.
- **Neutral theorems without a neutral proof.** Six lemmas hold in every figure sampled in the disk,
  and their proofs here rest on Euclid's parallels (`scripts/standing.ts --recheck`): I.33 and the
  midline, both left open (George, December 2026); Varignon's parallel sides; two right angles on one
  side, and Saccheri's quadrilateral, making parallels; and the altitudes meeting. The midline has a
  route through Saccheri's quadrilateral (`scripts/prototypes/midline.ts`), with a hole: the foot of its
  perpendicular may land on one of the midpoints. It is a test case for cases and existence.
- **Words no plane draws yet** (the drawing checklist): `off-circle`, `touch`, `eq-cross-ratio`,
  `harmonic`, `separate` and `conic` everywhere they are read, and the disk's `limiting` and `horocycle`.
  They are measured, so claims about them are checked, but nothing places a point by them. `orthogonal`
  is not either, which leaves circles at right angles and inversion outside the Euclidean theory. In the
  affine plane equal angles, turns and ratios are drawn only by the solver.
- **`eq-spread`**, a word the planes measure and the book never uses: keep it for a book of rational
  trigonometry, or drop it.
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

What it holds is in the library itself, and its chapters in `src/library/chapters/`. Of Euclid's plane
geometry (Books I to IV and VI), what is not there yet waits on:
- **sums of areas and lengths**: II.14's proof, I.48, III.14;
- **comparisons of size**: I.16 to I.25, and touching said as "without cutting";
- **cases**: III.20;
- **III.37, and a longer search**: the pentagon, the decagon and the fifteen-gon.

**The test for a new word.** A word can do three jobs, judged apart: *power*, letting statements in
Euclid's words prove what they could not; *vocabulary*, being a word a reader would want to say; and
*construction*, giving the workbench a new move. The book's statements use only words that pass the
second. The rest is machinery, brought in by rules from familiar facts and back out to familiar
conclusions, as sums of squares are.

### Open questions

The big ones change the logic, so they follow the README's last principle: taken up when a chapter
cannot be written honestly without them, and designed as a whole.

- **Sums.** The angle sum (I.32), additivity of area (II.14, I.48) and products of ratios all add.
  The book went Euclid's way with areas, sums as figures cut into parts, and stopped where two sums of
  one figure must be compared. The common notions are written three times (segments, angles, areas) in
  one shape, which is the shape of a relation the engine could recognise as additive, proven from its
  rules as equivalences are and solved by linear arithmetic over its classes. The alternative is Horn
  clauses through auxiliary constructions, as Euclid does. Hyperbolic area (as angle defect) needs
  sums too.
  Built for angles, as turns (`eq-turn`; architecture.md, *Differences are solved*), and for squares
  on lengths. Still open: sums of areas (II.14, I.48) and of lengths (half of equal chords is equal:
  III.14), which are not differences of directions; the lattice could take them if an area or length
  relation is recognised as additive, but what makes one so is undecided. Named quantities
  (`∠bac + ∠abc = …`, a change of language) only if statements with points alone read badly.
- **Cases.** Horn clauses cannot split cases, and the least-model meaning depends on that. Waiting on
  them: the circumcentre; the shear and the median, axioms because Euclid's proofs split on where the
  apexes fall; every trivial case a `distinct` hypothesis excludes. Either stay with Horn clauses and
  state cases as lemmas joined by a covering one, or extend to coherent logic (disjunctions and
  existentials in heads, as provers such as ArgoCLP use), at the price of a lemma's meaning no longer
  being one least model. The one fork that changes what a lemma means.
- **Sides of a line.** The figure knows which side a point is on; the logic does not, so every proof
  across a line was told by a crossing point in its hypotheses. Done as far as sides go: the
  side words (`same-side`, `other-side`, `inside`) and Pasch's rules are in the library, after Avigad,
  Dean and Mumma's System E (2009), and what is left needs cases, sizes or existence (*Later*). Two
  ideas remain:
  - Spreads (`eq-spread`) or full angles (Chou, Gao and Zhang): neither tells an angle from its
    supplement, which makes I.29 side-free and would put its alternate, corresponding and same-side
    forms in one statement. Turns do this now.
  - The figure could offer the side facts it shows as candidate hypotheses, never as proof.
- **The axioms taken for now.** Each is a theorem in Euclid, an axiom here because its proof needs
  cases, sums, existence or a theory of proportion. For a reader they are fine when the book says so;
  as the logic grows, pay them back where it can:
  - congruence: side-side-side (I.8), angle-side-angle and angle-angle-side (I.26), and
    hypotenuse-leg. Side-angle-side (I.4) stays, as Hilbert has it;
  - parallels: I.27 and I.28, and with the postulate I.29;
  - area: the shear (I.37) and its converse (I.39), and the median (I.38);
  - a circle through three points meets a line at most twice (III.2, III.10);
  - angles in a circle and their converses (III.21, III.22), by turns and by angles;
  - proportion: the intercept theorem and its converse (VI.2), similar triangles (VI.4 to VI.6), and a
    ratio of sums along lines (V.17, V.18);
  - I.6 said in turns, and Miquel's theorem.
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
  whether the figure still draws. Measured on the earlier book: 25 of its 39 pages that drew passed.
  Bisecting and perpendiculars did; copying an angle did not, since it carries lengths rather than
  transferring them (I.2, I.22), nor anything built on it or written with the relations `parallel` and
  `right` rather than constructions of them. The relations' own pages fail, rightly. To settle:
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
- **Proved lemmas as tools of the search.** A written proof may cite any lemma above it. The automatic
  search never sees lemmas, so a theorem it should use has to stay an axiom. A book could mark chosen
  lemmas for it, which is how the axioms above would be paid back at no cost to later proofs. Measured
  in November 2026: five common lemmas cost later searches 3%, and every earlier lemma never finished.
  Open: how a lemma is marked (a comment that changes meaning, or syntax), and what happens to what
  used it when its proof breaks. It serves only what comes after it, so it cannot go round.
- **Which moves a book allows.** A construction step may use any locus the plane has. A strict Euclid
  would allow the postulates and the problems already shown (`plan(model, { euclid: true })` is the
  postulates alone). How a book says so is open, and not needed until one wants fewer moves. With it
  goes a second way to read a construction word: most here are descriptions (`square` is a rectangle
  with equal sides), which the planner solves, where Euclid's are problems, each built from earlier
  ones.
- **Freely chosen points.** A written proof may take any point on a line and conclude something of it.
  That is sound, and the step's note says the choice is free. Whether that is enough for a reader is
  open.
- **Two points shown to be one.** A construction may land on a named point (the centroid, met again), and
  the step says so, but the proof must show it. The library concludes `eq-point` in few places: where
  two lines meet, where a point divides a segment in a given ratio, and the like.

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
  certified. First step, before building anything: translate the first modules' lemmas without `between`
  into polynomials, run Wu and Gröbner offline (sympy), and compare their conditions with the book's
  `distinct` hypotheses. JavaScript has no mature Gröbner library; giac has a WebAssembly build.

**Further subjects.** The sphere's modules are written (`poles`, `triangles-on-a-sphere`) and wait for the
plane. **Rational trigonometry** would sit beside the algebraic lens.

## Logic

- **Show a ✗'s counterexample**: clicking the mark draws the figure that breaks the lemma, the failing
  fact marked. Lemmas whose head introduces points of their own get no evidence yet: they need a
  witness search.
- **Proofs** (built November 2026): every ✓ carries the proof the engine
  found (not shown: *Next*, what a reader sees of a proof); proofs an author writes as `?` lines in a lemma's body, with
  constructions checked on the figures; proofs kept and replayed instead of searched again; the
  search made by the matching core (`core.ts`). Later, when we come back to the engine:
  - **Kept proofs in the browser's storage,** so a reload or a new session replays instead of
    searching. Today they live in the checking worker's memory, by the lemma's text. Stored, a
    proof's rules go by their text and are resolved again on load (`checkByReplay` already matches
    them so); a size cap and a way to clear them are needed.
  - **A page's lemmas checked in parallel workers.** They are independent, so a pool of workers is
    a multiplier on top of the core; the kept proofs would then be shared through storage.
  - **More speed in the core.** It is 6.7× `Saturation`, against 10× for the
    prototype without solvers. The solvers are the place to look: the lattice is
    sparse maps reduced row by row; dense arrays, or reducing a query once per equation rather than
    per atom, may pay. The profile has no single hot spot left, so measure before building.
- **Lemmas promoted by profiling** (an idea, November 2026; after the current engine work). Profile
  the extracted proofs for steps an earlier lemma would give in one go: on the earlier book, equal radii and
  three constructions would each have shortened 16 to 22 later proofs. Promoting the
  profile's picks to rules of the search gained nothing and cost 6 to 7%. A lemma shortens a proof's
  depth, and the search's cost is its breadth (3 to 5 rounds). Worth more:
  - **citing lemmas in found proofs,** where they apply, for the reader;
  - **promotion revisited** if searches become deep, once rules are cheap in the new core, and only
    as a second pass that cannot lose a proof.
- **Show the recognised status** of each predicate: defined (by which clause) or open, and any
  recognised equivalence, substitution or symmetry.
- **Replace the `__object__` bootstrap** the checker uses for a lemma's head-only objects with an
  explicit initial universe.
- One arity per predicate name is what the parser enforces. `foo/1` beside `foo/2` needs a reason
  first.
- **How big a written step may be.** Rule-sized steps check at once but are many; Euclid-sized ones read
  well but hide bookkeeping about order and incidence, which costs a search of a second or more each.
  To measure: a closure under the order and incidence rules alone before each step; facts the figure
  shows, offered as steps to accept and never used silently.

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
editing modes, text that makes room for the figure, search in the contents, opening a statement in the
scratchpad, tools held in the hand, the boffin panel and an entry page.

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
  first; the Plates concept (`docs/plates-concept/` at 5e86794) is a starting point.
- Save the scratchpad to the library in one step.
- Hovering a predicate name shows its arguments and doc comment; add its provenance and recognised
  status.
- Inline proof marks in reading mode.
- **A written proof's constructed points drawn in the figure**, marked as constructed, and its steps
  lighting up what they state. What a ✓ shows of a found proof, if anything, is
  *Next*'s.

## Code structure

The layering (map.md, *The code*) holds up. Worth doing when the code next changes nearby:

- **`PageView.vue` holds the whole page** (layout, the marks, the chosen statement, the steps in words). The figures,
  the word's list and the bar are components of their own now; what is left is mostly the choosing.
- **A word's home is worked out twice**: `useKB.ts` gives a word's page to the first module with a rule
  concluding it, and `modules.ts` gives the word to the module holding its own rules. Pages should take
  it from the module analysis.
