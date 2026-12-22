# The map

The target: how words, modules, theories, planes and models fit together, and how the code is laid
out to match. [architecture.md](architecture.md) describes the code as it is, and the
[roadmap](roadmap.md)'s *Next* is the way from there to here.

This was proposed on 5 December 2026 and agreed by George the same day, with two changes:
- the unit of content is a module, with no separate "page";
- there are no books: the reader reads one library in a chosen plane.

None of it is built yet. The satisfaction matrix and the standing table below are expectations, not
measurements. This document replaces *The map* in [foundations.md](foundations.md), whose first
sketch used "geometry", "chart" and "book" differently.

## In short

- **Two sides that meet in three places.** One side is what is said: words, modules and theories.
  The other is what it is said about: planes, their models, and the view. They meet in three places:
  - the word table: what each primitive word means in a plane;
  - satisfaction: which axioms hold in which plane;
  - standing: whether a lemma is ✓, ✗ or ? in each plane.
- **Nothing is declared that can be found.** A word's module comes from its own rules, as now. A
  plane's theory is the set of modules whose axioms hold in it. It is found by sampling and pinned
  in a test.
- **Words are written over measures.** A plane supplies measures, such as distance, angle, side and
  where two lines meet. Each primitive word's meaning is written once, in terms of those measures. A
  plane gives meaning to exactly the words whose measures it has, and it names no word.
- **The canvas is an inversive plane.** Euclidean, hyperbolic, spherical, elliptic and inversive
  geometry each have a model in which lines and circles are circles or straight lines of the
  canvas. The planner works there, once, for all of them, as today's planner already does.
- **A plane has several models.** The Poincaré disk and the half-plane are related by a map that
  keeps circles circles. One model plans the figure, and any of them can show it.
- **The reader reads the library in a plane.** The library is every module, in one curated order.
  The reader chooses a plane and sees which modules hold in it. They can switch plane anywhere, and
  every mark re-reads.

## The concepts

**What is said**

- **Word.** A predicate, primitive (`between`, `eq-length`) or defined (`parallelogram`).
  - It has one name and one arity across the library.
  - Its meaning comes from the plane it is read in.
- **Module.** A `.geo` file: rules (axioms and definitions), lemmas with their proofs, and prose.
  - A word belongs to the module that holds its own rules.
  - A module uses the modules whose words its rules mention.
  - Its rules are what it adds to a theory. Its lemmas are claims checked in a theory, and they add
    nothing to the module, as now.
  - The reader sees a module as a page of text with its figure. "Page" is the interface's word for
    that view, not a concept of its own.
- **Theory.** A set of modules, closed under uses.
  - Theories are worked out. A plane's theory is the modules that hold in it. The theory common to
    several planes is the modules they all satisfy: neutral geometry is the theory common to the
    Euclidean and hyperbolic planes.
  - A theory need not belong to a plane, because the engine checks in any set of modules. Two
    examples: every module but `pasch`, to see what a proof needs; or the library plus a reader's
    axioms that hold in no plane.

**What it is said about**

- **Plane.** A structure the words can be read in, up to isomorphism: the Euclidean plane, the
  hyperbolic plane, the affine plane, the sphere.
  - In code it is five things:
    - its measures;
    - its domain: where points can be, and how to sample them;
    - its tools: the loci its ruler and compass give;
    - its motions: its group, in Klein's sense;
    - its models.
  - "Plane" is the standard word for these structures (Hilbert planes, affine and projective planes,
    the Fano plane). The sphere is the one that is not usually called a plane.
- **Model.** A plane represented on the canvas.
  - Examples: the Euclidean plane as itself; the Poincaré disk and the half-plane for the
    hyperbolic plane; stereographic projection for the sphere.
  - A plane's models are isomorphic, so each gives the same evidence. One model plans, and the
    others are reached by a map.
- **View.** What the reader moves: zoom and pan. For a plane with motions it also includes moving
  the plane itself under the figure, such as recentring the disk.

**And**

- **Library.** Every module, the reader's own included, in one curated order (below).
- **Canvas.** The surface figures are drawn on: an inversive plane, with generalised circles and the
  Möbius maps between models.

"Geometry" is not a term of the system. In prose it keeps its everyday sense, a subject: *neutral
geometry* is the neutral theory and what follows from it. Neutral geometry has no plane of its own,
since every figure is drawn in some plane.

