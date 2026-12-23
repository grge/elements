# The map

How words, modules, theories, planes and models fit together, and why the code is laid out as it is.
[architecture.md](architecture.md) describes the code itself, and the [roadmap](roadmap.md) says what
is next.

This was proposed on 5 December 2026 and agreed by George the same day, with two changes:
- the unit of content is a module, with no separate "page";
- there are no books: the reader reads one library in a chosen plane.

It was the target of December 2026's work, and most of it is now built: modules and theories, the word
table, the interface, seven planes (the Euclidean, the hyperbolic, the affine, the projective, the
sphere, the elliptic and the inversive) and eight finite ones, and each module's verdict in each of them.
Still ahead are some further models; where the text below speaks of those, it is a plan.

## In short

- **Two sides that meet in three places.** One side is what is said: words, modules and theories.
  The other is what it is said about: planes, their models, and the view. They meet in three places:
  - the word table: what each primitive word means in a plane;
  - satisfaction: which axioms hold in which plane;
  - standing: whether a lemma is ✓, ✗ or ? in each plane.
- **Nothing is declared that can be found.** A word's module comes from its own rules, as now. A
  plane's theory is the set of modules whose axioms hold in it. It is found by sampling and
  kept as a record.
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
- **Theory.** A set of modules, closed under needs.
  - Theories are worked out. A plane's theory is the modules that hold in it. The theory common to
    several planes is the modules they all satisfy: neutral geometry is the theory common to the
    Euclidean and hyperbolic planes.
  - A theory need not belong to a plane, because the engine checks in any set of modules. Two
    examples: every module but one, to see what a proof needs; or the library plus a reader's axioms
    that hold in no plane.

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

Every link is worked out from content; only what a module needs is written, and it is checked.

- **Word to module.** A word belongs to the module holding its own rules. `logic/modules.ts` works it out.
- **Module to theory.** A theory is closed under needs: a module is in it only if every module it needs
  is (`standing/theory.ts`).
- **The word table.**
  - A primitive word has meaning in a plane when the plane has every measure that word's meaning
    uses.
  - A module can be read in a plane when every word it uses has meaning there.
- **Satisfaction, and discovery.** Each axiom is sampled in each plane: take figures in which its body
  holds, and check its head on each.
  - A failure is a counterexample, and it is certain. A pass is evidence.
  - A module's verdict comes from its axioms and from whether anything it says has a figure
    (`standing/discovery.ts`): it holds, fails, is empty or is meaningless there.
  - Sampling is only as good as its samples, so the verdicts are kept as a record
    (`library/discovery.json`). A module that starts or stops holding somewhere shows as a change to it.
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
  what most others rest on first: `src/language/chapters.ts`.
  - It must respect uses: a module comes after the modules whose words it uses. A test holds it to
    that.
  - Beyond that, the curation follows Euclid: what holds in more planes comes first. He proves
    I.1–28 before he first uses the parallel postulate in I.29.
  - The order branches at the parallel postulate. After the neutral modules, the Euclidean and the
    hyperbolic modules are alternatives. The affine plane cuts across both: it takes parallels and
    leaves out length and circles.
  - One order still serves every plane, as long as each plane's view folds away what does not hold
    there.
  - A chapter's introduction is the same in every plane, so it says only what is true in each that shows
    it. What sets a plane apart is said on its front page. Euclid's page, and the chapters read there,
    name no other plane: a reader starts there, and does not yet know of them.
- **A module has one of four states in a plane:**
  - it holds;
  - it fails, with a counterexample;
  - it is meaningless, because a word it uses has no meaning there (circles in the affine plane);
  - it is empty, because nothing it says has a figure there (right angles in the affine plane). It is
    then true and says nothing, and stays out of the plane's theory.

  Modules of definitions only (the construction modules) assert nothing, so they hold wherever their
  words can be read. Their lemmas carry the news: I.34 is ✗ in the disk.
- **A module holds or fails as a whole.** That is what makes "the modules a plane satisfies" well
  defined. It is also the rule for module boundaries: no module is half true in a plane.
  - Where a word's rules divide, the division is a module boundary. `parallel` is symmetric in the
    disk, but Playfair's uniqueness fails there.
  - The rules that fail go in a module of their own that extends the word. One parallel, and
    Parallels and angles, are the Euclidean ones.
