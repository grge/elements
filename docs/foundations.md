# Foundations

What the book's axioms are, where each kind lives in the system, which other geometries could
share them, and what Avigad, Dean and Mumma's System E shows about the gaps (November 2026). This
was written while preparing the second geometry ([roadmap.md](roadmap.md), *Another geometry, as a
proof of concept*). It is analysis, not yet a design: what it proposes is under *What next*. The
target that came out of it is [map.md](map.md).

## In short

- **Most axioms are explicit.** Incidence, order along a line, congruence and the parallel postulate
  are ordinary clauses in the `.geo` files.
- **Existence and continuity are code.** They live in the planner and the construction checks.
- **Distinct names are a convention.** Different names are different points, licensed by the
  figures.
- **Sides are missing.** Plane separation (which side of a line a point is on) is nowhere: not in
  the rules, not in the code. With inequalities (no `<` anywhere in the book), it is one of the two
  foundational gaps.
- **Sharing is by groups of axioms.** Geometries share content by the axiom groups they have in
  common, not by being one book with extensions.
- **The proposed organisation:** a theory built from modules (groups of axioms, each with its own
  words), books written per geometry, and pages shared between books by reference.
- **System E fills the gaps.** Its proof structure is ours. Its rules for sides, intersections and
  disjunctions fill exactly our gaps. Tarski's axioms, which E is proved complete against, use our
  language: points, betweenness and equal lengths.

## Where the axioms live

**In the knowledge base.** Each chapter opens with an `Axioms` section of ordinary clauses:
- *Equality and congruence:* `eq-point`; `eq-length` as an equivalence; common notions 2 and 3
  along a line (chapter 1). Angles, supplements and right angles (chapter 2), where side-angle-side
  is an axiom, as in Hilbert.
- *Incidence:* "two distinct points determine a line" is one clause in chapter 1.
- *Order on a line:* `between`, its symmetries, and order along a line (chapter 1).
- *Parallels:* Playfair as the transitivity of `parallel`, and I.29 (chapter 3). Its section *The
  parallel postulate* already marks the seam: "A hyperbolic book shares everything above and parts
  here."
- *Chapters 4–7:* most of their axioms are Euclid's theorems, taken as axioms to get on
  ([consolidation.md](consolidation.md), *Axioms that are theorems in Euclid*).

The engine adds no geometric axioms. `structure.ts` proves each structure it uses from the
predicate's own rules. The sum and difference solvers are sound in any abelian group, given the
turn rules the book states. Reading definitions as if-and-only-if (`definitions.ts`) is a logical
convention, not a geometric one.

**Elsewhere.**
1. **Existence and continuity, in the geometry code.** Forward chaining never creates a point.
   `circle-circle-intersection` defines what such a point is; nothing says one exists. The existence
   half of Euclid's postulates (extend a line, draw a circle, two circles meet) lives in three
   places: the planner's loci and intersections (`planner.ts`), `locusAlwaysExists`, and the
   construction-step checks (`constructionStep.ts`). All of it is Euclidean. In the hyperbolic plane,
   two perpendicular bisectors can fail to meet.
2. **Plane separation, nowhere.** There is no Pasch axiom and no "same side". Chapter 3 says so:
   "Which side of a line a point lies on is not something the engine can say." The book works around
   it in three ways:
   - angle addition said through `between` (chapter 2; replaced by `inside`, November 2026);
   - "same side" said as "opposite sides twice" (chapter 3; replaced by `same-side`, November 2026);
   - facts about sides taken as axioms (chapter 3, the square; chapter 5, the angle at the centre
     and III.21).
3. **Distinct names, a convention of the checker.** Under `distinctNames`, different names are
   different points (`nonDegeneracy`, `checker.ts`), licensed by the figures: evidence witnesses a
   configuration where the points are apart.
4. **The model, a check rather than axioms.** `relations.ts` and `measure.ts` give each word its
   Euclidean meaning, and numeric evidence uses them. The check is one-sided. A chapter 2 lemma
   that holds only in Euclid's plane, such as the angle sum, fails its search but holds in every
   Euclidean figure, so the page says "probably true" for a lemma that is not neutral. A chapter 2
   axiom that quietly assumes Euclid would never fail either. Figures in a hyperbolic model would
   catch both. A second model is an audit of the neutral chapters.

Points 1 and 3 are defensible as they are. Point 2 is the foundational one.

## Geometries and their axiom groups

The axiom groups are Hilbert's: incidence, order, congruence, continuity, parallels. This is an
axiomatic lens, which suits the book. Klein's Erlangen programme is the other lens: a geometry as a
group of transformations and what it leaves unchanged. That one suits the model, where sampling
should be unchanged under the geometry's group. Neither lens organises the content by itself.

Order is two questions: the order *along* a line, and whether a line *divides* the plane.

| Geometry | Incidence | On a line | Does a line divide the plane? | Congruence | Parallels |
|---|---|---|---|---|---|
| Euclidean | ✓ | betweenness | yes: two sides (Pasch) | ✓ | exactly one |
| Hyperbolic | ✓ | betweenness | yes | ✓ | many |
| Real affine | ✓ | betweenness | yes | – | exactly one |
| Spherical | two points make a line, except at antipodes | separation (lines are closed) | yes: two hemispheres | ✓ | none |
| Elliptic | ✓, lines always meet | separation | no: it takes two lines | ✓ | none |
| Projective | ✓, lines always meet | separation | no: it takes two lines | – | none |
| Inversive | points and *circles*: three points make one circle | separation on circles | a *circle* has two sides | angles between circles only | *touching* instead |
| Finite affine | ✓ | – | – | – | exactly one |
| Finite projective | ✓, lines always meet | – | – | – | none |