**Two senses of model.**
- Logicians call any structure in which a theory holds a model of it. In that sense the Euclidean
  and hyperbolic planes are both models of the neutral theory, and they are unalike.
- Geometers call the disk and the half-plane models of the hyperbolic plane, and those are alike:
  one plane, drawn two ways.

Here the first sense is called a plane and the second a model.

## How they meet

Every link but the library's order is worked out from content.

- **Word to module.** A word belongs to the module holding its own rules. Built (`logic/modules.ts`).
- **Module to theory.** A theory is closed under uses: a module that uses one outside the theory is
  an error. Built (`unlistedUses`).
- **The word table.**
  - A primitive word has meaning in a plane when the plane has every measure that word's meaning
    uses.
  - A module can be read in a plane when every word it uses has meaning there.
- **Satisfaction.** Each axiom is sampled in each plane: take figures in which its body holds, and
  check its head on each.
  - A failure is a counterexample, and it is certain. A pass is evidence.
  - A plane's theory is the set of modules all of whose axioms pass.
  - The same check ran on Pasch's rules in the Euclidean plane in December 2026.
  - Sampling is only as good as its samples, so the matrix is pinned in a test. A module that starts
    or stops holding somewhere fails the suite until someone looks at it.
- **Standing.** A lemma's standing in a plane:
  - ✓ when it is proved from that plane's theory;
  - ✗ when a figure in the plane satisfies its hypotheses and not its claim;
  - ? otherwise.

  Both ✓ and ✗ at once (!) is an alarm: either a module was wrongly found to hold, or there is a
  bug.

## The library and its order

A book used to do three jobs. Each now has a better home:
- **Its choice of modules (its theory)** becomes the chosen plane's theory, or the theory common to
  several planes.
- **Its order** becomes the library's one order.
- **Its default plane** becomes the reader's choice. The reader starts in the Euclidean plane.

The rules for the library:

- **One order, worked out, not written.** Chapter files (`library/chapters/*.md`) name their
  modules, and the chapters, then each chapter's modules, go in an order the modules' needs allow,
  what most others rest on first: `src/language/chapters.ts`. (Until December 2026 the order was
  curated in a `contents.json`.)
  - It must respect uses: a module comes after the modules whose words it uses. A test holds it to
    that.
  - Beyond that, the curation follows Euclid: what holds in more planes comes first. He proves
    I.1–28 before he first uses the parallel postulate in I.29. Today's neutral list is exactly the
    library's first eight modules.
  - The order branches at the parallel postulate. After the neutral modules, the Euclidean and the
    hyperbolic modules are alternatives. The affine plane cuts across both: it takes parallels and
    leaves out length and circles.
  - One order still serves every plane, as long as each plane's view folds away what does not hold
    there.
- **A module has one of three states in a plane:**
  - it holds;
  - it fails, shown with a counterexample;
  - it cannot be read, because a word it uses has no meaning there (circles in the affine plane).

  Modules of definitions only (the construction modules) assert nothing, so they hold wherever their
  words can be read. Their lemmas carry the news: I.34 is ✗ in the disk.
- **A module holds or fails as a whole.** That is what makes "the modules a plane satisfies" well
  defined. It is also the rule for module boundaries in the reorganisation: no cell of the
  satisfaction matrix is half true.
  - Where a word's rules divide, the division is a module boundary. `parallel` is symmetric in the
    disk, but Playfair's uniqueness fails there.
  - The rules that fail go in a module of their own that extends the word. The parallel postulate's
    two rules already work this way.
- **The neutral theory** is worked out: the modules in both the Euclidean and the hyperbolic plane's
  theories (`standing/theory.ts`). A plane's theory is the modules that hold there and whose needs do
  (`library/discovery.json`).
- **The reader's modules** are modules like any other. Write an axiom and the library says in which
  planes it holds, and shows the figure that breaks it where it does not.
- ***Beyond the book*** (`extra/beyond.geo`), the stress test, was written in the earlier book's
  words and left the app with it (December 2026): it defined words the new book has differently.

Left open for the reorganisation and the redesign:
- how failing and unreadable modules show in a plane's reading;
- how planes are compared: several chosen at once, with a mark per plane on each lemma;
- whether one order is ever not enough: one order until a reader needs another.

## Klein's two families, and the canvas

Klein saw a geometry as a space with a group of motions. Two families matter here.

**Circles stay circles: planes inside the inversive plane.**