- **The neutral theory** is worked out: the modules in both the Euclidean and the hyperbolic plane's
  theories (`standing/theory.ts`). A plane's theory is the modules that hold there and whose needs do
  (`library/discovery.json`).
- **The reader's modules** are modules like any other. Write an axiom and the library says in which
  planes it holds, and shows the figure that breaks it where it does not.

Left open for the redesign:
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
- The affine plane has no circles, so its lines are drawn straight in the Euclidean model. The projective
  plane has none either, but it is closed, so it is planned on the elliptic plane's disk.
- The globe and the models that straighten a plane's lines (Klein's disk, the flat projective plane) bend
  circles into ellipses. They are models for display only, drawn from places along each curve.
- A conic is the one curve of the canvas that is not a circle. It is given by its places
  (`substrate.ts`, `Path`), and the planner meets it with the rest.

**One substrate under every figure:** generalised circles, their arcs and intersections, and the
Möbius maps between models. Taking the disk to the half-plane is one such map, and so is recentring
the disk.

## The planes one by one

What a plane measures decides which words have meaning in it. The last column is what the
plane asks of the map that no plane before it does.

| Plane | Measures | Words with meaning | Models | What it tests |
|---|---|---|---|---|
| Euclidean | all: distance, angle, side, where lines meet, area, direction, ratio | all but the other planes' own | itself | where the others part from |
| Hyperbolic | distance, angle, side, between, where lines meet, area as defect, ideal ends | all but turns and inversion | the disk (plans), the half-plane, Klein's disk | a second plane; a word whose kind changes (`parallel`); several models |
| Affine | on a line, between, side, where lines meet, slides, area up to scale, cross-ratio | all but circles; equal lengths and angles as slides and half turns | the Euclidean model, under shears | words that mean less |
| Projective | on a line, separation, cross-ratio | `collinear`, `eq-cross-ratio`, `separate`, `conic` | a disk whose opposite rim points are one (plans); flat, without the line at infinity | almost no words; points at infinity like any others; duality |
| Sphere | distance, angle, side, `between` the short way round, where lines meet, area as excess, a quarter turn | the same as the hyperbolic, without `limiting`; `inverse`, `quarter-apart` | stereographic (plans); the globe | two different points that define no line; lines that close up |
| Elliptic | whether points are on a line, cross-ratios, a quarter turn | the projective plane's, and `quarter-apart` | a disk whose opposite rim points are one | a line that does not divide the plane; a rim that is walked through |
| Inversive | on a circle, how two circles cross, inversion | `concyclic`, `off-circle`, `touch`, `orthogonal`, `inverse` | the plane with ∞ in a corner (plans); a ball | ∞ as a point; a plane without lines |
| Finite, projective and affine of orders 2 to 5 | whether points are on a line, cross-ratios, conics; where lines meet, in the affine ones | the projective plane's but for `separate`, and `parallel` in the affine ones | a fixed diagram | a plane without continuity |

Each plane says what it is, and what each word it reads means there, in its own `plane.md`
(`src/planes/`); the finite ones of a kind share a `finite.md`.

**Euclidean.**
- Its theory is every module but the other planes' own, and those nothing draws yet.
- Its one model is itself.

**Neutral** is a theory, not a plane.
- It is the modules in both the Euclidean and the hyperbolic plane's theories, read in either.
- Its lemmas are proved with its rules alone, and each stays ✓ in both planes.

**Hyperbolic.** Its theory is the neutral modules plus two of its own, Curved planes and Limiting
parallels.
- **Two of its axioms:**
  - *No rectangles*: `false` given four right angles round a quadrilateral. In neutral geometry with
    continuity this amounts to the hyperbolic parallel postulate.
  - *Similar triangles are congruent*: equal angles give equal sides.

  Both fail in the Euclidean plane.
- **Its lines have no direction,** so `eq-turn` has no meaning there, nor any module that uses turns.
- **`parallel` changes kind.** In the Euclidean plane it is an equation (same direction), and its
  tool places a point. In the disk it means the lines do not meet. That is a condition, like an
  order fact: it chooses and checks, but removes no freedom.
- **Its tools are fewer:** the disk has no parallel tool, no Thales circle and no area lines. It has two of
  its own: the ray to another ray's end, and the horocycle about that end.