Separation is a relation on four points (the pair a, b separates the pair c, d; Coxeter writes
AB//CD). `between` can be had from separation by choosing a line at infinity, but not the other way
round.

**What the pairs share.**
- *Euclidean and hyperbolic:* neutral geometry, chapters 1–2. The one large shared core, and the
  one place where "a book with extensions" fits.
- *Euclidean and real affine:* ordered affine geometry. Parallelograms, midpoints, ratios along a
  line, the centroid, the midline, parallel projection: roughly chapter 3 without angles. Without
  order, finite affine planes join (incidence plus Playfair). In characteristic 2, a
  parallelogram's diagonals are parallel.
- *Hyperbolic and real affine:* ordered geometry (Coxeter). Incidence and order only: Pasch, plane
  separation, the crossbar theorem, convexity. The order half of chapter 1, shared by everything
  with `between`.
- *Euclidean, hyperbolic and elliptic:* metric planes (Bachmann). Incidence and congruence without
  order, built from reflections. For example, a triangle's perpendicular bisectors always lie in one
  pencil; likewise its altitudes. The surprising pair: elliptic shares real content with neutral,
  only not through chapter 1's order.
- *Elliptic and projective:* projective geometry is contained in elliptic geometry, which is the
  real projective plane with a metric.
- *Projective and the metric geometries:* by Cayley and Klein, Euclidean, hyperbolic and elliptic
  geometry are projective geometry with a chosen absolute. Desargues and Pappus hold in all of
  them, but only with points at infinity or ideal points.
- *Finite and real:* incidence, plus whatever extra axiom both satisfy. Pappus holds over every
  field but does not follow from incidence alone, so it would be a small group of its own. The
  Fano plane breaks Fano's axiom, so the complete-quadrangle theorems split.
- *Inversive:* fix a point as ∞, and the circles through it become lines: the *derived plane* is
  affine. In Klein's lens, Euclidean, spherical and hyperbolic geometry are all subgeometries of
  inversive geometry; the Poincaré disk is a piece of it. Inversive geometry is axiomatised as a
  Möbius plane (Benz), with Miquel's theorem in Pappus's role. It shares with Euclid the theorems
  that survive inversion: concyclicity, tangency, angles between circles, Miquel.

The intersection of two geometries' axioms is only a lower bound on what they share. Some theorems
hold in both for different reasons; Pappus is the example. Some relations between geometries are
not shared axioms at all but interpretations, one theory modelled in another: the Poincaré disk
inside Euclid, affine geometry inside inversive geometry at a point.

**Fit with the system.**
- *Fits as is:* hyperbolic (the disk's lines and circles are Euclidean circles, and its angles are
  Euclidean); neutral (a book, checkable in both models); inversive.
- *Needs separation instead of betweenness:* spherical, elliptic, projective. Projective is also
  awkward to draw: points at infinity need a chart, and parts of a figure leave the page.
- *Logic only:* finite geometries (evidence by enumeration, no continuous figure); taxicab (two
  circles can meet in a segment, so the planner's "a point where two curves meet" breaks).
- *Out of scope:* solid geometry.

## How to organise it

From one extreme to the other:
- *one book and one theory per geometry:* simple, but shared content is copied and drifts;
- *every geometry constructed from a selection of axioms:* the book content for each geometry falls
  out of the selection.

The proposal is between the two, split along the line the system already has: the theory is the
rules, the book is the pages.
- **A theory is built from modules.** A module is an axiom group with the words it brings. A geometry
  is a list of modules plus a model. A module owns its words: `between` belongs to order, and
  elliptic geometry swaps it for separation.
- **A book is written per geometry,** because a book is an arrangement for a reader: what comes
  first, what matters, what motivates the next page. A lattice-derived book would be a catalogue.
- **Books share pages by reference.** A page carries the modules it needs, and is checked under
  each geometry's theory. The hyperbolic book would be the neutral pages plus its own chapters.
- **Validity can be computed; organisation cannot.** The search shows that a lemma follows from
  some modules; a model's counterexample shows that it does not follow from fewer. Checking a
  lemma with "these modules" (a set of modules, `modules.ts`) could map which pages a geometry can
  reuse. (Written when `bookScope.ts` checked lemmas with "the rules up to chapter n"; that is gone,
  November 2026.)
- **Cases drive the splits.** The hyperbolic proof of concept needs exactly one split: neutral
  rules from the two parallel axioms. Affine would be the real test, since it cuts chapter 1 into
  order and congruence.

## The map

December 2026 (George). The layers of the system, and how each relates to the next and to the code,
were to be worked out in their most natural form before the reorganisation and the interface
redesign, even where that means significant refactoring. The result is the target,
[map.md](map.md), agreed on 5 December 2026.

This section's first sketch used three names that the map changed:
- **Geometry** meant what a theory is about. The map calls the structure a **plane**, and keeps
  "geometry" for a subject.
- **Chart** meant how a model is drawn. In the map a plane's **models** are related by Möbius maps on
  one canvas.
- **Book** meant an arrangement of pages for a reader. The map has no books: one library of modules,
  in one order, read in a chosen plane, with "page" only the interface's word for a module on screen.

Its open questions are answered there, or moved to the map's own:
- whether a geometry exists in code (a plane does);
- which models a theory's evidence samples (every plane, by satisfaction);
- where the reader chooses a model (a view).

## System E

Avigad, Dean and Mumma, "A formal system for Euclid's Elements", *Review of Symbolic Logic* 2
(2009). E models Books I–IV as construction steps and deduction steps. Each deduction is a "direct
consequence" of the diagram, which is a set of facts closed under rules, not a picture. E is proved
sound and complete for ruler-and-compass geometry, through Tarski's axioms.

### Side by side

| | System E | Elements |
|---|---|---|
| **Objects** | Six sorts: points, lines, circles; and lengths, angles and areas as values | Points only. A line is two points (`collinear`); a circle is a centre and a point (`circle a b c`). Magnitudes are classes (`eq-length`, `eq-angle`), not values |
| **Diagram words** | `on`, `same-side`, strict `between`, `inside`, `centre`, `intersects` | `collinear`, `between`, `circle`. No `same-side`, `inside` or `intersects` |
| **Negation** | Any fact may be negated | Two negations, each a positive word: `distinct` (not `eq-point`) and `triangle` (not `collinear`), tied back by `false` clauses |
| **Deduction** | Each axiom read as a disjunction; any part follows once the others are known false (unit propagation, contrapositives included) | Horn forward chaining, with the structure the engine proves; a bounded search for written steps |
| **Magnitudes** | An ordered abelian group: +, <, 0, decided by linear arithmetic | Equality only: classes, and the integer-lattice solver for turns. No `<` |
| **Constructions** | A fixed list of rules, each with prerequisites that are logical facts: "L and M intersect" follows from "c and d are on opposite sides of L" | The planner places points on loci; existence is judged by the model, otherwise witnessed |
| **Continuity** | Intersection axioms in the logic (a line through an inside point meets the circle) | Only in the model |
| **Parallel postulate** | One transfer axiom, an existence claim: these lines meet, on this side | Playfair, plus I.29 as an axiom |
| **SAS and SSS** | Superposition, read as elimination: assume a copy of the triangle exists, and conclude only about the objects already there | SAS is an axiom |
| **Degenerate cases** | Explicit: every distinctness is a hypothesis | Convention: different names are different points, licensed by the figures |
| **Proofs** | Constructions, deductions, applying proved theorems, case splits | `?` steps, constructions (existential elimination), citations. No case splits |
| **Completeness** | Sound and complete for ruler-and-compass geometry | None claimed |
| **Finding proofs** | Not addressed; the authors do not look for constructions | Search, the planner, figures, numeric evidence |

### What it teaches

1. **Disjunctions without case splits.** E's axiom that one of three points on a line is between
   the others, and its axiom that a point off a line is on one side or the other, are disjunctions.
   They are used by unit propagation: two parts known false give the third. To do the same:
   - each needed negation becomes a word of its own, paired with its positive by a `false` clause,
     as `distinct` already is;
   - the engine generates each clause's contrapositives, one variant per literal as head.

   This adds no new logic, only more rules. The cost to the work budget is the open question.
2. **Pasch in Horn-sized pieces.** E's same-side axioms make "same side of L" an equivalence with
   two classes per line: a signed class, the structure `ParityUnionFind` already implements. Its
   four Pasch axioms are nearly rules as stated; the fourth concludes `between` from "not on the
   same side", so it needs `other-side`. These, with the triple-incidence axioms, are a first draft
   of an order module.
3. **Existence in the logic.** E's intersection axioms make "these circles meet" a fact derived from
   `inside` and `on`. That would replace "witnessed" with a proof, make continuity a module of rules
   rather than code, and leave the model's existence contract only to agree with the rules. E's
   intersection rules 8 and 9 choose the point "on the same side of L as b", which our planner
   cannot be told today (chapter 1's vesica: "the clauses allow either").
4. **The same cut.** E's groups map onto ours:

   | E's group | Elements |
   |---|---|
   | Diagram axioms | chapter 1's incidence and order, plus the missing sides and circles |
   | Metric axioms | the classes |
   | Transfer axioms | the bridge rules: common notions, angle addition, right angles |
   | Parallel postulate | a single axiom |

   E without that one transfer axiom is neutral, which supports the neutral and parallel modules.
5. **Superposition is a construction step our checks already allow.** E's condition (conclude
   nothing about the copy) is the freshness and conservativity of construction steps (checker.ts,
   `checkWrittenProof`; constructionStep.ts). SAS could become a lemma proved by superposition, if
   the planner can place a copy of triangle abc on d, along L, on h's side.
6. **Inequalities are a gap.** Euclid needs "greater than" and "the whole is greater than the part"
   for I.6, I.7, I.18–20, the triangle inequality and the uniqueness arguments. Linear order over an
   abelian group is the difference solver's structure with ≤ added.
7. **Tarski's language is ours.** E's completeness goes through Tarski's axioms: points only,
   betweenness and equidistance. Tarski's universal axioms read as our rules. His existential axioms
   (segment construction, Pasch, the parallel postulate, intersection) are our constructions.
   Tarski is the guide to *what* the rules should be, E to *how* to reason with them. The Tarski
   school also studied neutral and hyperbolic variants. (From memory, not checked: GeoCoq formalises
   Tarski's geometry, neutral variants included.)
8. **The engine is on the path they pointed to.** A student's eager-saturation checker for E "gets
   bogged down with diagrams of moderate complexity"; the authors suspect better representations
   would fix it, then turned to SMT solvers. Union-find, signed classes and symmetry breaking are
   such representations.

## Sides: the inventory

Every place the book works around sides of a line (November 2026, at 25aafce). It covers the
chapters, *Beyond the book*, the planner and the docs. The book gets by in six ways. Then come what
sides block, what the figure does, and what is not a sides question at all.

### Six ways round

1. **Opposite sides as a crossing.** a and d are on opposite sides of e-f when some m has
   `between a m d` and `collinear e m f`. This is Tarski's definition, and book.md, *Sides of a line
   without sides*, records it. Where it is used:
   - I.27 and I.29, both axioms of chapter 3;
   - the parallel through a point (I.31, `parallel-through`), whose crossing picks the far side;
   - I.33 as a lemma;
   - chapter 2's rule that a point across the line b-c is off a-b.

   Each side fact costs a named point that a reader would not name. A construction has to produce
   that point, and the lemma's statement carries it.
2. **Same side as opposite sides twice:** a third point x across the line from both. Used by
   corresponding angles, the angles on one side (I.29's third part) and both converses (I.28): four
   lemmas of chapter 3 (book.md, *Same side, as opposite sides twice*).
3. **Inside an angle as a point on a segment.** Angles add and take away only when the dividing
   arm passes through a point of the segment a-c: chapter 2's two common-notion axioms. The arms rule
   says "on the ray" as `between`. This is the most-used workaround. Every sum of angles in
   chapter 2 goes through it, and it says less than "inside the angle", which E's angle transfer
   axiom 2 gives through `same-side`.
4. **"Outside" and "convex" as segments that cross.** Here two segments sharing a middle point
   stand for a shape:
   - the parallelogram's definition, whose crossing diagonals "follow from the parallels, by an
     argument about sides the engine cannot make";
   - its I.33 lemma and its diagonals lemmas;
   - the windmill, whose squares stand outside the triangle, "said with the points where the
     windmill's lines cross";
   - the complements, and the rectangle made a square.

   Elsewhere the crossing is the content and stays: vertical angles, crossing chords, the medians,
   the inscribed square, the centroid, I.10.
5. **Sides stated in lemmas, not in definitions.** A rectangle's two lemmas add x and n (d-a
   extended past a, with x-c crossing a-b at n), because carrying the right angle across a-b needs
   them (book.md, *Definitions stay simple; lemmas state the sides they need*). The square reuses
   them.
6. **Theorems taken as axioms because their proofs need sides**
   ([consolidation.md](consolidation.md), *Axioms that are theorems in Euclid*):
   - side-side-side (I.8) and angle-side-angle (I.26), in chapter 2;
   - III.21 and its converse, in chapter 5, whose proof needs the centre's side of the chord and
     halving;
   - the shear (I.37) and the median (I.38), in chapter 4, whose proofs split on where the apexes
     fall (sides, then a case split);
   - I.29, whose proof needs a sum, and the same side within it.

**Turns, chosen to need no sides.** Turns are not a workaround to remove: they are a good tool and
stay. But several choices were made partly so that no side need be said:
- the circle's angles (chapter 5);
- similarity, as four axioms by turns (chapter 6: "the triangles may lie anyhow");
- Pythagoras from a quarter turn (chapter 4: "a turn knows no sides");
- the III.3 converse by quadrance ("whichever side of m they lie").

With sides, Euclid's undirected forms become sayable beside them: III.20, III.21 proved, III.22 as
supplementary angles.

### What sides block

- **III.20**, the angle at the centre: it waits for an undirected book with sides.
- **The circumcentre on a perpendicular bisector** (*Beyond the book*): which side of the vesica's
  points o lies decides the angle. Written out, with o between them, it proves at once.
- **The nine-point circle's two order steps:** the right angle at k on c's side, and the
  parallelogram a-f-d-e's diagonals crossing.
- **I.39–40**, the converses of I.37: they need "same side", and are left out of chapter 4.
- **Turns into equal angles**, a return bridge that needs orientation (roadmap, *Logic*).
- **Concluding `right` from a quarter turn:** it needs a point past the vertex, on a known side.
  That is existence as well as sides (ledger).

### The figure

- **The planner has no side word.** Order facts are not equations: they choose which intersection
  to take and bound where a point may go (planner.ts). A side is decided by backtracking
  against later order facts, otherwise by the first branch:
  - the vesica's two triangles are on opposite sides only because "the clauses allow either";
  - a chord placed from its midpoint is placed "on the side that gives the turn (tried, not
    derived)";
  - order facts on circles are only checked, not used to restrict sliders to arcs (roadmap).
- **Numeric evidence samples both sides** wherever the hypotheses do not fix one. That is how the
  missing crossings were found, and it should stay.
- **What a side word would be to the figure.** It would be the first word of the plane that is a
  region, not a curve. Its measure is the sign of a determinant. To the planner it is an order fact
  like `between`: a branch chooser and a bound, not a locus. It draws nothing of its own.

### Not sides

- **Cases:** chapter 1's circumcentre is drawn, not proved, because x between c and d and x beyond
  d are two lemmas that cannot be joined. E's trichotomy of `between` is a disjunction. Unit
  propagation uses it only when two of its parts are known false, so joining cases still needs a
  case split.
- **Comparison:** angle-angle-side ("Euclid argues it by comparing sizes"): inequalities.
- **Incidence of circles:** a line meets a circle at most twice (chapter 2, *Chapter 1's debts*).
- **Book V:** the intercept theorem, componendo and dividendo.

### Where it points

- The six ways round meet one word (`other-side`, with `same-side` its pair) and two rules: E's Pasch
  axiom 4, which gives the crossing when it is needed, and E's angle transfer axiom 2, which gives
  "inside the angle".
- Measure the order module against the six ways first, starting with the cheapest test of whether
  it pays: chapter 3's four same-side lemmas restated with `same-side`, and chapter 2's angle
  addition with "inside".
- The blocked list is where the module would earn its keep.
- The axioms of way 6 are the hardest. They also need case splits or superposition (*What it
  teaches*, 5), so they are the last test, not the first.

## Sides: the first build

Measured November 2026, at 62b9330. The rules are in `scripts/prototypes/sides.geo`; they are not
in the book.

**What was tried.** E's side axioms, said with points, in chapter 2 after `triangle`:
- `same-side p q a b` and `other-side p q a b`, with their symmetries;
- any two points of the line name it;
- equal points exchanged;
- same side an equivalence, `other-side` its flip, nothing on both;
- Pasch in E's four pieces, plus one contrapositive written by hand;
- `inside x a b c` as a definition.

In the figure, each word was a relation entry whose `holds` is the sign of a cross product, checked
by the planner as `triangle` is.

**What it cost.** The book's bench, each chapter with its own rules, as the app checks: 98 lemmas,
75 proved, 19.7 s and 194,369 derivations before the change.

| Rules in | Time | Derivations |
|---|---|---|
| none (baseline) | 19.7 s | 194,369 |
| all | over 600 s | — |
| without the line-naming rules, `false`, or the rules concluding `between` and `triangle` | 20.1 s | 202,517 |
| the same, with `false` | 22.4 s | 307,650 |
| the same, with line-naming as well | 24.1 s | 324,426 |
| all but line-naming and `false` | over 320 s | — |

Lemma by lemma, with all the rules, the first 64 lemmas took 74 s against 5.7 s. Nearly all of it
went to figures full of crossing segments:
- the complements (I.43): 2.0 s to 64 s, and *proved*, which the bench without the convention could
  not do before;
- the parallelogram's diagonals: 13 times slower;
- the midline's written proof: lost to its budget.

The parallelogram's opposite sides cost almost nothing more (1,183 derivations against 1,117).

**Why.** Three mechanisms:
1. **`false` is in every search.** `relevant` (saturate.ts) always counts `false` as needed, since a
   contradiction proves any goal. So every rule that can reach a contradiction joins every search,
   even when a figure has witnessed the hypotheses consistent, so that no contradiction can follow
   from true axioms.
2. **Rules that leave the vocabulary.** Pasch's crossing (`other-side` gives `between`) and "a point
   with a side is off the line" (giving `triangle`) make the side rules relevant to almost every
   goal. Any axiom stated with sides (I.29 with `other-side`, say) would do the same for angles.
3. **Lines as pairs of points.** Pasch's pieces make side facts from every `between` and every pair
   of points naming a line through it. The line-naming rules then copy each fact to every pair of
   points on that line, and the equivalence and flip rules multiply them again: O(n²) facts per line
   where E has one line. This is the multiplier. It is the paper's own report too: an eager
   saturation checker for E "gets bogged down with diagrams of moderate complexity".

**What it shows.**
- The axioms work: the complements proved with them where they did not before.
- The table ranks the three mechanisms, and the wall is the second. Leaving out `false` saves about
  2 s, and so does leaving out line-naming. Leaving out the rules that conclude `between` and
  `triangle` takes the run from over 320 s to about 20 s.
- Leaving `false` out was then tried as an engine option: with a witness, the goal search left out
  the rules that lead only to a contradiction. It made no difference. On the book: 194,369
  derivations against 196,339. With the side rules, all 98 lemmas: 686,454 against 685,060, and
  483 s against 550 s, within noise. Not kept.
- Lines as classes and sides as signed classes per line would make each step cheaper. They would
  not stop the side theory joining nearly every search, which is the wall. Their case is
  cleanliness, not speed.
- Contrapositives cannot be generated mechanically as planned (*What it teaches*, 1). The negation
  of `same-side p q a b` is not one word: it is "p is on the line, or q is, or they are opposite".
  Paired words cover a negation only where it is a single literal (`distinct`, `triangle`), so the
  side contrapositives are written by hand, each with its "off the line" guards.

## Sides: taking stock

After the first build (November 2026), the work had drifted from the inventory's plan.
- **Drift.** The inventory said to measure cheaply first: chapter 3's four same-side lemmas,
  chapter 2's angle addition with "inside", and the blocked list. The first build put all of E's
  side axioms into chapter 2 and benched the whole book. The engine work that followed was tuned to
  that test, and aimed at the two costs the table shows are small.
- **Where the wall points.** E has no such wall because of its architecture. Diagram facts are
  closed once per figure by unit propagation, and metric reasoning takes them as given. Elements
  saturates everything, for every goal. The idea that follows is an **order stratum**:
  - close the order and side facts once from a lemma's hypotheses;
  - run the metric search with them as inputs, without the rules that conclude `between` and
    `triangle`.

  A few metric rules do conclude order facts ("a line meets a circle at most twice" concludes
  `triangle`), so the two may have to alternate until nothing new follows. A stratum is the order
  module with an engine boundary, so here performance and foundations point the same way.
- **What sides is for.** The workarounds are not slow: the book checks in 9–20 s partly because of
  them. Their costs are elsewhere:
  - extra named points in statements and constructions;
  - about eight theorems taken as axioms;
  - a short blocked list;
  - a planner that guesses sides.

  Sides is about expressiveness and foundations, not speed. The reorganisation leads: another
  geometry needs to know where order lives, and that does not need the module to be fast on the
  whole book. Unblocking and removing workarounds are what the module pays back, lemma by lemma.
- **Completeness stays a non-goal.** E's full axiom set is what pulled the first build into adding
  everything at once. A sound partial module is enough.

## Sides: the narrow experiment

November 2026: the inventory's cheapest test, ways 2 and 3, with only the rules they need. Now in
the book.

**What went in.**
- **Chapter 2:**
  - `same-side` and `other-side`, with their symmetries and equal points exchanged;
  - one point with a side is off the line (the one rule concluding `triangle`);
  - across from one point of a side is across from all of it;
  - a segment crossing the line, short of its far end, joins opposite sides (half of Pasch);
  - `inside x a b c` defined from `same-side`, and two bridge rules from a point of the segment a-c
    of a triangle.
- **Angle addition** says `inside x a b c` where it said `between a x c` with a triangle.
- **I.27 and I.29** say `other-side a d e f` where they said a crossing point m.
- **The four same-side lemmas** of chapter 3 say `same-side a d e f` where they said opposite twice.
  x stays: the point past f that the proof needs, which the engine cannot introduce.
- **I.31's construction** requires p off the line a-b, as Euclid's does.
- **The figure:** a relation entry for each word, checked by the sign of a cross product, drawn as
  the line and the segment p-q.

**What it cost.** The bench, each chapter with its own rules:

| | Proved | Goal time | Derivations |
|---|---|---|---|
| before | 75 | 20.8 s | 194,369 |
| after | 75, and I.31 | 20.8 s | 259,744 |

- **Gained:** the midline. **Lost:** nothing.
- **I.31** proves only under the distinct-names convention, which the bench does not apply.
- **The four lemmas** take about twice the derivations, under 120 ms each.
- **The rectangle's angle lemma** is the dearest change, from 0.09 s to 0.5 s.

**What it showed.**
- Sides said with only the rules a lemma needs is cheap. The first build's wall came from adding
  everything at once, not from sides. No engine work was needed for this much.
- **A guard the suite caught.** Without "short of its far end", the crossing rule took the far end as
  the crossing point (`between b a a` holds) and put a point of the line on one side of it.
- **The windmill** proves with chapter 4's rules (44k derivations) but runs out of budget with the
  whole book's, which the suite checks with. Chapter 6 joins its search through two rules concluding
  earlier words: equal ratios give `eq-length`, and the intercept converse gives `parallel`. Then its
  ratio rules, wide and many in a figure of squares, parallels and right angles, take 42k of 70k
  derivations and spend the budget of work. Before sides it squeezed through (39.5k).
  - It was left out of the suite as over budget (`tests/library.ts`, `overBudget`), not checked with
    fewer rules. Chapter scoping is not the fix.
  - Most of it was `inside`. Angle addition mentioned it, which put it on a cycle through `triangle`,
    so it was not read as a definition: its facts were stored and its clause fired. Said by its
    definition there, as `right` is, the windmill takes 40,882 derivations with the whole book's
    rules and proves; the book takes 220,216 against 259,744.
  - It is the first build's wall again, in another theory: a rule concluding a common word pulls a
    whole theory into every search that needs that word. The fix is modules that can be included
    and left out, and strata run independently, a theory's results flowing out without its
    machinery joining every search.

## Modules and strata: the design

Agreed November 2026, after the narrow experiment and the windmill. The book becomes theory modules,
construction files and pages. A search runs module by module, in strata.

**Why.** One search per goal brings in every rule whose head can feed the goal. One rule concluding
a common word then brings a whole theory into every search that needs that word, with its rules
firing on every new fact and spending the one budget. This happened twice:
- the first build's side rules, through `between` and `triangle`;
- chapter 6's ratios in the windmill, through `eq-length` and `parallel`.

**Three kinds of file.**
1. **Theory modules:** words with their axioms (order, length, angle, the triangle criteria,
   parallels, area, circle, ratio, turns, at about Hilbert's grain). This is what search runs over,
   and what a geometry includes or leaves out. Modules come in as the book needs them, not all at the
   front: ratio is a theory module, though chapter 6 brings it.
2. **Construction files:** definitions only. They cost nothing in search, since definitions are
   abbreviations, never stored and never fired (saturate.ts, `Prepared.defined`). They also feed the
   planner, so they carry the figure's side of a geometry.
3. **Pages:** lemmas, written proofs and prose, citing words and constructions from both. Chapters
   are pages, and the reading order is the author's. That is presentation, not logic.

A module is a file, so a rule's module is its file. Nothing else is declared.

**Ownership, from content.** A word belongs to the file holding its own rules: those whose body
mentions nothing but the word and equality (symmetries, equivalence axioms, swapping equal points).
A defined word belongs to the file holding its definition.
- **The convention:** every primitive word has at least one rule about itself alone. Every word in
  the book already does, since that is how the engine recognises structure.
- **Errors, naming the word:** a word whose own rules are in two files, or in none. That is "one
  fact, one home", checked.
- **Logic is not a theory.** `false`, and arguably `eq-point`, belong to no module.

**Order, from content.** Module M uses module N when M's rule bodies mention a word N owns. The uses
graph gives a partial order. A cycle in it is an error: merge the two modules, or move the word.
- Rules concluding another module's word are **crossings**, not uses. They are what make strata
  alternate.
- Tried on the book as it is, with the files shuffled, it gives back the book's order:
  length < angle < direction < {area, circle, ratio}, then regular. Area, circle and ratio are
  unordered among themselves.
- 17 rules cross. The windmill's two are chapter 6's.

**A book is a set of modules.** No list and no order. The Euclidean book is every module; the
hyperbolic book is every module except parallels, with its own parallels module. Whatever uses a
module that is left out, constructions and pages included, drops out with it, by the uses graph.

**Strata: scheduling, not meaning.**
- Each module's rules run as a pass, in the uses order, and the passes alternate until a round adds
  nothing. (As first proposed. The spike found the schedule that pays is per goal: the modules a
  lemma's words need, interleaved, then the rest. *Modules and strata: the spike*.)
- Each pass is forward chaining over the one shared store. Horn clauses have one least model,
  whatever order rules fire in, so the closure is the one a single saturation reaches.
- Soundness is untouched: every fact is still a rule applied to facts already there, so proofs and
  replay are unchanged.
- Completeness is untouched given budget: a strict two passes would lose proofs that cross back and
  forth, so the passes alternate.
- A badly placed boundary costs time, never truth. That is why boundaries can be the author's
  judgement.
- **Where it saves:**
  - the goal found before a later module runs (the windmill never needed ratios);
  - budgets per stratum, so one theory's flood cannot spend another's work;
  - a stratum closed once and reused across a written proof's steps, the search for a
    contradiction and the figure's marks;
  - a store per stratum where it pays: lines as classes and sides as signed classes per line belong
    inside the order stratum.
- **What it may cost:** a round for every crossing a proof makes; facts that wait for the next round
  instead of helping at once; bookkeeping per pass. Too many small modules multiply these.
- **Meaning and scheduling may want different grains.** The parallel postulate is a module (leaving
  it out gives the neutral book) but far too small to be a pass. Small modules may run inside the
  pass of a module they use. That is decided from measurements.

**Not a new language.** Files, and the convention of own rules, are enough. The only declaration is
which modules a book includes.

## Modules and strata: the spike

November 2026. Modules were the chapter files, and a word's module the first file with a rule
concluding it. Bench with the whole book's rules, as the suite checks, with work in join steps.
`--strata`, `--widening` and `--goal-first` are in `scripts/bench.ts`; the schedule is
`SaturateOptions.stratumOf`, in `Saturation` only.

**Bottom up loses.** Strata in book order cost more than one search:
- **Each stratum alone, alternating:** the windmill took 1.66M work against 1.20M. The angle pass
  alone took 1.19M, closing angle completely before area's rules could start.
- **Widening, each level adding the next file:** 1.43M. The level of length, angle and direction took
  965k to close.

A single search finds the goal before the theories under it are closed. Closing them first is work
the proof does not need.

**Goal first wins.** The first level is the modules the lemma's words need: those owning the goal's
word and the hypotheses' words, and everything those use, interleaved as one search. Only if it
closes without the goal do the other modules join.

| | Proved | Goal time | Work |
|---|---|---|---|
| one search | 75 | 14.3 s | 5.01M |
| goal first | 75 | 8.9 s | 3.11M |

- **The windmill:** 1.20M to 250k, what chapter 4's rules alone give. Ratio never runs.
- **The second level** was needed by 27 searches. Four were proved, all cheap: chapter 2's midpoint
  and vesica lemmas and the midsegment, whose proofs with the whole book use a rule from outside the
  modules their words need. The rest are lemmas that do not prove either way.
- **More work** only for four ratio lemmas that do not prove either way, by up to 54k each.

The order is per goal, derived from content: no declaration.

**Sides: the grain decides.** The first build's side rules (`scripts/prototypes/sides.geo`, Pasch's
pieces included) were put in as a file of their own:
- **The file owning none of its words** (chapter 2 concludes `same-side` and `other-side` first): it
  is a module of rules about other modules' words, never in a first level.
  - Goal first: 81 proved, 11.5 s, 3.69M.
  - One search: 79 proved, 437 s, 18.5M.

  Gained against the book (75): the complements, the parallel through a point, the bisector's feet,
  three parallels, the medians, the bisector's cut, and the trisection's two. Lost: the midline and
  the tangent-chord, both written proofs, which the bench checks without strata, and which one
  search lost too.
- **The file owning the side words,** with chapter 2's side block moved into it: angle addition
  uses them, so the module is in the first level of nearly every lemma. 79 proved, 362 s: the wall
  again.

**What it shows.**
- Strata are scheduling, and the schedule that pays is goal first: the modules a lemma's words need,
  then the rest. It defers theories above the goal (ratio for the windmill), not those under it.
- What it defers depends on the grain. A module of rules about other modules' words, owning none of
  its own, is never needed by a lemma's words, so it always waits for the second level. The
  first-level search stays the size of the lemma's own theories, and the module's rules come in
  only where those fall short.
- So the order module wants two parts: the basic side words and their rules, which angle addition
  needs; and Pasch's pieces, the rules concluding `between` and `triangle`, as a module owning no
  words. That is how the first build's full rules become affordable without changing how the engine
  stores facts.

## Theory modules: a first split

November 2026, a spike for *What next* steps 4 and 5, with other geometries in mind but nothing about
sharing decided. No line of the book moved. `scripts/prototypes/theory-modules.ts` gives each rule to
a theory module, and `--theory` runs the bench and `scripts/modules.ts` on that split:
- a rule goes to the highest theory whose word it mentions;
- definitions stay in their chapter, so a chapter file is left holding constructions and lemmas;
- the equality's own rules belong to no module.

(The prototype and its `--theory` flags went once the pages were cut: the pages are now the split,
*Pages as modules: the move*. `scripts/prototypes/without.ts` reads the pages.)

| Module | Words | Rules | Uses |
|---|---|---|---|
| incidence | `collinear` `distinct` `triangle` | 16 | – |
| order | `between` `same-side` `other-side` | 31 | incidence |
| length | `eq-length` | 17 | order, incidence |
| angle | `eq-angle` `supplementary`, with the triangle criteria | 27 | length, order, incidence |
| direction | `parallel`, with I.27 | 11 | angle, order, incidence |
| parallels | extends `parallel`: Playfair (I.30) and I.29 | 2 | direction, order, incidence |
| turns | `eq-turn` | 22 | direction, angle, length, order, incidence |
| area | `eq-area` | 17 | direction, angle, length, order, incidence |
| quadrance | `sum-of-squares` | 10 | turns, angle, length, order, incidence |
| circle | `concyclic` | 7 | turns, length, incidence |
| ratio | `eq-ratio` | 28 | turns, direction, length, order, incidence |

Order is Hilbert's group II with Pasch's half in it: along a line, and a line's two sides. The triangle
criteria go with angle, as side-angle-side is Hilbert's III.5.

**It fits.** No problems and no cycles. The order derived from the uses is incidence, order, length,
angle, direction, then parallels, turns and area, then quadrance, circle and ratio. Every axiom
left its chapter. The chapters hold definitions and lemmas only, so "constructions into their own
files" is mostly done by the split itself.

**Same verdicts, a little less work.** The bench, goal first, with numeric witnesses:

| | Proved | Goal time | Work | Second level |
|---|---|---|---|---|
| chapters as modules | 75 | 11.2 s | 3.11M | 27 |
| theory modules | 75 | 10.0 s | 2.98M | 27 |
| theory modules, the postulate deferred | 75 | 12.4 s | 3.81M | 39 |

The same 27 searches reach the second level, and no lemma changes level. The windmill falls from 250k
to 198k. The smaller first levels cost nothing, because the crossings a proof makes are the ones
chapter modules made too.

**The parallel postulate extends a word.** Playfair, as the transitivity of `parallel`, mentions only
`parallel`, so it is one of that word's own rules. A parallels module would give `parallel` two homes.
The spike's rule (modules.ts):
- a word's owner is the module with most of its own rules;
- a module with fewer of them *extends* the word;
- goal first brings in an extension with the word's owner.

Kept apart instead, as a module of crossings that owns nothing (Playfair left in direction, I.29
alone), the postulate waits for the second level. That costs a quarter more work, and chapter 3 takes
twice as long. So the postulate has to run with direction. It also cannot be deferred in fact: the
engine reads Playfair into `parallel`'s equivalence, whichever module holds it.

To decide: whether "most own rules" is the rule. An alternative is that the owner holds the rules
that make the word's structure, and an extension adds one rule of that kind.

**The uses graph does not know what is Euclidean.** Leaving out parallels drops no other module.
Turns, area, quadrance, circle and ratio mention only neutral words, but their own axioms are
Euclidean: turns' bridges and solver, the shear (I.37), the median (I.38), Pythagoras in quadrances,
the intercept theorem, and similarity by turns. Measured with `scripts/prototypes/without.ts`, each
lemma checked as its page checks it (with distinct names where the plain search falls short):
- **Parallels left out:** 93 of the 96 lemmas still prove. Only Playfair's form and I.29's two
  lemmas fail in chapter 3; the parallelograms, rectangles and midpoints prove through turns.
- **The neutral modules only** (incidence, order, length, angle, direction):
  - chapters 1 and 2 prove in full (37 lemmas);
  - in chapter 3, I.28's two forms and I.31 prove; the rest is Euclid's;
  - 46 of the 66 lemmas whose words remain prove.

  I.28 needed one neutral axiom (below). Before it, I.28's proofs went through Playfair to call the
  line f-x by the name f-d.

**I.28 made neutral** (November 2026). Direction's lines section has a new axiom: a line runs the same
way whichever two of its points name it (`parallel a b c e: parallel a b c d, collinear c d e, distinct
c d, distinct c e`). With the postulate it follows from Playfair; without it, nothing said it.

So "whatever uses a left-out module drops out with it" cannot keep a hyperbolic book sound by itself.
Three ways:
1. **A book names what it leaves out.** The hyperbolic book omits parallels, turns, area,
   quadrance, circle and ratio by name, and the second model audits it. Nothing new is declared.
2. **A module names the modules whose axioms it assumes.** Turns would say parallels. That is a
   declaration, which the design avoids.
3. **The dependence made syntactic.** A turns rule would have to mention a word only parallels owns,
   and there is no such word.

The first is enough for the proof of concept. The second is worth revisiting when a third geometry
makes the lists easy to get wrong.

**Where other geometries would split modules** (for when sharing is decided):
- **Spherical:** angle would split, because angle-angle-side fails on the sphere.
- **Affine:**
  - parallels would split: Playfair holds, but I.29 is about angles;
  - ratio would need a form along lines without lengths or turns.
- **Hyperbolic area:** area would split into a neutral part (congruence, cutting) and a Euclidean
  part (the shear, the median).
- **Spherical, elliptic and projective:** order is replaced by separation.

The hyperbolic proof of concept needs none of these. Its one split, parallels, is the one above.

**An engine bug, found and fixed.** Prepared rule sets were shared between knowledge bases by rule text
alone, and a search's levels read each rule's module from the prepared rules. So a knowledge base marked
with other modules got the first one's levels. Nothing hit it while every caller marked the same text
the same way, but a book of theory modules would have. The key now includes the module (saturate.ts,
`prepare`), with a test.

**Decided, and left to decide** (November 2026, George):
- **The extension rule** stands: the owner has most of a word's own rules.
- **A book lists the modules it includes.** The hyperbolic book's list leaves out the Euclidean ones.
  A listed module that uses an unlisted one is an error, not dropped quietly.
- **I.28 proved neutrally:** done (above).
- **No chapters: a file is a page and a module.** Pages of axioms and pages of constructions are
  both just pages; there is no grouping of files above them. So the axioms' prose stays with its
  rules, on their page.

## Pages as modules: the move

November 2026. The seven chapter files became eighteen pages, cut from the old files by line range so
that every comment travels with its clause (rules and lemmas unchanged, checked clause for clause).
`library/contents.json` lists them in order; it is the book's list of modules and its table of contents,
and `language/library.ts` reads it for the app, the tests, the bench and the scripts.

| Page | Owns | Kind |
|---|---|---|
| points-and-lines | `collinear` `distinct` `triangle` | axioms |
| order | `between` `same-side` `other-side`, defines `inside` | axioms |
| length | `eq-length` | axioms |
| circles | `circle` and the first constructions | constructions |
| angle | `eq-angle` `supplementary`, defines `right` `right-triangles` | axioms, the triangle criteria, hypotenuse-leg, I.5, I.15 |
| angle-constructions | bisections, perpendiculars, `copy-angle` | constructions, and the first constructions' debts |
| direction | `parallel`, defines `parallel-through` | axioms (I.27), I.28, I.31 |
| parallels | extends `parallel` | the postulate (I.30, I.29) |
| parallelograms | `parallelogram` `rectangle` `square` `midline` | constructions |
| turns | `eq-turn` | axioms |
| area | `eq-area`, defines `complements` | axioms, I.34-I.43 |
| squaring | the windmill and squaring | constructions |
| quadrance | `sum-of-squares` | axioms |
| cyclic | `concyclic` | axioms (III.21) |
| chords-and-tangents | chords, tangents, turns in a circle | constructions |
| ratio | `eq-ratio` | axioms |
| proportion | the sixth book's figures | constructions |
| regular-figures | the fourth book's figures | constructions |

Same verdicts, the module analysis has no problems, and every page uses only earlier pages. The app
shows the pages as the contents' groups (titled by their first comment line), and the word pages in
each, as it showed chapters.

**Every page opens as written** (George, November 2026; word pages stay, for now, while the final
navigation is undecided). The contents show a card for the page first, then its word cards. The page
is its file, read-only, comments reflowed, its lemmas and written proofs checked like any page's
(`openPage`, useWorkspace.ts). Its figure follows the reading: the clause at a reading line a third of
the way down the text, once scrolling settles (`readingLine`, `drawnClause`), is drawn and highlighted.
- a definition draws its word, as the word's page does;
- a lemma draws its hypotheses, its claim marked once it checks;
- an axiom draws its conditions, its conclusion marked by the axiom itself;
- a clause with nothing to draw (no conditions, a symmetry, the exchange of equal points) keeps the
  figure before it.

For the parallel postulate, which owns no words, this is the only page it has. A new figure plays its
construction quickly as the transition (design.md, *A new figure is drawn by its construction*);
clauses sharing one construction keep it.

## The order module grows: Pasch

December 2026, step 6's first move.

**What went in.**
- **A page owning no words, `pasch`,** after order. It holds the first build's rules not already in
  the book:
  - a point with a side is off the line, either side;
  - a point off a line is on its own side, and twice across is back;
  - nothing is on both sides (`false`);
  - any two points of the line name it;
  - Pasch's other three pieces: a segment with both ends on one side stays on it; a segment from a
    point of the line to a point off it is on one side; and where a segment joining opposite sides
    meets the line, it crosses it. With these, a segment with one part across the line is across as
    a whole.

  Each rule holds on 40 sampled figures. None of them is an own rule of a word, so the page owns
  nothing, as the spike found it must.
- **Same side's transitivity on the order page.** It is an own rule of `same-side`, so it has to be
  there: on `pasch` it would make the page extend `same-side`, and join every search that needs order.
  It costs nothing measurable.
- **A level for modules owning no words** (`strata`, saturate.ts). Level 0 is the modules a lemma's
  words need. Level 1 adds the modules owning no words that use only those. Level 2 is the rest.
  Without it, a lemma needing Pasch brought every other theory in with it: the windmill's search
  reached ratio, and I.34's page check found a proof through it.
- **The parallelogram said with sides.** Its definition said the diagonals cross at an invented m (way
  4 of *Six ways round*). Now it says each diagonal has the other two corners on opposite sides of
  it: `other-side b d a c` and `other-side a c b d`. That follows from the parallels, but the proof is a
  crossbar argument the engine cannot make, so it stays in the definition, as the crossing did.
  - The diagonals' lemmas no longer write the parallelogram out to name m. They say
    `parallelogram a b c d, collinear a m c, collinear b m d`, and Pasch's crossing piece gives the
    betweens.
  - I.33 says `other-side b d a c` where it said a crossing point m and two triangles.

**What it cost.** The bench, whole book, goal first:

| | Proved | Work | Goal time | `false` time |
|---|---|---|---|---|
| before | 75 | 18.16M | 19.4 s | 109.5 s |
| Pasch's page, in the second level | 75 | 19.23M | 20.2 s | 122.3 s |
| and the parallelogram with sides | 75 | 16.79M | 29.4 s | 67.3 s |
| and a level for Pasch | 75 | 15.49M | 11.6 s | 42.4 s |

Times vary with the machine's load; work does not.
- **The parallelogram's lemmas** take a third of the work. I.35 takes a tenth (1.41M to 134k). The
  invented m was a point every rule could match.
- **The windmill** proves at level 1 in 0.85 s, against 2.5 s at level 0 before. Its squares are
  parallelograms, so their diagonals now cross by Pasch.
- **Gained:** nothing yet. The spike's gains (the complements, the ratio lemmas) do not come back.
  The complements' proof cuts areas and needs no side step, so the spike's gain probably came from
  the book as it was then, not from Pasch. What Pasch is for is the restatements still to come.

**What it shows.** The first build's wall is gone, with no engine work beyond the level. Pasch's
pieces are in the book, and once the parallelogram uses them they cost less than nothing. Removing
an invented point pays twice: the statement reads as Euclid's, and the search has one point fewer
to match.

**The rectangle without x and n** (way 5). Its two lemmas said d-a extended past a to x, with x-c
crossing a-b at n, to carry the right angle across a-b. Now they say `rectangle a b c d` alone.
- The point past a was there already: `right d a b` unfolds to one, its definition's.
- One rule was added, on the direction page: `same-side c d a b: parallel a b d c, triangle a b c`.
  Points of a line running the way a-b does, through a point off it, are on one side of it: a
  segment between them across a-b would meet it. It is the first contrapositive written by hand
  (*What it teaches*, 1), and holds without the postulate.
- With it, Pasch's crossing puts the point past a across a-b from d, and so from c, and I.29 carries
  the angle.
- The lemmas take 143k work against 572k. The bench: 75 proved, 14.57M against 15.49M.

**The windmill said with inside** (way 4). Its definition put the squares outside the triangle with
two crossing points: f-c crosses a-b at x, and a-d crosses b-c at y.
- Those crossings say more than "outside". That a is inside the angle f-b-c, and c inside a-b-d,
  needs the angle at b to be less than a right angle: with an obtuse angle at b the squares still
  stand outside, but the angles at b no longer add. That is I.17, a comparison of sizes, so sides
  alone cannot replace x and y.
- So the definition says what the proof uses: `inside a f b c` and `inside c a b d`, with a comment
  on why it is said and not derived. No invented points, and the figure needs no other change.
- The windmill's lemmas prove at level 0, Pasch not needed, at 1.32M work against 3.0M, in 0.2 s.
  The bench: 75 proved, 10.46M work against 14.57M, and the search for `false` 19 s against 42 s,
  with none over budget (two before).

**What the three show.** Each invented point removed made the search cheaper, by a quarter to a
half, because every rule could match it. The book now checks in under two-thirds of the morning's
work. The windmill also shows where order ends: some crossings stand for sizes, and those wait for
inequalities (ledger).

**The blocked list, looked at again with sides in the book.** Sides were needed to state these; none
is blocked by sides any more. What blocks each now:
- **The circumcentre on a perpendicular bisector:** a case split. o is on the vesica's diagonal, and
  that it is as far from a as from b is proved separately for o between c and d and beyond them
  (angle-constructions, *Debts of the first constructions*). Joining the cases is the step missing.
  Still unproved with Pasch (`scripts/stress.ts`).
- **I.39–40:** sizes. Euclid argues by contradiction, the part equal to the whole.
- **III.20:** an undirected circle chapter, with cases for where the centre falls.
- **The nine-point circle:** Thales' converse first (sums or quadrance); its two order steps come
  after.
- **Turns into equal angles:** orientation across two figures, not one line's sides. Possible where
  the two angles share an arm's line (equal turns, same side, so equal angles), not in general.
- **`right` from a quarter turn:** existence, a point past the vertex.

The theorems taken as axioms are the same. Side-side-side needs cases (where the apexes' join meets
the base). Angle-side-angle needs existence (a point laid off on a ray) and the uniqueness of an
angle on one side. Both could become written proofs, but a written proof does not yet become a rule
(tools.md, option B), so demoting them waits for the reorganisation.

So the order module has done what sides alone can do. What the rest needs is one of three larger
things, each a decision:
1. **case splits** in the engine, beyond Horn clauses: the circumcentre, side-side-side, III.20;
2. **sizes** (inequalities, the ledger's *Later*): I.39–40, I.17 for the windmill, angle-angle-side
   proved;
3. **existence**, as construction steps in written proofs that become rules: angle-side-angle,
   `right` from a quarter turn.

**The vesica says its sides.** Its definition said two equilateral triangles on a-b, "drawn on
opposite sides (the clauses allow either)". Now it says `other-side c d a b`, so the planner no longer
guesses. `bisect` says `collinear c m d` where it said `between c m d` and `distinct c m`: Pasch
places m between c and d. It keeps `between a m b`: that a and b are across c-d from each other is
the rhombus's symmetry, not order. The vesica's lemmas take about three times the work (15k to 51k),
the bench 10.80M against 10.46M, all 75 still proved.

## Checking by module

December 2026, step 7's first half, as decided in November (*Theory modules: a first split*): a book
lists the modules it includes, and a listed module that uses an unlisted one is an error.

**What was built.**
- **Books in the contents.** `library/contents.json` has `books`, each a list of pages. The Euclidean
  book is every page (`books.euclid`, language/library.ts). The first other book is `neutral`:
  points-and-lines, order, pasch, length, circles, angle, angle-constructions and direction. That is
  Euclid I.1–I.28 with order, what the hyperbolic plane shares.
- **A book's list is checked** (`unlistedUses`, modules.ts). A listed module using one the list leaves
  out is reported with what it misses. The test leaves length out of the neutral book and gets angle,
  circles and angle-constructions back.
- **`scripts/theories.ts [book]`** (now `scripts/standing.ts --recheck`) replaces the prototype `without.ts`. It checks every lemma of the whole
  book that the book can state, with the book's rules alone, as pages check (distinct names where the
  plain search falls short).
  - It reads the definitions of every construction page whose modules the book has. Definitions
    assert nothing, so a parallelogram can be said in the neutral book, and I.34 checked there.
  - It lists the pages the book could include: those whose modules use only the book's.
- **Tests** (`tests/books.test.ts`): the neutral book proves its own pages; I.34 needs the postulate
  and the perpendicular to a chord does not.

**What it shows**, for the neutral book (4.3 s):
- **Its own pages:** 41 of 41 lemmas proved with its rules alone.
- **The rest of the book:** 25 lemmas can be said in it. 5 hold neutrally:
  - the perpendicular from the centre to a chord's midpoint;
  - equal chords' equal angles at the centre;
  - the tangent from a point;
  - the bisector's feet;
  - the inscribed square's sides.

  20 need what it leaves out: the parallels page, every parallelogram lemma, the rectangle, the
  square, the midline, the trisection, the inscribed triangle, the chord's foot and the two tangents.
- **"Needs more" is not "Euclidean".** It says the book has no neutral proof, not that none exists.
  The chord's foot and the equal tangents hold in the hyperbolic plane; their proofs here go through
  turns or the postulate. Telling those apart is what the second model is for: a lemma that needs more
  and still holds in the disk is a neutral theorem without a neutral proof.
- **Candidates:** parallels, turns and area use only the neutral book's modules. That is the finding of
  November again: the uses graph does not know what is Euclidean. The list does.

## Standing in two planes

December 2026 (roadmap 2.5): the library's lemmas read in both planes, by `scripts/standing.ts
--recheck`. Each lemma is proved in the Euclidean plane's theory. Its reach is the modules its proof
rests on. If the neutral theory can state it and its reach goes beyond that theory, it is checked again
with the neutral rules alone, and if it still fails there, it is weighed in the disk by sampling.

Of the 97 lemmas proved, 45 rest within the neutral theory by their own proofs. Of the 32 the neutral
theory can state but whose proofs reach beyond it:

- **2 prove in the neutral theory by another proof.**
- **24 fail in the disk: Euclidean,** each with a counterexample found by sampling:
  - Playfair, and I.29's alternate and co-interior angles (Parallels);
  - I.34 (opposite sides and angles of a parallelogram) and its diagonals bisecting each other
    (Parallelograms);
  - the rectangle's equal angles and diagonals, and the square's four equal sides;
  - every lemma of Triangles between parallels: a parallelogram's halves, I.35, I.41, a median
    halving a triangle, and the complements (I.43);
  - the windmill's and squaring's equal areas;
  - the trisection's equal parts.
- **6 hold in every sample of the disk, but no proof in the neutral theory is known yet.** Holding in
  both planes is evidence, not proof: a neutral theorem holds in every model of the neutral theory.
  These are the work this sort leaves:
  - I.33: `parallel a d b c: parallel a b d c, eq-length a b d c, other-side b d a c`, the ends of equal
    segments that never meet joined by lines that never meet;
  - the midline: `parallel d e b c: midline a b c d e`;
  - the foot of the perpendicular from a circle's centre halving the chord: `eq-length a m m b:
    chord-foot o a b m` (III.3's converse);
  - the two tangents from a point: `eq-length p a p b: tangents o a b p` and `eq-angle a p o b p o:
    tangents o a b p`;
  - the inscribed triangle's equal sides: `eq-length a c c e: inscribed-triangle o a b c d e f`.

  Their proofs here go through the Euclidean theories (Pythagoras for the chord, similar triangles
  for the midline). Neutral proofs would go through congruence: hypotenuse-leg for the chord and the
  tangents, side-angle-side for I.33. Some may need what the library does not have yet (the
  hypotenuse-leg theorem is itself proved by Pythagoras here).
- **None of the 32 resisted weighing in the disk.**

What is not here yet: the counterexamples are found but not shown (map.md, *Open questions*), and the
lemmas whose words have no meaning in the disk (turns, cyclic, ratio's) are not weighed there.

**Since (19 December 2026): two are left, I.33 and the midline.** Hypotenuse-leg is now an axiom in
Angle, in two rules (one general, one for the two feet of one perpendicular), in place of its proof
by Pythagoras. It gives the chord's foot and both tangent lemmas. The second rule needs `distinct a
m`: without it, a foot on an end of the chord makes every other end equal to it, and the library
proves `false` there, though sampling, which keeps distinct names apart, passed it. The hexagon now
says b and d lie inside the angles at o that their neighbours make, which gives the inscribed
triangle. The bench proves 79 of 98 lemmas (75 before), with work up from 11.58M to 13.75M, mostly in
the hexagon's search for `false`.

I.33 and the midline hold in every sample of the disk (I.33 also in a separate search aimed at a
counterexample). **Both are left open** (19 December 2026, George). I.33 has no neutral proof known to
us: Euclid's goes through I.29, which is the postulate.

The midline has a route, spiked in `scripts/prototypes/midline.ts` and not added to the library. It is
Saccheri's quadrilateral, using only side-angle-side and side-side-side, so no angles are added. All
of its 61 steps and the head check, in about 80 s:

1. Drop a perpendicular from a to d-e, with foot p, as Euclid does (I.12): the circle about a through d
   meets the line again at y, and p is the midpoint of d-y.
2. Double p through d to q and through e to r. Then there are right angles at q and r, and b-q = a-p =
   c-r.
3. The midpoints m of q-r and n of b-c give a line at right angles to both q-r and b-c.
4. So the two are parallel (I.27).

What keeps it out:

- **A word for the other meeting.** `circle-line-intersection` may give d again. The spike adds
  `second-meeting`; how construction words should work is the reorganisation's question.
- **An axiom for want of cases:** a right angle stays right whichever way along the line its arm is
  taken.
- **A degenerate triangle.** With the angle at d already right, the circle only touches the line and
  there is no y. The proof assumes it away, and random figures do not find it.
- **Length.** About sixty steps, many on which side of which line a point is, at ten times a step's
  usual budget.

It is a test case for cases and existence (*Later*): with them it should be much shorter.

## What next

The plan, agreed November 2026 (*Modules and strata: the design*). Steps 1 and 2 of *Sides, step by
step* are done: the `false` option reverted, and the narrow experiment.

1. **The strata spike:** done (*Modules and strata: the spike*). Goal first pays: a third less work
   on the book, and the first build's full side rules affordable when Pasch's pieces are a module
   owning no words. Strata go ahead, goal first.
2. **The module analysis as a tool:** done (`src/logic/modules.ts`, `scripts/modules.ts`,
   `tests/modules.test.ts`). The book has no problems, and every module uses only earlier files.
3. **Strata in the engine, goal first:** done. In both engines, through `saturate()`, so the
   checker, the pages and the marks use them. Same verdicts, a third less work, and the suite takes
   about 150 s against 270 s. Still open: a budget policy per level, and per-level diagnostics
   beyond the bench's count of searches reaching the second level.
4. **A book as a set of modules,** the order derived, in the app, the tests and the bench. Spiked
   with step 5 (*Theory modules: a first split*), then done (*Pages as modules: the move*).
5. **Rules into theory modules,** the first half of the reorganisation: done with the move. Every
   axiom is on the page of the latest word it mentions, or on a page extending a word it mentions
   (the parallel postulate); `tests/modules.test.ts` holds the book to it. Constructions have their
   own pages. Lemmas stay where they read, since a lemma is no rule and makes no module. Pasch's
   pieces as a module owning no words moves to step 6, where they are written.
6. **The order module grows** (Pasch's pieces, from the first build, as a module owning no words;
   begun, *The order module grows: Pasch*):
   - `same-side`/`other-side` and `inside`/`outside`, with Pasch's other half;
   - negations paired with their positives;
   - contrapositives written by hand, with their guards;
   - the rest of the six workarounds, then the blocked list (*Sides: the inventory*).
7. **Checking by module, then the hyperbolic plane**: another set of modules, with its parallels
   module and its figure. Checking by module is done (*Checking by module*). The hyperbolic plane
   now comes after the map in code: the roadmap's phases 1 and 2, toward [map.md](map.md). Phase 2's standing in two
   planes is recorded above (*Standing in two planes*); its six lemmas holding in both planes with no
   neutral proof are the open work.

Later, on the ledger:
- continuity as rules (E's intersection axioms, so that construction checks prove existence);
- inequalities.