| Fix | Plane |
|---|---|
| a point at infinity | the Euclidean plane |
| a circle | the hyperbolic plane, as Poincaré's disk |
| the antipodal map | the sphere |
| the antipodal map, with antipodes identified | the elliptic plane |

**Lines stay straight: planes inside the projective plane.**

| Fix | Plane |
|---|---|
| a line | the affine plane |
| a conic | the hyperbolic plane again, as Klein's disk |
| an imaginary conic | the elliptic plane, in the gnomonic view |

**Elements plans in the first family.** It draws with ruler and compass, so circles must stay
circles.
- Every plane in that family has a model in which its lines and circles are generalised circles:
  circles or straight lines of the canvas.
- The planner's curves and intersections are exactly that today. They serve all of these planes
  unchanged.
- The affine and projective planes have no circles, so their lines are drawn straight in the
  Euclidean model.
- Klein's disk and the globe bend circles into ellipses. They come later, as models for display
  only, once pens can draw conics.

**One substrate under every figure:** generalised circles, their arcs and intersections, and the
Möbius maps between models. Taking the disk to the half-plane is one such map, and so is recentring
the disk.

## The planes one by one

What a plane measures decides which words have meaning in it. "First tests" is the part of the map
that plane would be the first to exercise.

| Plane | Measures | Words with meaning | Models | First tests |
|---|---|---|---|---|
| Euclidean | all: distance, angle, side, where lines meet, area, direction, ratio | all 19 primitives | itself | the refactor: nothing may change |
| Hyperbolic | distance, angle, side, between, where lines meet, area as defect | all but `eq-turn` and `eq-spread` | the disk (plans), the half-plane; Klein's disk later | a second plane; a word whose kind changes (`parallel`); several models |
| Sphere | distance, angle, side, where lines meet, area as excess; separation for order | the same, without `between` | stereographic (plans); the globe later | order as a module that can be replaced |
| Elliptic | as the sphere, without sides | as the sphere, without the sides | a hemisphere, with opposite points of its rim identified | a line that does not divide the plane |
| Affine | on a line, between, side, where lines meet, direction, area up to scale, ratio along a line | `collinear`, `between`, the sides, `parallel`, `eq-area` | the Euclidean model, under shears | words with no meaning; modules that must split |
| Projective | on a line, separation, cross-ratio | `collinear`, and words still to write | a chart of the plane; the hemisphere | points off the canvas; duality |
| Inversive | on a circle, angle between circles | `concyclic`, but not `collinear` | the plane with ∞; the Riemann sphere | ∞ as a point; `concyclic` as a primitive |
| Finite | incidence only | `collinear` | a fixed diagram | a plane without continuity |

**Euclidean.**
- Its theory is every module, and every word has meaning in it.
- Its one model is itself, and its tools are today's loci.
- Phase 1 puts exactly today's behaviour behind the new interfaces, so this plane is the refactor's
  test: every verdict, figure and bench count stays the same.

**Neutral** is a theory, not a plane.
- It is points and lines, order, Pasch, length, circles, angle with its constructions, and
  direction, read in the Euclidean plane or in the disk.
- Its 41 lemmas prove today, and each should stay ✓ in both planes.

**Hyperbolic.** Its theory is the neutral modules plus a module of its own.
- **Two hyperbolic axioms can be written as Horn clauses today:**
  - *No rectangles*: `false` given four right angles round a quadrilateral. In neutral geometry with
    continuity this amounts to the hyperbolic parallel postulate.
  - *Similar triangles are congruent*: equal angles give equal sides.

  Both fail in the Euclidean plane.
- **Its lines have no direction,** so `eq-turn` and `eq-spread` have no meaning there. The turns,
  quadrance, cyclic and ratio modules all use turns, so none of them can be read there.
- **`parallel` changes kind.** In the Euclidean plane it is an equation (same direction), and its
  tool places a point. In the disk it means the lines do not meet. That is a condition, like an
  order fact: it chooses and checks, but removes no freedom.
- **Its tools are fewer:** the disk has no parallel tool, no Thales circle and no area lines.
- **Its models** are the disk, which plans, and the half-plane, reached by the Cayley transform.

**Sphere and elliptic plane.**
- **Lines behave differently on the sphere:**
  - two points do not always make one line, since antipodes lie on many;
  - lines are closed;
  - every two lines meet.