- **Its models** are the disk, which plans; the half-plane, reached by the Cayley transform; and Klein's
  disk, where its lines are straight.

**Sphere.** Its theory is 26 modules: Euclid's way as far as the exterior angle, then area as excess,
Curved planes, Poles and Triangles on a sphere, with Miquel's theorem, Pappus, Desargues and conics.
- **Two different points may define no line.** Opposite ones lie on many. So `distinct` and
  `defines-a-line` differ here alone, One line fails, and a lemma's points are kept from being opposite.
- **An axiom is tried with every two of its points opposite** (`Domain.twin`), since the planner never
  draws such a figure. That is how Two lines meet once is found false, and the cross-ratio's uniqueness.
  These figures are exact (`figure/newton.ts`): a near miss would refute what is true.
- **Lines close up,** so the part of a line an order leaves a point is the plane's to say
  (`Tools.part`). `between` is the short way round, and nothing is between opposite points.
- **Angle-angle-side fails,** and the exterior angle with it; the other criteria hold, and triangles with
  equal angles are equal.
- **Its models:** it plans by stereographic projection, where its lines are circles, and is first shown as
  a globe, turned by dragging. A figure is chosen to fit on the side that faces you; what is true is
  still tried on figures of every size.

**Elliptic plane.**
- **It identifies antipodes,** and there a line no longer divides the plane. Its theory is the projective
  plane's and Poles: 14 modules, all incidence and what a projection keeps.
- **Nothing is read of lengths, angles or sides.** Two points have two finite lines between them, one
  each way round, and no word says which is meant.
- **Its picture is the lower half of the sphere's canvas,** so its lines are the sphere's, cut at the rim.
  A place outside the rim is the opposite one inside (`Domain.home`): a point dragged out comes in across
  from there. Two arrows on the rim say how it is joined.

**Affine.** The Euclidean plane without distance or angle.
- **`eq-length` and `eq-angle` mean less:** a slide, or a slide and a half turn, carries one onto the
  other. So only segments and angles that run the same ways compare, a right angle does not exist, and
  a triangle never has two equal sides. `circle` can be read, but `concyclic` cannot.
- **`eq-area` keeps its meaning,** because an affine map scales every area alike.
- **Its tools** are the ruler, the parallel ruler and the slide, with no compass.
- **A view can apply a random shear** to show what survives.

**Projective.**
- **Lines always meet, and points at infinity are ordinary points.** They are on the rim of the disk it is
  drawn on, which is the elliptic plane's: opposite rim points are one, so every line closes.
- **The flat picture** is that disk seen from the ball's middle, which straightens the lines and sends the
  rim to infinity. No Möbius map does this, so the model carries its own map (`Model.straight`).
- **Separation replaces `between`,** there is no distance or angle, and the measure is the
  cross-ratio.
- **Duality** between points and lines asks for lines as objects of their own (decision 9).

**Inversive.** The canvas's own geometry.
- Its points include ∞, and circles and lines are one kind of curve.
- `concyclic` is its primitive. `collinear` is not a word of it, since a line is a circle through ∞.
- Its theory is six modules: Points, and the circles named by their points, through Miquel's theorem to
  Inversion.
- **It is measured on the ball** the canvas unrolls from, where ∞ is the top and a straight circle is a
  plane section like any other; on the canvas ∞ is a place far off (`Domain.infinity`), through which a
  circle is straight. A point dragged to the ∞ in the corner goes there.
- **Its tools** draw the circle through three points, the one touching another at a point, and the one
  crossing another at right angles (`src/planes/circles.ts`). Every plane whose circles are the canvas's
  has them, and since it has, Circles at right angles is neutral.

**Finite planes.** Projective and affine, of orders 2, 3, 4 and 5: the plane with only so many numbers. The
smallest projective one is the Fano plane. In the picker they are the projective and affine planes with an
order beside them, ℝ or 2 to 5, and they have those planes' colours.
- **Evidence** comes from trying every figure (`src/figure/finite.ts`), so ✓ is said of what is true on all of
  them, proved or not, and "no such figure" is certain. Figures that a motion of the plane carries onto
  one another are tried once, which keeps the largest plane to a few seconds for the whole library.