- **Order becomes separation.** `between` loses its meaning, and order becomes separation, a
  relation on four points. A line still divides the sphere, so the sides keep their meaning.
- **Some congruence holds and some fails:**
  - angle-side-angle and side-angle-side hold;
  - angle-angle-side fails for large triangles;
  - similar triangles are congruent.

  The angle module would split along that line.
- **Models:** the planning model is stereographic projection.
- **The elliptic plane** identifies antipodes, and there a line no longer divides the plane.

**Affine.** The Euclidean plane without distance or angle.
- **Words without meaning:** `eq-length`, `eq-angle` and `circle` have no meaning there.
- **`eq-area` keeps its meaning,** because an affine map scales every area alike.
- **Its tools** are the ruler and the parallel ruler, with no compass.
- **Its theory is ordered affine geometry,** which the library does not have yet. Parallelograms and
  midpoints lean on length and angle today, and writing it is the module split the reorganisation
  needs anyway.
- **A view can apply a random shear** to show what survives.

**Projective.**
- **Points at infinity are ordinary points,** and lines always meet.
- **Separation replaces `between`,** there is no distance or angle, and the measure is the
  cross-ratio.
- **Models:**
  - a chart of the plane, from which points at infinity leave the canvas;
  - the hemisphere, which keeps every point on the canvas.
- **Duality** between points and lines asks for lines as objects of their own (decision 9).

**Inversive.** The canvas's own geometry.
- Its points include ∞, and circles and lines are one kind of curve.
- `concyclic` is its primitive. `collinear` is not a word of it, since a line is a circle through ∞.
- That answers the ledger's question about `circle` and `concyclic` from the other side.

**Finite planes.** The Fano plane and the affine planes of order n have no continuous figure.
- **Evidence** comes from enumerating every assignment of points.
- **A drawing** is a fixed diagram whose points are chosen, not dragged.
- **They test** that the plane interface does not assume continuity: no tools, and enumeration where
  the others sample.

**Out of reach.**
- **Taxicab geometry.** Two circles can meet in a segment there, which breaks the planner. Evidence
  and the solver would still work.
- **Solid geometry.**

The algebraic lens is not a plane at all. It is a further way to read measures, as polynomials, in
the Euclidean plane or in Wildberger's geometry over a finite field.

## Which axioms hold where

Satisfaction, module by module, as expected before any of it is measured, in the earlier book's
modules. Phase 1 measures the Euclidean column and phase 2 the hyperbolic one. The new library's
verdicts are measured, in `library/discovery.json`.

| Module | Euclidean | Hyperbolic | Sphere | Affine | Projective | Why, where it fails |
|---|---|---|---|---|---|---|
| points-and-lines | ✓ | ✓ | ✗ | ✓ | ✓ | sphere: two antipodal points lie on many lines |
| order | ✓ | ✓ | ✗ | ✓ | — | sphere: lines are closed, so betweenness fails; projective: separation instead |
| pasch | ✓ | ✓ | ✗ | ✓ | — | as order |
| length | ✓ | ✓ | ~ | — | — | sphere: the rules that use between |
| angle | ✓ | ✓ | ~ | — | — | sphere: angle-angle-side fails for large triangles |
| direction | ✓ | ✓ | ✗ | — | — | sphere: equal alternate angles, and still the lines meet (I.27); affine: it uses angle |
| parallels | ✓ | ✗ | ✓* | — | — | hyperbolic: two parallels through one point; *sphere: vacuously, since no two lines are parallel |
| turns | ✓ | — | — | — | — | lines have no common direction outside the Euclidean plane |
| area | ✓ | ~ | ~ | — | — | congruence and cutting hold; the shear (I.37) and the median (I.38) fail |
| quadrance, cyclic, ratio | ✓ | — | — | — | — | each uses turns |
| hyperbolic (proposed) | ✗ | ✓ | ✓ | — | — | the Euclidean plane has rectangles; the sphere has none either |

The cells mean:
- ✓: every axiom holds.
- ✗: one fails, with a counterexample.
- ~: some hold and some fail, so the module must split.
- —: a word it uses has no meaning there.

The matrix is kept per axiom; the table shows it per module.
- **A ~ cell** is where a module must split, and the per-axiom detail says where. For example, area
  divides into a neutral part (congruence and cutting) and a Euclidean part (the shear and the
  median).
- **Modules of definitions only** have no row, since they assert nothing.

## A lemma's standing

**A ✓ keeps the modules its proof used.** Proofs already record each step's rule, and each rule its
module.
- If those modules all hold in a plane, the ✓ holds there with no further search.
- If not, a check in that plane's theory runs when the reader asks for it. Strata make the smaller
  theory's search the cheaper one.
- Evidence comes from sampling the lemma's figure in the plane.

| Lemma | Euclidean | Hyperbolic | Why |
|---|---|---|---|
| I.5 `? eq-angle a b c a c b: eq-length a b a c` | ✓ | ✓ | its proof uses neutral modules only |
| I.34 `? eq-length a b c d: parallelogram a b c d` | ✓ | ✗ | the disk has parallelograms whose opposite sides differ, drawn as the counterexample |
| III.3's converse `? eq-length a m m b: chord-foot o a b m` | ✓ | ? | true in the disk, but its proof here goes through Pythagoras; a neutral proof (hypotenuse-leg) is wanted |
| Playfair `? collinear c d e: parallel a b c d, parallel a b c e` | ✓ | ✗ | the disk draws two parallels through c |
| No rectangles, in the proposed hyperbolic module | ✗ | ✓ | an axiom there; the Euclidean plane has rectangles |

This is the audit of the 20 lemmas that need more than the neutral theory (`scripts/standing.ts --recheck`).
- Those that hold in the disk, like the chord's foot, are neutral theorems still without a neutral
  proof.
- Those that fail there are Euclidean, and their counterexamples can be shown.

## The code

**Three rules:**
- **The engine names no word.** This is the rule today, kept.
- **The planes name no word.** They are mathematics: measures, curves, maps and samples.
- **The word table is the one place words meet planes** (`figure/words.ts`, since phase 1.2).

**The layers.** Each arrow is an import. The logic and the planes never import each other. The figure
layer joins words to planes, and standing sits above both, as `verdict.ts` does today.

```
  app        components · composables · views · workers
   │
  standing   evidence and verdicts per plane · the satisfaction matrix
   │                          │
  logic      unfold ·         figure     word table · depiction · planner · solver · pens
   │         saturate ·         │
   │         check · modules    │
  language   lexer · parser ·  planes    measures · tools · domain · motions · models
   │         the library        │
  library    the modules        substrate   generalised circles · arcs · Möbius maps
             (.geo) in order
```

**What a new plane supplies.** A written fact travels from the module to the figure in six stages:
unfold, then the word table, the planner, the model, depiction, and the pens. A new plane supplies
only:
- measures, which give words meaning;
- tools, domain and samples, which give curves;
- models, which map the planning model to the one shown.

Everything else is shared by every plane.

**Directories.**

```
src/
  library/      the modules (*.geo), each with its needs; chapters/*.md; the records the page reads
  language/     lexer, parser, library.ts (loads the library), needs.ts, chapters.ts (the order)
  logic/        today's kb/: unfold, saturate, check, modules; theories worked out
  planes/       plane.ts (the interface), substrate.ts, euclidean/, then hyperbolic/, affine/;
                each plane's plane.md: its title, prose, models, and a sentence for each word it
                reads (planeFile.ts)
  figure/       today's geometry/: words.ts, depiction.ts, planner, solver, pens, scene
  standing/     evidence, verdicts per plane, the satisfaction matrix
  components/ composables/ views/ workers/      the app, as now
```

**The interfaces, sketched.** A plane is mathematics only. Each measure and tool is optional, because
a plane has what it has.

```ts
// planes/plane.ts: no word, no rule
interface Plane {
  id: string                        // 'euclidean', 'hyperbolic', 'sphere'
  measures: Measures                // what can be measured in it
  domain: Domain                    // where points can be; samples at every scale
  tools: Tools                      // the loci its ruler and compass give
  motions?: Motions                 // its group: move a figure without changing it
  models: Model[]                   // ways onto the canvas; the first one plans
}

interface Measures {
  onLine?(ps: Point[]): number                     // how far from one line
  between?(a: Point, b: Point, c: Point): number
  side?(p: Point, a: Point, b: Point): -1 | 0 | 1
  meet?(a: Point, b: Point, c: Point, d: Point): Point | null
  distance?(a: Point, b: Point): number
  angle?(a: Point, b: Point, c: Point): number     // unsigned, at b
  area?(a: Point, b: Point, c: Point): number
  direction?(a: Point, b: Point): number           // only where lines have one
}

interface Tools {                   // curves of the substrate, in the planning model
  line?(a: Point, b: Point): Curve
  circle?(centre: Point, radius: number): Curve
  bisector?(a: Point, b: Point): Curve
  rays?(vertex: Point, from: Point, angle: number): Curve[]
  perpendicular?(at: Point, a: Point, b: Point): Curve
  parallel?(through: Point, a: Point, b: Point): Curve   // the Euclidean and affine planes
}

interface Model {
  id: string                        // 'euclidean', 'disk', 'half-plane'
  fromPlanning: Mobius              // circles stay circles
  boundary?: Curve                  // the disk's rim
}
```