- **A drawing** is on a picture of the whole plane, the same for every figure (`src/planes/finite/layout.ts`):
  the Fano plane's usual triangle, a square grid in a round rim for orders 3 and 5, a five-fold picture for
  order 4, and for the affine planes a square whose opposite edges are joined. A line is drawn whole. Of a
  figure's many places, one is chosen that reads well, and a point is dragged from place to place, the
  others moving as little as they can.
- **Their theories** part where the arithmetic does. Where one and one make nothing (orders 2 and 4) the
  diagonal points of four points are on one line and a parallelogram's diagonals never meet; elsewhere
  neither is so. The chapter Finite planes has the modules that hold in one or two of them:
  seven points, nine points, lines of two points and of three.
- **They show** that the plane interface does not assume continuity: a figure is looked for, not
  constructed or solved, so they have no loci, no energies and no pens.

**Out of reach.**
- **Taxicab geometry.** Two circles can meet in a segment there, which breaks the planner. Evidence
  and the solver would still work.
- **Solid geometry.**

The algebraic lens is not a plane at all. It is a further way to read measures, as polynomials, in
the Euclidean plane or in Wildberger's geometry over a finite field.

## Which axioms hold where

Measured, module by module, in `library/discovery.json`; `scripts/standing.ts` prints it with every
axiom that fails. Where the planes part:
- **The hyperbolic plane** loses One parallel and what rests on it: parallels and angles, proportion
  along parallels, areas between parallels, and sums of squares.
- **The affine plane** loses circles, as words, and right angles, as anything to talk about.
- **The projective plane** keeps incidence, the cross-ratio, separation and conics.
- **The sphere** loses One line and Two lines meet once (two opposite points lie on many), Lines go on for
  ever, the exterior angle and with it angle-angle-side, One perpendicular (all of a line's pass through
  its poles), every parallel, and the cross-ratio (a point and its opposite have the same one).

## A lemma's standing

**A ✓ keeps the modules its proof used.** Proofs already record each step's rule, and each rule its
module. A written proof's are those of all its steps, and of the lemmas it cites. A test tries every ✓ kept
so on figures of each plane it is said to hold in.
- If those modules all hold in a plane, the ✓ holds there with no further search.
- If not, a check in that plane's theory runs when the reader asks for it. Strata make the smaller
  theory's search the cheaper one.
- Evidence comes from sampling the lemma's figure in the plane.

| Lemma | Euclidean | Hyperbolic | Why |
|---|---|---|---|
| I.5 `? eq-angle a b c a c b: eq-length a b a c` | ✓ | ✓ | its proof uses neutral modules only |
| I.34 `? eq-length a b c d: parallelogram a b c d` | ✓ | ✗ | the disk has parallelograms whose opposite sides differ, drawn as the counterexample |
| The midline `? parallel d e b c: midline a b c d e` | ✓ | ? | true in every figure of the disk, but its proof here goes through parallelograms; no neutral proof is in the library |
| Playfair `? collinear c d e: parallel a b c d, parallel a b c e` | ✓ | ✗ | the disk draws two parallels through c |
| No rectangles, in Curved planes | ✗ | ✓ | an axiom there; the Euclidean plane has rectangles |

`scripts/standing.ts --recheck` sorts the lemmas that need more than the neutral theory this way.
- Those that hold in every figure of the disk, like the midline, may be neutral theorems still
  without a neutral proof.
- Those that fail there are Euclidean, and their counterexamples can be shown.

## The code

**Three rules:**
- **The engine names no word.** This is the rule today, kept.
- **The planes name no word.** They are mathematics: measures, curves, maps and samples.
- **The word table is the one place words meet planes** (`figure/words.ts`).

**The layers.** Each arrow is an import. The logic and the planes never import each other. The figure
layer joins words to planes, and standing sits above both.