**The word table** is today's relation table with its formulas gone.
- A word's meaning is one of two kinds:
  - a gap: zero when the word holds, an equation that removes one freedom;
  - a condition: it chooses and checks, like an order fact.
- A word can list more than one meaning, and the first whose measures the plane has is used. That is
  how `parallel` changes kind between the Euclidean plane and the disk.

```ts
// figure/words.ts: the one place words meet planes
const words = {
  'eq-length': {
    arity: 4,
    means: [{ uses: ['distance'], gap: (m, [a, b, c, d]) => m.distance(a, b) - m.distance(c, d) }],
    loci: compass,                  // a circle about a placed end, as long as a placed equal segment
  },
  parallel: {
    arity: 4,
    means: [
      { uses: ['direction'], gap: (m, [a, b, c, d]) => turnBetween(m.direction(a, b), m.direction(c, d)) },
      { uses: ['meet'], holds: (m, [a, b, c, d]) => !m.meet(a, b, c, d) },   // the disk: a condition
    ],
    loci: parallelRuler,            // only where the plane has the tool
  },
}

// figure/depiction.ts: how a written word is drawn, in figure objects; no plane
const depiction = {
  circle: { draw: ([o, p, q], pen) => pen.circle(o, [p, q]) },
  right: { mark: 'square', drawsBody: true },
  'eq-length': { classMark: 'ticks' },
}
```

**The library has no manifest.** The order is worked out from the chapters and the needs, and
theories from the planes.

**From the files before phase 1.** Phase 1.1 made the moves of directories and names. The rest of
the table is the later steps' work.

| Today | Target |
|---|---|
| `language/book/*.geo`, `contents.json` (`pages`, `books`) | `library/*.geo`, `library/contents.json` (`modules`, in order) |
| `language/extra/beyond.geo` | `library/extra/beyond.geo` |
| `language/book.ts` (`books`, `pagesOf`, `rulesOf`) | `language/library.ts`: the modules and their order; theories worked out in `logic/` |
| `kb/` | `logic/`, unchanged inside; `modules.ts` works out theories |
| `geometry/relations.ts` | `figure/words.ts` (meaning over measures, and the loci a fact gives) and `figure/depiction.ts` |
| `geometry/measure.ts`, and the formulas inside `relations.ts` | `planes/euclidean/` |
| `construction.ts`: `curvesOf`, `curveOf`, `intersect` | each plane's `tools.ts`; `planes/substrate.ts` for curves, arcs, intersections and Möbius maps |
| `construction.ts`: planning, realising, branches, legibility | `figure/planner.ts`, naming no word |
| `solver.ts` | `figure/solver.ts`, on the word table's gaps, inside the plane's domain |
| `evidence.ts`, `verdict.ts` | `standing/`: evidence and verdicts per plane, and the satisfaction matrix |
| `figure.ts`, `marks.ts`, `scene.ts` | `figure/`: pens over figure objects, drawn as arcs |
| `scripts/books.ts` | `scripts/standing.ts`: the matrix, and every lemma's standing in each plane |

## What the interface must offer

These are what the map asks of the redesign. Each is something the reader should be able to reach
or see. How it looks, and how the concepts sit together on the screen, is decided in the redesign.

- **Things to open:**
  - the library, read in a plane, in its order, with each module's state;
  - a module: text and figure, as a page is today;
  - a word: its meaning in each plane, its definition, its lemmas;
  - a plane: its models, what it measures, and which modules hold in it, with figures;
  - the atlas.
- **The atlas.** The satisfaction matrix as something to read. A cell opens its counterexample, such
  as Playfair failing in the disk or the shear failing on the sphere. The map becomes visible in the
  product, as the index makes the vocabulary visible today.