```
  app        components · composables · views · workers
   │
  standing   evidence and verdicts per plane · discovery · theories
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

The files are in architecture.md's [source map](architecture.md#source-map), and the interface a plane
fills in is `planes/plane.ts`. Each measure is optional but the two every plane needs (telling points
apart, and whether a point is on a line), because a plane has what it has.

**The word table** says what each word means over a plane's measures.
- A meaning is one of two kinds:
  - a gap: zero when the word holds, an equation that removes one freedom;
  - a condition: it chooses and checks, like an order fact.
- A word can list more than one meaning, and the first whose measures the plane has is used. That is
  how `parallel` changes kind between the Euclidean plane and the disk, and how `eq-length` becomes a
  slide in the affine plane.
- How a word is drawn is apart from what it means (`figure/depiction.ts`), and names no plane.

**The library has no manifest.** The order is worked out from the chapters and the needs, and
theories from the planes.

## What the interface must offer

These are what the map asks of the redesign. Each is something the reader should be able to reach
or see. How it looks, and how the concepts sit together on the screen, is decided in the redesign.

- **Things to open:**
  - the library, read in a plane, in its order, with each module's state;
  - a module: text and figure, as a page is today;
  - a word: its meaning in each plane, its definition, its lemmas;
  - a plane: its models, what it measures, and which modules hold in it, with figures;
  - the atlas.
- **The atlas.** Every module's verdict in every plane, as something to read. A cell opens its counterexample, such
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
- **Words without meaning, said plainly.** In the affine plane `concyclic` has no meaning, and the
  module says so, as it reports unread words today.
- **The workbench.** A reader's own rule is tested in every plane: where it is true, and the figure
  that breaks it where it is not.

## Decisions

George agreed the structure on 5 December 2026, with two changes: the unit of content is called a
module, and there are no books. The proposal's other recommendations stand as the plan. Any of them
can be reopened.

1. **Names:** word, module, theory; plane, model, view; library and canvas. 
2. **Theories are worked out, never declared.** This is November's rule ("dependencies come from
   the content") carried over to planes.
3. **Words are written over measures,** in one word table, and planes name no word. The alternative
   was a relation table per plane, which repeats each word's meaning in every plane.
4. **The canvas is an inversive plane.** Models for display only (the globe, Klein's
   disk, the flat projective plane) are drawn from places along each curve.
5. **A plane is a view on any module whose words it gives meaning to.** The reader chooses the
   plane, and verdicts re-read.
6. **A ✓ keeps the modules its proof used.** A check in another plane's theory runs on demand.
7. **The third plane is the affine plane,** since it shares the Euclidean model. The projective came with
   it.
8. **The order of the work:** the map in code, then the hyperbolic plane, then the affine plane, then the
   reorganisation, then the interface. The reorganisation decides what the interface shows.
9. **Points only, for now.** Lines and circles as objects of their own wait until projective duality
   or inversive circles need them.

## Open questions

- **How a plane's reading shows its modules.** How failing and unreadable modules appear, and how
  planes are compared (the redesign).
- **Ideal points and points at infinity.** These are objects of some planes but not others, with their
  own words (*Later*).
- **Motions as objects.** A module about the modular group would need maps one can name (*Later*).

### Found while reading pages in the disk (December 2026)

Recorded for the redesign, which decides what to do about them. Nothing here
is decided.

- **A module outside the plane's theory can be opened.** It comes in three kinds, which may want
  different handling:
  - its axioms fail there (One parallel, Triangles between parallels);
  - it is empty there (right angles, in the affine plane);
  - its words have no meaning there (Turns). This state might be made impossible to reach
    rather than shown.
- **What a page shows today in such a case:** its marks. An axiom that fails there is ✗, its lemmas
  stand as they do without it, and what has no meaning there has no mark and no figure.
- **Axioms have a standing per plane too** (✓ sampled, ✗ with a counterexample, unread). Reusing the
  lemmas' ✓ for axioms could confuse, since a lemma's ✓ is a proof and an axiom's is a sample, so an
  axiom is marked only where it fails. Today `discovery.json` keeps each module's verdict (holds,
  fails, meaningless, or empty when none of its statements has a figure), how it is known, its failing
  axioms, and how many of its statements have a figure when not all do (`standing/discovery.ts`).
- **A ✗ has a counterexample,** for lemmas (I.34 in the disk) and for axioms (Playfair). Choosing
  the ✗ shows it.
- **Some figures the disk can only solve,** not construct: similar triangles (the third angle holds
  only at the axiom's own conclusion) and sum-of-squares (no locus is a generalised circle). The page says
  "Solved", which reads as a fault, though nothing is wrong.
- **Words with no locus in the disk.** `parallel` there is a condition: two segments that never meet,
  with no arrows, since in the disk parallelism is no equivalence. Correct, though it may look as if
  nothing was drawn.
- **Navigation:** whether a plane's reading hides, folds or shows the modules outside its theory, and
  how the reader is offered a plane where a page holds.