- **Plane and model, on the figure.**
  - A module offers every plane that gives meaning to all its words. The vesica can be read in the
    Euclidean plane, the disk or on the sphere, and a parallelogram in the Euclidean plane or the
    disk.
  - Within a plane, the reader can choose a model, such as the disk or the half-plane.
  - In a plane with motions, moving the plane under the figure is a gesture of its own.
- **Verdicts that re-read.**
  - Switching plane re-reads every mark.
  - A ✗ in the disk opens its figure, such as a hyperbolic parallelogram whose opposite sides differ.
  - A quiet sign can tell a ✓ that holds in every plane the module can be read in from one that holds
    only in the current plane.
- **Words without meaning, said plainly.** In the affine plane `eq-length` has no meaning, and the
  module says so, as it reports unread words today.
- **The workbench.** A reader's own rule is tested in every plane: where it is true, and the figure
  that breaks it where it is not.

## Decisions

George agreed the structure on 5 December 2026, with two changes: the unit of content is called a
module, and there are no books. The proposal's other recommendations stand as the plan. Any of them
can be reopened.

1. **Names:** word, module, theory; plane, model, view; library and canvas. The directories are
   renamed all at once, at the start of phase 1 (*The code*, above).
2. **Theories are worked out, never declared.** This is November's rule ("dependencies come from
   the content") carried over to planes.
3. **Words are written over measures,** in one word table, and planes name no word. The alternative
   was a relation table per plane, which repeats each word's meaning in every plane.
4. **The canvas is an inversive plane.** Models for display only (Klein's disk, the globe) wait for
   conic pens.
5. **A plane is a view on any module whose words it gives meaning to.** The reader chooses the
   plane, and verdicts re-read.
6. **A ✓ keeps the modules its proof used.** A check in another plane's theory runs on demand.
7. **The third plane is the affine plane.** It forces the module splits the reorganisation needs, and
   it shares the Euclidean model.
8. **The order of the phases:** the map in code, then the hyperbolic plane, then the affine plane,
   then the reorganisation, then the interface. The reorganisation decides what the interface
   shows.
9. **Points only, for now.** Lines and circles as objects of their own wait until projective duality
   or inversive circles need them.

## Open questions

- **How a plane's reading shows its modules.** How failing and unreadable modules appear, and how
  planes are compared (the redesign).
- **Ideal points and points at infinity.** These are objects of some planes but not others, with their
  own words (*Later*).
- **Motions as objects.** A module about the modular group would need maps one can name (*Later*).

### Found while reading pages in the disk (December 2026)

Issues met in phase 2, recorded for the redesign, which decides what to do about them. Nothing here
is decided.

- **A module outside the plane's theory can be opened.** It comes in three kinds, which may want
  different handling:
  - its axioms fail there (the parallel postulate, the shear);
  - some fail and some hold (quadrance, ratio), which the reorganisation's rule (no half-true cell)
    would split;
  - its words have no meaning there (turns, cyclic). This state might be made impossible to reach
    rather than shown.
- **What a page shows today in such a case is provisional.** A "Not here" notice gives the module's
  verdict from `discovery.json` (any such page, not one in particular). The page's own axioms are not
  assumed, and its lemmas are checked without it.
- **Axioms have a standing per plane too** (✓ sampled, ✗ with a counterexample, unread). How to show
  it is open. Reusing the lemmas' verdict marks for axioms could confuse, since a lemma's ✓ is a
  proof and an axiom's is a sample. Today `discovery.json` keeps each module's verdict (holds,
  fails, meaningless, or empty when none of its statements has a figure), how it is known, its failing
  axioms, and how many of its statements have a figure when not all do (`standing/discovery.ts`).
- **A ✗ has a counterexample,** for lemmas (I.34 in the disk) and for axioms (Playfair). Nothing
  shows the figure yet.
- **Some figures the disk can only solve,** not construct: similar triangles (the third angle holds
  only at the axiom's own conclusion) and sum-of-squares (no locus is a generalised circle). The page says
  "Solved", which reads as a fault, though nothing is wrong.
- **Words with no locus in the disk.** `parallel` there is a condition: two segments that never meet,
  with no arrows, since in the disk parallelism is no equivalence. Correct, though it may look as if
  nothing was drawn.
- **Navigation:** whether a plane's reading hides, folds or shows the modules outside its theory, and
  how the reader is offered a plane where a page holds.
