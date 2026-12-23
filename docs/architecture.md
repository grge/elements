# Architecture

How elements turns Horn clauses into checked lemmas and draggable ruler-and-compass figures, and why
it is built this way. For the language itself see [language.md](language.md); for the visual design
see [design.md](design.md). For what it is for and where it is going, see the [README](../README.md) and the [roadmap](roadmap.md);
how words, modules, theories and planes fit together is in [map.md](map.md).

```
 the library (src/library/*.geo, each with its needs) · user clauses · the text on the page
                         │  parse (src/language)
                         ▼
                   KnowledgeBase ── definitions.ts   which clause defines each predicate (iff)
                         │          structure.ts     equivalences, substitution, symmetries, flips (proven)
          ┌──────────────┴───────────────┐
          ▼  checking (web worker)       ▼  drawing (main thread)
   unfold hypotheses                  extract: unfold the page's facts, read through words.ts
   saturate (forward closure)           constraints → planner.ts: plan → realise → execute
   ✓ / ✗ beside each `?` line           depicted    → figure.ts; marks from stated and ✓ facts
                                       marks merged by the forward closure (second web worker)
                                       GeometryDiagram: render, drag, re-plan, the route on touch
```

## Source map

| Path | What it is |
|------|------------|
| `src/library/` | The library: one module per `.geo` file, each saying what it needs; `chapters/`, the chapters that gather them; the records the page reads, written by `scripts/standing.ts`: `discovery.json` (each module's verdict in each plane), `reach.json` (the modules each ✓ rests on), `proved.json` (the lemmas a plane's theory proves another way than on record there), `drawability.json` (the lemmas the planner cannot draw yet), `drawing.json` (the drawing checklist) |
| `src/language/` | Lexer and parser; `library.ts`, the one reader of the library (the book from its modules and chapters, in the order worked out from their needs; scopes); `book.ts`, the book as the app loads it; `needs.ts` and `chapters.ts`; `libraryLemmas.ts`, the library's lemmas for the checking worker |
| `src/logic/inference.ts` | `KnowledgeBase`, `unfoldTree` and `unfold`, and `forwardClosure` (the plain reference engine) |
| `src/logic/definitions.ts` | Recognises which clause, if any, defines each predicate |
| `src/logic/structure.ts` | Proves which predicates are equivalences, admit substitution, are symmetric, are differences or sums, or are an equivalence's flip |
| `src/logic/saturate.ts` | The fast forward closure used for checking, built on that structure, with a solver for differences |
| `src/logic/lattice.ts` | Integer combinations of linear equations: the solver for differences (turns) and sums (quadrances) |
| `src/logic/modules.ts` | Modules: each library file is one. Which module owns each word, which modules use which, and the rules that cross; strata worked out from them |
| `src/logic/checker.ts` | Checks a lemma or ground query: unfold, saturate, look for the goal |
| `src/logic/runtime.ts`, `configuration.ts` | A page's runtime: the knowledge base extended with its rules, and its ground facts |
| `src/logic/names.ts`, `rules.ts` | Fresh names for auxiliary objects; rule printing, fingerprints, a small cache |
| `src/figure/words.ts` | The word table: what each word means, over a plane's measures (the first meaning a plane can measure: `meaningOf`), and what the planner reads of it |
| `src/figure/depiction.ts` | How each word the figure draws as itself is drawn, and marked |
| `src/planes/plane.ts` | What a plane supplies: measures, tools (the loci its ruler and compass give, and the `Locus` kinds), domain, the solver's energies, pens (the line, finite line and circles the figure draws through points), models |
| `src/planes/substrate.ts` | The canvas's curves (generalised circles, and conics as closed paths) and arcs of them: where they meet, how far a point is from one, where it sits along one, which way an arc sets out |
| `src/planes/euclidean/` | The Euclidean plane: `measure.ts`, `tools.ts` (each locus as curves), `energy.ts` (the solver's energies), `pens.ts` (straight lines, the canvas's circles), `index.ts` (its domain, and the plane) |
| `src/planes/hyperbolic/` | The hyperbolic plane in the Poincaré disk, the half-plane and Klein's disk: `measure.ts`, `tools.ts`, `pens.ts`, `index.ts` |
| `src/planes/affine/` | The affine plane, Euclid's picture with no lengths or angles: `measure.ts` (with `slide`, its motions), `energy.ts` (equal segments as slides), `index.ts` (ruler and parallel ruler) |
| `src/planes/projective/` | The projective plane, the elliptic plane's disk without its quarter turn: `index.ts` (incidence, cross-ratios and conics; a ruler only; a flat model beside the disk) |
| `src/planes/sphere/` | The sphere, by stereographic projection: `space.ts` (points as unit vectors, plane sections as circles of the canvas), `measure.ts`, `tools.ts` (with `part`, where on a closed line an order puts a point), `pens.ts`, `index.ts` |
| `src/planes/elliptic/` | The elliptic plane, the sphere with opposite points made one, in a disk: `index.ts` (the sphere's measures and tools that survive that, and `home`, which brings a place outside the rim in) |
| `src/planes/inversive/` | The inversive plane, the canvas and a point at infinity: `index.ts` (its measures, on the ball, and where infinity is) |
| `src/planes/finite/` | The finite planes, projective and affine of orders 2 to 5: `field.ts` (their numbers), `incidence.ts` (points, lines, cross-ratios, conics, and which points a motion can exchange), `layout.ts` (the picture of each: a place for every point, a path for every line), `index.ts` (the planes; a figure's points are kept as places in the picture) |
| `src/planes/circles.ts` | The circle tools of every plane whose circles are the canvas's: through three points, touching another, crossing another at right angles |
| `src/planes/conics.ts` | What cross-ratios and conics give a point, and the conic through five, for every plane that has them, in the coordinates where its lines are straight |
| `src/planes/energy.ts` | The solver's energies for a plane with a curved metric, over its measures |
| `src/planes/mobius.ts` | Möbius maps of the canvas: the disk's motions, and the maps between models |
| `src/planes/index.ts` | The planes, and the default one (the Euclidean) |
| `src/figure/extraction.ts` | From facts to constraints, what is drawn and what is unread |
| `src/figure/figure.ts` | What the figure draws through the points: lines, circles, and its marks |
| `src/figure/marks.ts` | Ticks and arcs: equalities stated or proven by ✓ lemmas, in classes with their chains |
| `src/figure/provenance.ts` | Where an element of the figure came from, in words; a mark's chain |
| `src/figure/planner.ts` | The ruler-and-compass planner, executor and dragging, in a plane; it names no word and computes no geometry of its own |
| `src/figure/loci.ts` | The loci a fact gives a point, by the shape of fact (the word table says which word has which shape) |
| `src/figure/globe.ts` | The globe: a ball in perspective, seen from outside. Where each place of the planning canvas is seen, curves as paths in two parts (facing, and behind), hatched triangles cut at the edge, turning it, and a dragged point back to the canvas. `scene.ts` draws through it for a model marked `globe` (`Scene.ball`, `Scene.strokes`) |
| `src/figure/finite.ts` | Figures in a finite plane, found by trying its points: every one (evidence), the one that reads best (drawing), the one nearest a drag. The planner's and the solver's place there |
| `src/figure/finiteScene.ts` | A figure in a finite plane in screen coordinates: the whole plane behind it (`Scene.diagram`), and each of its lines whole |
| `src/figure/newton.ts` | Figures exact to rounding, from random points, for checking what is true of a plane, not for drawing: an axiom with two of its points opposite |
| `src/figure/solver.ts` | Numerical fallback for figures with no construction, on the planner's model: the plane's energies and the word table's residuals |
| `src/figure/closure.ts` | Answers against a figure's forward closure (merging marks), assuming distinct names are distinct points |
| `src/figure/classes.ts` | Equal segments (union-find) and merged lines, shared by the model and the figure |
| `src/figure/vocabulary.ts` | Every word the knowledge base mentions, with what it can do and where each capability comes from: the word table or depiction, its definition, or its rules (the contents' index) |
| `src/standing/evidence.ts` | Numeric evidence: a lemma's head sampled in figures of its hypotheses, in a plane |
| `src/standing/theory.ts`, `src/library/reach.json` | A plane's theory (the modules that hold there and whose needs do, from the discovery record), the theory planes have in common, and the library lemmas' reaches, which say which ✓ hold in a plane by their proofs |
| `src/standing/standing.ts`, `marks.ts` | How a library statement stands in a plane, from the record or from figures tried there; the mark and the word or two a page shows of it |
| `src/standing/proved.ts`, `src/library/proved.json` | The lemmas a plane's theory proves though their recorded reach leaves it |
| `src/standing/satisfaction.ts` | Satisfaction: every axiom of the library sampled in a plane, and each module's state there (pinned in `tests/standing.test.ts`) |
| `src/standing/discovery.ts`, `src/library/discovery.json` | Discovery: each module's verdict in each plane, from its axioms and lemmas on figures there |
| `src/standing/drawability.ts`, `checklist.ts` | What the planner cannot draw yet: each lemma in its module's first plane; each word in each plane, and the modules it leaves not wholly drawn |
| `src/figure/tools.ts` | The tools a reader picks up or puts away: the loci each gives, a plane without some of them, and those a construction uses |
| `src/figure/view.ts`, `scene.ts` | Fitting a figure to the screen; the figure in screen coordinates (shared by the diagram and the thumbnails) |
| `src/standing/verdict.ts` | A `?` line's verdict: the search's result weighed against numeric evidence |
| `src/standing/pageCheck.ts` | Checking a page: a verdict for each of its `?` lines, run by the checking worker on what the reader writes, and by the tests on the library |
| `src/text.md`, `src/text.ts` | The interface's own text, every entry named, with where it goes; the code shows one by its name (`say`), and a test holds the file to the code (`tests/text.test.ts`) |
| `src/composables/` | `useKB` (bundled + user clauses), `useWorkspace` (what is open, and its state), `useRoute` (what is open and in which planes, in the address), `usePlanes` (each plane's name, icon and colours), `useTools` (the tools put away, and how each looks), `clauseFigure` (what a clause draws read on its own), `usePlaneFigure` (a page's figure in one plane, from facts to drawing), `useTether` (what the text and a figure light up in each other), `useStandings` (the library's marks), `useVerification` (the marks of the reader's own lines), `useClosure` (the closure worker, its answers remembered across visits), `useThumbnails` (contents miniatures) |
| `src/components/` | `BookContents` (the home page: chapters, their modules, their words), `GeometryFront` (above them, the front page of the plane being read), `PlaneBar` (the planes, at the foot), `ToolRow` and `ModuleRow` (beside them on the scratchpad), `CodeEditor` (CodeMirror, with a column of marks per plane), `StatementList` (a word's page), `PlaneFigure` (a page's figure in one plane), `GeometryDiagram` (the drawing itself), `FigureThumb` (a miniature), `WordIndex` (the contents as an index), `WordGraph` and `wordGraphLayout` (the contents as the graph of what each definition rests on) |
| `src/views/PageView.vue` | The app: masthead, and what is open: the contents, or a page's text and a figure per plane |
| `src/workers/` | Off the main thread: `lemmaCheckWorker` checks the reader's `?` lines, `standingWorker` tries a library statement on figures, `closureWorker` works out closures |
| `src/workers/closureWorker.ts` | Saturates a figure's facts off the main thread, for merging its marks |

## The knowledge base

The knowledge base is the book (its modules, one `.geo` file each in `src/library/`, in the order
worked out from their needs, read by `language/library.ts`) plus the user's own
clauses, kept in the browser. Each page is a module (`logic/modules.ts`): a small theory, its axioms,
constructions and propositions. A lemma of the book is proved from its module's scope, the module and
what its needs bring in (`scopeOf`); a reader's page from what its own needs line names, or the whole
book. Within a search the modules schedule it in strata. On a predicate's page the app shows its clauses and the propositions about it: a lemma belongs
to the predicate it mentions that is defined latest in the book, and a predicate to the page that first
defines it, so its word page gathers what later pages say about it (`useKB.ts`). Every page also
opens as written (`openPage` in `useWorkspace.ts`), its figure following the clause at the reading
line.

Two analyses of the rules run lazily and are cached by the rules' content:

**Definitions** (`definitions.ts`). The language reads a predicate's *defining* clause as
if-and-only-if, so a hypothesis `equilateral a b c` can be unfolded into `circle a b c, circle b a c`.
There is no syntax for this. A predicate is defined by a clause when that clause is not recursive and
every other clause for the predicate can be proven from it; this is exactly the case in which the
completion of all its clauses is still a conjunction. So adding a true rule never changes a meaning,
and the geometry primitives, which have several or only recursive clauses, are never unfolded. A lone
one-way rule (`tall x: giraffe x`) *is* read as a definition: writing definitions as definitions is the
knowledge base author's responsibility. Details in [language.md](language.md#definitions).

**Structure** (`structure.ts`). Equality of points and of segments is written in the library as ordinary
rules (reflexivity, symmetry, transitivity, substitution). Fired one by one these are expensive: segment
equality alone has n⁴ ground facts. So the engine *proves*, from each predicate's own rules on fresh
constants, which predicates are equivalences (on single objects or on argument tuples, such as unordered
pairs of points), into which argument positions equals may be substituted, and which argument
permutations a predicate is invariant under. Rules contain no constants, so a proof on fresh constants
holds for every instance: what is recognised is proven, not guessed. (A block's reorderings are
looked for among those the rules state directly, each proven, closed under composition; trying every
reordering by proof is ruinous for blocks of four. A word's own symmetries are read the same way, from
the reorderings its rules state, at any arity; a group of more than 120 is left to its rules, since the
store indexes every reordering of each fact.) Nothing in the engine knows a predicate name; a map
colouring knowledge base with its own equivalence gets the same treatment (see `tests/structure.test.ts`).
An equivalence whose rules prove it symmetric and transitive but not reflexive is an equivalence on a
domain (*partial*): a block is in a class only once a fact puts it there or a rule with conditions
derives it of itself, and a block never mentioned matches nothing, not even itself. An angle's size,
which a degenerate angle does not have, is the case it is for.

**Flips** (November 2026). A relation `p` between two blocks is an equivalence `q`'s *flip* when the
rules of the two prove three things:
- `p` is symmetric;
- `p` respects `q`: `p X Y` and `q Y Z` give `p X Z`;
- two `p`s make a `q`: `p X Y` and `p X Z` give `q Y Z`.

A supplement is the book's case: an equal angle on the other side. Together `p` and `q` are then
*signed classes*:
- `q`'s classes, each member with a sign;
- `q` holds between members of the same sign, and `p` between members of opposite signs;
- in a class where some member is its own flip (an angle equal to its own supplement), every two
  members are both.

`p`'s reorderings and its substitution of equals follow from `q`'s. The candidates are the
equivalences some rule for `p` substitutes by, as for sums.

**Modules** (`modules.ts`). A module is a library file, and every rule carries its file (`Rule.module`,
set where the library is loaded). A module states what it needs (`language/needs.ts`); the rest is
worked out from its rules alone:
- **Which module owns a word:** the one holding the word's own rules, those that mention nothing but
  the word and equality (symmetries, equivalence, swapping equal points), or its definition. Every
  primitive word has at least one such rule, since that is how its structure is recognised. A word
  whose own rules are in two files, or none, is an error naming it.
- **A module that extends a word** another module owns says something further about it that not every
  plane grants: One parallel adds Playfair's axiom to `parallel`. It is a module of its own so that a
  theory can leave it out.
- **Which modules use which:** the words their rule bodies mention. A rule that concludes another
  module's word is a *crossing*, not a use. A cycle of uses is an error.
- **Logic belongs to no module:** `false`, `eq-point`, and the rules for equals the engine supplies
  (`equality.ts`). A user's rule is in none either, and is in every search.

`scripts/modules.ts` prints the analysis, and `tests/modules.test.ts` holds the library to it. A
module that uses one a theory leaves out is reported (`unlistedUses`); nothing is dropped quietly.

**Where the axioms live.** Incidence, order, sides, congruence and the parallel postulate are clauses in
the library. The engine adds no geometry: it proves each structure it uses from a word's own rules,
and its solvers are sound in any abelian group. Three things are elsewhere:
- **Existence and continuity are code.** Forward chaining never makes a point, and no rule says that two
  circles meet. That half of Euclid's postulates is in the planner's loci, `locusAlwaysExists` and the
  construction checks (`constructionStep.ts`), each plane having its own tools.
- **Different names are different points** is a convention of the checker (below), licensed by a figure
  in which the points are apart.
- **What a word means in a plane** is a check, not an axiom. A claim that holds only in Euclid's plane
  passes every Euclidean figure, which is why the library is read in several planes.

## Checking lemmas and queries

A lemma `? H: B` asks whether `H` follows from `B`. The checker (`checker.ts`):

1. unfolds each hypothesis through definitions. A definition's body-only variables are existential, so
   each unfolding gives them fresh names (`d#1`, `g#1`, shown as `d₁`, `g₁`); `#` starts a comment, so
   they can never collide with names a user writes, and a lemma cannot refer to a construction's
   internal points;
2. computes the forward closure of the result (`saturate.ts`);
3. reports whether `H` is in it.

`saturate.ts` keeps:
- objects in union-find classes, with substitutable argument positions stored as class
  representatives;
- tuple equivalences as classes of canonical tuples, a flip as signs in its equivalence's classes
  (it stores no fact of its own);
- symmetric relations in a canonical argument order.

It skips exactly those rules the structure already implies (each one is checked), and fires every
other rule normally, so it computes the same closure as the plain
`forwardClosure` in `inference.ts`, which stays as the reference. `tests/saturate.test.ts` checks the two
agree on every small lemma.

**Differences are solved** (November 2026). An equivalence the structure analysis proves to be a
difference (two unordered pairs per block, closed under exchanging the middle pairs: `eq-turn`) is
read as equations value(c d) − value(a b) = value(g h) − value(e f), the values of pairs being the
classes of the pairs' equivalence when one substitutes (`parallel`: lines of one direction). When its
union-find does not have a fact, `holds` asks a lattice (`lattice.ts`) built from its classes'
equations at the store's current version: the fact follows if its equation is an integer combination
of them, reduced through rows in echelon form, each step an exact division. Integer combinations are
sound in any abelian group, so round a half turn, where division is not (twice a turn being nothing
leaves two turns). Nothing is asserted back: no rule concludes from `eq-turn`, so answering is enough.
The step beyond the rules, taken deliberately: the solver adds values no pair of the figure has.

**Sums are solved, and give equal values back** (November 2026). A relation of three pairs whose
rules prove it a sum (its parts exchange; equal pairs stand in; the parts determine the whole:
`sum-of-squares`, quadrances over equal lengths) has its facts read as equations value(a b) + value(c d) =
value(e f), on the same integer lattice as turns; `holds` asks it, and after every round pairs it
shows equal are asserted equal (`eq-length`), so congruence and the rest use them. A difference's
*faithful* rule (`parallel` from a turn of nothing) is implemented the same way: equal directions go
back as parallels, the rule itself not fired. Relevance follows these links. And an atom of a solved
relation in a rule's body waits until its arguments are bound, then asks the solver, so rules see
what the solver knows.

**A rule's own symmetries are broken** (November 2026, `symmetry.ts`). A renaming of a rule's
variables that maps its body onto itself (each atom onto one that reads the same, by what the
structure analysis proved) and its head onto an equivalent head turns every match into another with
the same conclusion: side-angle-side has three (exchange the triangles, read both backwards, both).
Matching keeps only the least match of each such family in a fixed order of the variables, checked
as soon as the deciding variables are bound (lex-leader). Any subset of the symmetries is sound: the
least member of a family passes every check. Measured on the earlier book's first three chapters: every closure that runs to
its end identical, 16% less work; the windmill's proof 2.48 million units of work to 1.87 million.

**Only rules that can help are fired** (November 2026, `relevant`): working back from what will be
asked (the goal, or a closure's queries), `false` and the equality, through the bodies of rules whose
heads are needed, a rule whose head is never needed is not fired. Sound: what it would derive could only
feed rules that are cut too. Measured on the book it changes nothing, its relations being one web; it
matters for a predicate nothing is concluded from, such as `eq-turn`, whose rules then cost nothing to
a proof that asks for no turn. The definitions analysis likewise re-checks, after a change, only the
predicates that depend on one whose status changed.

**Definitions are abbreviations** in `saturate.ts` (November 2026): a defined predicate's facts are never
stored. Its clauses (the definition and the theorems proven from it) do not fire; a rule that mentions
one in its body would have it replaced by its definition, the definition's own points becoming new
variables (no rule in the book does); and asking whether one holds (a lemma's claim, a mark's `right`)
searches for an instance of its definition among the facts. The meaning is unchanged, only when the work
is done: every verdict of the book, the regression lemmas and *Beyond the book* is the same. Stored facts
fall ten to fifty times (the windmill's from 20 847 to 1 984); the book checks in three quarters of the
time. The definitions analysis (`definitions.ts`) keeps every clause firing (`abbreviate: false`), since
it decides what a definition is.

Matching uses indexes (November 2026).
- **A stored relation** is indexed by (position, value), over the images of its facts, so a bound
  argument is a lookup.
- **An equivalence** is indexed by (position in a block, value), over the keys mentioned in its
  classes. With a block not fully bound, but an argument bound, the match visits only the keys with
  that value there, each with its class.
- **With nothing bound,** it walks every mentioned class, then the tuples never mentioned, which
  match only reflexively (both blocks images of one tuple). Only those consistent with what is bound
  are generated, from the block with fewer unbound variables.

In a signed class, two members match as equals when their signs agree, as flips when they differ,
and as both in an odd class.

**The early head check.** A partial match is abandoned once its rule's head is one fact and the store
already has it, since nothing the match goes on to find could add anything. The head is one fact when
every head variable is bound, and none stands for a class at a position where equals do not
substitute: there the head is a fact for each member, and one holding says nothing of the others.
It is skipped for heads that are defined or answered by a solver.

**Proofs** (November 2026; `proof.ts`). A proof is a list of steps, each a fact and what gives it: a
rule, a cited lemma, a solver's step with its equations and their integer coefficients, or structure (a
chain of equals, a symmetry). It is one object for what the engine finds, what an author writes and
what is kept: small where the search is large (the earlier book's 91 lemmas had proofs of 518 steps,
found in 1.58 million matches), so a kept proof turns a search into a cheap check. A proof never
changes what a lemma means.
- **Provenance.** The store records why each fact, each union of tuples (with its sign) and each
  merge of points is there:
  - a rule's match (premises worked out only when something new is recorded);
  - a solver's step (its equations, integer coefficients from the lattice, and the equalities of
    values it relies on, all taken when it acts);
  - given.
- **Certificates are taken at the moment they are used.** A rule premise the turn solver answered
  in the middle of a join gets its certificate when the rule's conclusion is recorded, before that
  conclusion changes the store. Later, the solver's equations may include facts that came after.
- **Explanation.** `Saturation.explain(goal, hypotheses)` turns provenance into a proof:
  - a membership in a class is the shortest path through recorded unions, signs counted
    (proof-producing union-find);
  - every explanation is bounded by time, so it never goes round a cycle;
  - steps that structure gives for nothing (a fact read another way, a one-link chain) are not
    steps.
- **Checking.** `replay` (`proof.ts`) checks a proof on a store that fires no rule. It asserts the
  hypotheses, then checks each step: its premises hold; a rule step is an instance of its rule; a
  solver step's fact follows once the solvers have settled.
- **Cost:** none measurable. The book checks in 34.4 s with provenance, against 34.5 without.
- **Measured:** every book lemma's proof explains and replays (`tests/proof.test.ts`). The checker
  returns the proof with a ✓ when asked (`CheckOptions.explain`).
- **Kept proofs.** The checking worker keeps each ✓'s proof by the lemma's text, and checks the
  lemma again by replaying it (`checkByReplay`) before any search. A kept proof is used only if:
  - the hypotheses unfold now to the facts it started from (with the convention's `distinct` facts
    if it was found under it, so a ✓ apart stays apart);
  - every rule it cites is in the knowledge base now, matched by the rule's text, since a page's
    rules are parsed again on every edit;
  - it replays.

  Consistency is still asked: a witness, or `false` out of reach; otherwise the lemma is searched.
  Verdicts that are not ✓ keep nothing, since a new rule can change them.
- **Not on the page.** A ✓ shows no proof (November 2026). A found proof is a trace of the search,
  not an argument for a reader, and showing one meant naming relations in code (which are side
  conditions, what a solver step is called). What a reader should see of a proof is a question for
  the redesign ([roadmap](roadmap.md#the-interface-redesign)). Proofs serve the cache and the tests; a written proof is
  the reader's proof.
- **Written proofs.** A lemma's `?` steps (`Lemma.steps`) are checked by `checkWrittenProof`: each
  step by a short search (`STEP_WORK`) from the unfolded hypotheses and the steps above, plain first,
  then under the convention; each construction (a step naming new points) through a callback, so the
  logic stays free of figures. A construction must not name a point of the claim, and its facts
  naming only points above must be shown. The page answers the rest with `checkConstruction`
  (`figure/constructionStep.ts`): the step is planned after the figure above it, that figure's
  steps kept (`after`), and checked for four things: conservative (every equation it adds places a
  new point); determined or freely chosen; apart from every other point, or not; existing always
  (`locusAlwaysExists`) or only as witnessed. In logic this is existential elimination: the head does not
  name the new points, so it follows from the hypotheses if it follows from them with "there is such a
  point", which the plane answers for. The convention never covers a constructed point (decided December
  2026): a case no sample hits may put it on another, so what the proof needs of it, it shows. A new
  point that is a named one in every figure (the centroid, met again) is allowed with a note, and
  drawn as that one; that the two are one point is for the proof to show.
  A construction that also said something of the points above would prove false lemmas, which is why it
  must be conservative.
  `writtenVerdicts` (verdict.ts) turns the result into marks: one per step (a construction's says
  what it constructs, under its ✓), and the lemma's, unproven while any step is not shown.
  A step may cite lemmas (`lemmas`: the book's, `language/libraryLemmas.ts`, and the page's ✓ lemmas
  above): each joins that step's search as a rule over primitives, its hypotheses unfolded, only for
  a step whose predicate it concludes (`citable`, `withCited`); `citedLemma` names it in the proof. As
  an ordinary clause a lemma can put definitions on a cycle, so that `right` and `square` stop being
  definitions; and every earlier lemma given to the search at once never finished. So lemmas are cited
  a step at a time, never added wholesale.

**The matching core** (November 2026; `core.ts`). `saturate()`
searches with the core, unless the figure has more than 256 points or `Saturation` is asked for;
`Saturation` is the core's oracle (`tests/core.test.ts`). The core records provenance only when
asked (`SaturateOptions.provenance`, which the checker sets when it explains), and both engines
explain through one module, `explain.ts`, each answering for its own store (`ExplainStore`). The core runs the same prepared rules and
makes the same search, join step for join step, in another representation:
- points are numbers, a tuple a packed number; a rule is compiled once, its variables slots bound and
  undone by a trail, its matches found by recursion with a callback;
- where `Saturation` compares points by name (a rule symmetry's least member, which of two equal
  points stands for both), the core compares them by name too;
- the solvers' lattices, pair values and answers are kept while what they were built from is
  unchanged (each relation's stamp, and the merges), not only for one version of the store; a
  question with a value no equation mentions is answered no at once;
- the classes of blocks compress their paths, parities kept.

**Searches run in strata** (November 2026). One rule concluding a common word would otherwise bring its
whole theory into every search that needs the word: ratio, through `eq-length`, into the windmill. The
strata are scheduling, not meaning. Horn clauses have one least model whatever order they fire in, so
a badly placed boundary costs time, never truth.

A search's first level is the rules of the modules its words need: those owning the goal's (or the
asked) words and the seeds' words, everything those use, and every rule of no module. Only if that
level reaches its fixpoint without the goal do the other modules' rules join (`levelOf`, in both
`Saturation` and the core). Between the two, a module owning no words that uses only the first
level's modules joins first: rules about the words already in play (Pasch, about order's words), so
that a lemma needing them does not bring in every other theory with them (December 2026). The closure is the same,
so verdicts are too. Measured on the earlier book: the same 75 lemmas, with 3.11M join steps against 5.01M; the windmill 250k against
1.20M, since ratio never runs. `scripts/modules.ts` prints the analysis; `bench --one-level` runs
without strata. Kept searches are keyed by their first level as well.

**Searches are shared and resumable** (November 2026). A run that stops inside a round keeps its
place: the rule it was at, and that rule's matches not yet asserted. `saturate` keeps the last
few searches (*Memory*, below), keyed by their rules (the relevant cut, which depends on the goal's predicate),
their seeds and their budgets. A lemma with the same hypotheses and a goal of the same predicate
(the windmill's two) carries the last search on towards its own goal (`Saturation.resume`).
- It first re-asks the check the search stopped at, then runs on under the same budgets, counted
  from the start.
- The search is deterministic and the closure only grows, so this is step for step the search a
  fresh one would make, and the verdict is the same. Measured on every lemma of the book and
  *Beyond*: no verdict differs.
- The solvers' answers are cached per version of the store, since a join asks the same atom
  again and again.

The search has two budgets, whichever runs out first: derivations, and **work** (join steps, the
partial matches a rule's body is extended from, `Saturation.work`), which is in proportion to time.
Join steps are fixed by a rule's join order alone, so an engine that joins in the same order counts
the same (since November 2026; before, index scans counted too). Derivations alone stopped
measuring anything once the cheap derivations of defined facts were gone: the same budget bought three
times the search.

**Memory** (December 2026). What a search holds is its stored facts and one rule's matches waiting to be
asserted, about 300 bytes each and 500 with provenance; the book's largest search holds 492,000. Two limits
keep a process small, both counted, not measured, so that no verdict depends on the machine:
- **a search** stops undecided at a million (`MAX_HELD`), as one out of work does. It is checked while a
  rule's matches are gathered too, since one rule can have millions.
- **the searches kept** are the last eight of all the knowledge bases together, and fewer when they hold
  more than half a million between them (`keep`). There used to be eight for every cut of the rules,
  and each module's scope makes cuts of its own: a test file ended with 535 searches in memory.

A fact's provenance is its rule and its match; the premises are worked out when a proof is written, not
kept. How many searches are kept can change which proof is found (a search carried on knows more than a
fresh one), and so the modules a lemma rests on: after a change to any of this, run
`scripts/standing.ts --write`.

The search ends with the goal derived, with the hypotheses contradictory (they derive the reserved
`false`, which takes precedence), with the closure complete and no goal, or out of its budget of
derivations and of work (above). Because the search stops as soon as the goal is found, a derived goal still needs its
hypotheses shown consistent: contradictory hypotheses can derive the goal too, and the lemma would then
be vacuous. There are three ways, cheapest first:

- `false` cannot be derived at all from the kinds of facts involved (a test at the level of predicate
  names);
- a **witness**: a figure in which every hypothesis holds (numeric evidence, below, finds one in
  milliseconds). Hypotheses true together in the plane cannot be contradictory, as long as the axioms
  are true of the plane. The checker takes this as an answer from its caller (`CheckOptions.consistent`),
  so the logic knows nothing of figures;
- otherwise the closure is carried on to the end, looking for `false`. If that runs out of budget the
  check says so (`unshown`: follows, but the hypotheses could not be shown consistent), not ✓.

Before witnesses (November 2026) every derived lemma took the third way, which was four fifths of
checking time, and twelve of the book's ✓ rested on that search running out of budget. Now every book
lemma has a witness, and the book's checks take a fifth of the time (`scripts/bench.ts --witness`). The
tests still run the full search, so a false axiom still shows, and they check that every fact the
closure derives about a lemma's points holds in its witness.

**The non-degeneracy convention** (`CheckOptions.distinctNames`, which the page uses): a lemma that does
not follow is checked a second time with `distinct` for every two points of its unfolded hypotheses and
claim, except pairs it relates by `eq-point`. The convention only adds hypotheses, so a plain ✓ is kept
as the stronger result and the book's checks cost nothing more; a ✓ found the second way is marked
`apart` ("for figures whose points are all apart"). A witness has its points apart, so it witnesses the
convention too. A contradiction that only the convention brings is a pair of names the hypotheses make
one point, and the verdict names them. The cost: a lemma that follows neither way is checked twice, and
under the convention more guarded rules fire (most re-deriving known facts: the windmill's lemmas need
three times the derivations for the same facts, which a budget counted in facts added would not mind,
*Next*, step 3).

What it cannot do: case splits. Facts that need one can be stated with a `distinct` hypothesis instead
(the order of marched points holds once the first step is non-zero), and are on the
[roadmap](roadmap.md).

**Numeric evidence** (`standing/evidence.ts`) weighs every lemma against figures. Its hypotheses are
extracted and planned like any figure; about two dozen well-spread configurations are sampled, and the
head, extracted too, is measured on each with the word table's `holds`. The first sample in which
every hypothesis holds with a margin (distinct points at least a thousandth of the figure apart, a
triangle at least a thousandth of its square in area) is the witness. The samples choose their branches
by the same search as a page's (below). The word table's `holds` also measures
`eq-point`, a relation the figure can evaluate but not impose). The verdict (`standing/verdict.ts`, above both
the logic and the figures) combines the two: ✓ derived, with the hypotheses witnessed or searched to the
end; ⊥ vacuous; ✗ not derived and refuted by a sampled figure (false); ? not derived, with the
reason saying whether it held in every sample (probably true), whether the search ran out of budget,
or why there were no figures to test (a hypothesis that cannot be drawn, such as `eq-point`); ! derived
yet refuted by a sample, an alarm for a false axiom or a bug. The drawing takes distinct names for
distinct points, so a lemma false only when two points coincide holds in every sample: probably true,
as it should be. The whole book samples, at about 6 ms a lemma.

**The library's own statements are not checked as a page opens.** How each stands in a plane is on
record: a lemma is ✓ where its reach lies within the plane's theory (`reach.json`), or where the theory
proves it another way (`proved.json`, which `tests/proved.test.ts` proves again); an axiom is ✗ where
`discovery.json` has it failing. What the record leaves open is tried on figures in the plane as its
page is read (`standing.ts`, in `standingWorker`), and so is the figure behind each ✗. `marks.ts` turns a
standing into ✓, ? or ✗ and a word or two. A statement whose words the plane does not read has no mark,
nor has a definition, or an axiom where it holds.

The reader's own `?` lines are checked in a web worker (`useVerification` → `lemmaCheckWorker`), once
for each chosen plane, so typing never blocks. The checking itself is `standing/pageCheck.ts` (`checkPage`), which the worker runs and the
tests call: evidence, then replay or search, written proofs, citations. Every lemma is checked with
the whole knowledge base, as the book's tests check it, in strata (*Searches run in strata*), so a
lemma's own modules come first. A page's clauses join the knowledge base only where they are new
(`runtime.ts`): on a book page they are the book's own, there already with their modules. A written
proof cites only lemmas above it, so citations cannot go round in a circle: a book lemma, the book's
lemmas before it; any other, the book's and the page's own found ✓ above it. (Until November 2026 a
book lemma was checked with its chapter's rules and those before; strata took over what that was
for.) A lemma with a written proof reaches its page as written, steps and
comments with it. `tests/pageChecks.test.ts` checks the pages themselves, as the worker does.

## From facts to a figure

**The word table and depiction** are the boundary between the logic and the figure (map.md, *The
code*). The word table (`words.ts`) has one entry per word the figure knows a meaning for: its number
of points, how the construction model reads it (`read`), whether it holds at given positions (`holds`)
and, for the solver, how far it is from holding (`residual`). The meanings are written over a plane's
measures (`planes/plane.ts`, `Measures`; the Euclidean plane's in `planes/euclidean/measure.ts`), not
as formulas on coordinates. Depiction (`depiction.ts`) has one entry per word the figure draws as
itself: how it is drawn (`draw`, through a pen: a line, a finite straight line, a circle, an angle as
an arc or a square), whether its definition is drawn beneath it (`drawsBody`), and its marks
(`classMark`, `mark`, `propertyOf`). A defined word can be in depiction alone (`circle`, read and
measured through its definition). Which words are equivalences, an equivalence's flip (`supplementary`) or a
difference (`eq-turn`, whose blocks are pairs and reverse to the turn back) the marks read from the
engine's proven structure (`logic/structure.ts`), not from a table. Extraction, the model, the figure,
the checks a drawing is held to and numeric evidence all ask the tables instead of switching on names. Every element of the figure keeps the facts that made it (`meta` in `scene.ts`), so bringing
forward what a hovered fact draws is a lookup.

**Extraction** (`extraction.ts`, `extract`) unfolds the page's facts as the logic does, all the way to
open predicates, keeping the tree (`unfoldTree` in `inference.ts`), and reads three things off it. The
*constraints* are the leaves the model can read (words with a `read` in the word table): what the
planner builds from. What is *depicted* is the
first drawn node on each path: `circle a b c` is defined (equal radii) and arrives at the planner as
`eq-length a b a c`, but is drawn as a circle, and its radii are not drawn again. Where unfolding stops
is the logic's business, not the drawing's. Leaves the model cannot read (`eq-point`, `triangle`, a
user's open predicate, a fact with the wrong number of points) are *unread* and the page says so. That
list belongs to the drawing layer, not to the logic. One supply of fresh names is shared by the whole figure, so two constructions never share
auxiliary points. Each fact keeps its depth, the number of definitions unfolded to reach it (the
shallowest if it is reached twice); merged lines and circles keep the shallowest of theirs, and the
figure draws deeper elements thinner and fainter.

Two things are built from the extraction, one from each list:

- from the constraints, one **`ConstructionModel`** (`buildModel`): collinear groups, classes of equal
  segments, order facts, pairs kept apart, measures, and the facts themselves. The planner places points
  from it, and when no construction works the numerical solver (`solver.ts`) places them from the same
  model, with an energy per class of equal segments, per line, per order fact and pair kept apart (the
  plane's `energies`), and per measure (the word table's residual, in the plane's measures);
- from the depicted facts, the **`Figure`** (`figure.ts`): what to draw through the points, whoever
  placed them. Lines are collinear groups merged where they share two points; a circle is a centre and
  a radius, so circles with one centre and radii stated equal are one. Its **marks** (`marks.ts`) are
  equalities the depicted facts state or ✓ lemmas prove about the outline (the written facts and the
  definitions they use, down to what is drawn), put into classes per recognised equivalence; see
  design.md, *Marks* and *Equality chains*.

The planner's own loci are not part of the figure: the diagram draws a point's route (its loci) only
while the point is touched. Hovering an element of the figure says where it came from
(`provenance.ts`): each extracted fact keeps the index of the written fact it was unfolded from.

**Planning** (`planner.ts`) turns the model into a straight-line program in which each point is

| step | degrees of freedom | |
|------|-----|---|
| free | 2 | an input |
| on a locus | 1 | a slider along a line, a circle, a perpendicular bisector, a ray at a given angle, an angle's bisector, the parallel through a placed point, a parallel at the height that makes an area, a right angle's perpendicular, or the circle on a right angle's arms |
| where two loci meet | 0 | an intersection, with a choice of branch |

Loci are built from points already placed: the line through two points of a collinear group; a circle
about a placed centre whose radius is any placed segment of equal length (the compass carries a length;
Euclid I.2 shows this is no stronger than the collapsing compass); the perpendicular bisector of two
placed points the new point is equidistant from. Those come from the model's structure; the rest come
from measure facts, each word saying which loci its facts give and in what order (words.ts, `loci`;
the shapes in `loci.ts`). Every locus is a request to the plane's ruler and compass: the plane says
which kinds it gives (`tools.gives`) and draws each as curves of the substrate (`tools.curvesOf`), and
a kind it does not give is not offered. A plan carries its plane.

Equal ratios (`eq-ratio`, November 2026) give two: with one length of the four unknown, a circle about
its known end whose radius is the fourth proportional (`proportional`, VI.12); with two lengths from
the point standing as a ratio, the circle of Apollonius (or the perpendicular bisector, the ratio one).

Four points on one circle (`concyclic`, November 2026) put the fourth on the circle through the other
three, once those are placed (`through`); the figure draws that circle with no centre point.

Circles named by their points give two more (December 2026): the circle through a placed point that
touches another at a point (`touching`), and the circle through two placed points that crosses another at
right angles (`across`), by which `inverse` is placed too. Two such circles through the same two points,
or touching each other at one, are one condition, not two.

Equal turns give two more (November 2026). A point whose line from a placed point must turn from a
placed line as another pair of lines turns is on one line through that point (`turned`): directed,
there is no second ray to choose. A point from which a placed chord is seen at a known turn is on one
circle through the chord's ends (`seen`): the inscribed angle, directed, is the whole circle (III.21).

Equal angles and supplements give loci too: a point whose angle at a placed vertex must equal a known
angle lies on one of two rays from the vertex (either side of the placed arm), and a point making
equal angles with two placed arms lies on their bisector (the outer bisector for supplements; for a
straight angle, the perpendicular). Of the two rays the drawing keeps the one the point is on, as it
keeps an intersection's branch. An angle condition on a point already on a line through the vertex is
not used: that line meets the rays only at the vertex. More generally, two straight loci through the
same placed point (two copied angles at one vertex, a line and a ray from a point on it) meet only there:
they are one condition between the angles, not two on the point, so only the first counts and another
point takes up the rest; the same locus reached twice counts once. A point with equal base angles
towards two placed points is on their perpendicular bisector (I.6). A point on a ray stays just off
its vertex, and a meeting point already taken by another point is a failure, not a fallback: the
drawing takes distinct names for distinct points. Angles a figure states but cannot use (a theorem,
such as the isosceles triangle's) are checked on every frame.

A parallel gives a locus once a point's partner and the other line are placed: the line through the
partner with the other line's direction. A parallelogram's fourth corner is where two such meet.

An equal area gives one when a triangle's corner is the only point of `eq-area` not yet placed: the
two lines parallel to the side opposite it, one either side, at the height that gives the triangle
the other's area. Of the two the drawing keeps the one the point is on, as for a copied angle. With a
shared base (`eq-area a b c a b d`) one of them is the parallel through c, which is the shear; in
general it is Euclid's I.44, applying an area to a given line, done numerically.

A right angle is read from the equal angles it unfolds to: two angles at one vertex sharing an arm,
whose other arms run either way along a straight line through the vertex (`right a b c` is
`between a b d` and `eq-angle a b c c b d`). It is one equation with two loci. An arm's point is on the
perpendicular at the vertex once the vertex and the other arm are placed; the vertex is on the circle
on the arms' points (Thales) once both are, which is how the foot of a perpendicular from a placed
point to a placed line is found (the Simson line's three feet, the altitudes). The extension point d
then comes after, anywhere on its line beyond the vertex. Nothing names `right`: a right angle written
out by hand is read the same way. The loci are Euclidean, like the rest of the planner's.

Two loci can be one curve because of a theorem the planner cannot see from the facts' shapes: a point
on the circle about the midpoint of a-c makes a right angle at a and c, so its Thales circle is that
circle. Planning carries the plan out on a few samples; if a meeting point's two loci coincide in
every one, the second is set aside for that point and the order is chosen again, the right angle is
checked rather than used, and holds on every frame (a dependency).

The order of construction is chosen by an exact search, dynamic programming over the set of placed
points, that uses as many of the figure's equations as possible (each one used removes a degree of
freedom), then prefers named points over auxiliary ones as inputs, then earlier-mentioned points. A
point with two loci available is placed immediately; delaying it can never use more equations.
Above 18 points the search falls back to the same preferences applied greedily.

Every fact the model read is a **check**, evaluated on every frame at the step that places its last
point (the table's `holds`); a fact the construction used holds by construction, and one it did not
use is a theorem when it keeps holding. A failure names the fact. **Order facts** (`between`) are not
equations: they choose which intersection to take, and bound where a point may slide (a slider's value
is measured inside its allowed interval, so dragging can never break the order). `distinct` rules out
"the other intersection".

**Realising** a plan samples its own parameters (seeded, so a figure is stable; reusing previous
positions across edits on the same page, unless that would make points coincide, but never another
page's) and keeps the sample that satisfies every fact and reads best, then improves it by a short
local search (`polish`: move every parameter a little, keep a move that still satisfies every fact and
reads better). How well a figure reads (`legibility`) is its worst near-miss: two named points close
together, a named point close to a segment, line or circle drawn through others that it is not on (a
sliver triangle is one of these), or two drawn lines nearly but not exactly equal, parallel or
perpendicular, which would suggest a relation the figure does not have. What is drawn comes from the
depiction's `draw`, as for the figure itself. For each sample, branches are chosen by backtracking (`search`): every choice
nothing decides (which of two meeting points, which of a locus's two curves, which way a slider runs
along a line unbounded both ways) takes its first way, and if a later step fails or a later fact does
not hold, the latest choice at or before that step takes its next way. A choice is often decided only
by a fact about a point placed later: that a windmill's squares stand outside its triangle shows only
where their lines cross. The search is deterministic, and it serves pages, evidence and the facts the
plan does not construct alike. While a figure is redrawn or dragged, the previous positions decide
instead, so a branch never jumps. No numerical solving is needed. **Executing** a plan with given parameters either
yields every point, or stops at the step that cannot be carried out (two circles that do not meet, an
intersection on the wrong side) and says why; the drawing keeps everything before that step.

**Dragging** changes one parameter. A determined point can be dragged too: the planner is asked for an
order of construction in which that point is an input, and the figure switches to it if no equation is
lost. During a drag each intersection stays on the branch nearest to where it was.

If no configuration satisfies every fact, the figure is drawn by the **numerical solver**
(`solver.ts`, Adam gradient descent on an energy) instead, and the page says so: the facts the
plan does not construct (`unconstructed`, those that fail in every sampled drawing), the point each
is said to place, and whether the solved figure meets it (`solution` in `usePlaneFigure.ts`; how it
looks: design.md, *Constructed or solved*). The solver starts from the construction's own attempt,
which places every point it can on the right side of every order, and then from random starts.

**Distinct points.** A `distinct` fact rules out an intersection that would coincide with the given
point ("the other intersection", as the regular hexagon needs) and is checked on every frame. Without
one, the planner still prefers an intersection that lands on no existing point.

**Degenerate configurations.** The logic is exact over every configuration, including coincident
points; the drawing assumes distinct names are distinct points (it merges collinear groups that share
two names, for instance). The two stances differ on purpose; `distinct` lets the logic state the
drawing's assumption where it matters.

## The page

The app opens on the book's contents (`BookContents.vue`): the chapters a plane has modules in, in its
order, with those modules and the words each is the first to define (`bookOrder`, over the plane's
theory). A module with no words of its own shows its first figure. Read in one plane, they open with that
plane's front page (`GeometryFront.vue`): the title, prose and figure of its `plane.md`, the figure in the
model chosen in the bar. The index and the graph are the same
words another way. What is open is in the address (`useRoute.ts`: `#/module/circles`, `#/word/midpoint`),
so the browser's back button and links work; `PageView` opens it in the workspace.

The address also says the planes the book is read in, when that is not just the Euclidean
(`#/module/circles?in=euclidean,hyperbolic`). They are chosen in the bar at the foot (`PlaneBar.vue`), which starts
as a tab in the corner and opens for another plane or the scratchpad: one plane, or several side by
side. One plane decides the contents (its theory, in its order), the figures and miniatures, and the
page's colours (`usePlanes.ts`). With several, the contents are what any of them holds, a page has a
band of marks and a figure for each, in its colours, and the page itself is neutral.

**On the scratchpad the bar also has tools and modules.** The figure is planned with the plane less the
tools put away (`without`, `figure/tools.ts`); what the rest do not construct goes to the solver, and the
tools it would have taken are marked. The modules are the page's `needs` line and nothing else
(`needsIn`, `withNeeds`, `language/needs.ts`): choosing one writes the line, typing the line changes the
choice. They and what they need are what the page's questions are proved from and what its figure's marks
rest on. Without the line, that is the whole book.

**A statement can be chosen,** by its mark or its line. Each plane's figure then draws it alone (its
conditions, or a definition's word) with its mark spelled out, and where it fails the figure is the one
that refutes it. Esc, or reading on, puts it away.

**A word's page** (`StatementList.vue`) lists what the chosen planes' modules say of it in groups: its
definition, or the axioms that conclude it, then the lemmas that conclude it, and what assumes it. A
long group folds by module.

`PageView.vue` composes the page; `useWorkspace` holds its state: the text being shown (the scratchpad, a
module, or a word's statements), the runtime built from it, the statement chosen, and, for each plane,
the drawable facts, the construction and its current drawing (`usePlaneFigure`). A page of the book is
left undrawn in a plane that does not read its words, or has no such figure; a page being written is
drawn as far as it goes. The contents' miniatures run the same pipeline for each word and module
(about 1 ms each for simple ones), in idle time, the chapter being read first, cached per knowledge base and plane. The figure is fitted so that
its points lie beside the text and its circles within the page. `GeometryDiagram` renders the figure, ghosting it under the text column, and
reports parameter changes back after a drag. `CodeEditor` is CodeMirror with highlighting, completion
and the columns of marks. See [design.md](design.md).

## Choices and alternatives

**Why recognise structure instead of declaring it or hard-coding it.** The language is meant to stay
small and general, and extensible beyond Euclidean geometry, so built-in names were out, and so were new
declarations. Recognition by proof keeps plain Horn clauses as the whole meaning while giving the speed
of union-find. The closest existing design is equality saturation in Datalog
([egglog](https://github.com/egraphs-good/egglog)); the idea is borrowed, not the dependency.

**Why construct instead of solve.** Graph-decomposition solvers dominate CAD, but they target
well-constrained sketches with numeric dimensions, and decomposability is not the same as ruler-and-compass
constructibility ([review, 2022](https://arxiv.org/abs/2202.13795);
[survey](https://hal.archives-ouvertes.fr/hal-00481267)). Our figures are under-constrained by design
(you drag the inputs) and Euclid's are constructive, so each point is the intersection of at most two
loci, as in the diagrams of [AlphaGeometry](https://arxiv.org/abs/2502.03544). Checking the leftover
equations on actual configurations follows the witness idea of Michelucci and Foufou: counting alone
cannot tell a dependent equation (a theorem) from a contradiction
([on its limits](https://arxiv.org/abs/1904.00526)).

**Continuity.** Keeping intersections on the nearest branch is the cheap, usual choice; it can jump near
tangencies. The principled answer is Cinderella's complex tracing, and exact tracing is NP-hard in
general ([Denner-Broser](https://www.mi.fu-berlin.de/inf/groups/ag-ti/theses/phd_finished/denner-broser_britta/index.html)).

**Tried, and not the answer:** semi-naive evaluation (a full closure matches each rule instance only two
or three times across rounds, so it can save little); cutting rules by predicate alone (every goal
reaches nearly every rule); a backward search guided by the figure (out of budget at depth 2 on the
windmill); a structure for angles along their arms (only 1.5 names per angle); a bigger budget (with
twenty times as much, nothing more proved). Speed makes pages responsive; power comes from
constructions, cited steps and the logic.

**Considered and not adopted for now:** backward search with tabling (goal-directed, gives proof trees;
not needed at the current size), SMT solvers (powerful but heavy and opaque), and
Avigad, Dean and Mumma's system E (a formal account of Euclid that reads order facts from the diagram; a
good reference for how `between` and distinctness should eventually work). Algebraic provers (Wu's
method, Gröbner bases) are planned not as the engine but as a third lens on a geometry's model,
beside the construction and the numbers; see the [roadmap](roadmap.md#the-workbench).

## Tests

`npm test` runs everything but the discovery check, in two to three minutes, at most four files at once. `npm run test:full` works
discovery out again in every plane and holds its record to it: run it after a change to the library, a
plane or the planner, and before a release. `npx vite-node scripts/standing.ts --write` writes the
records again.

| File | Covers |
|------|--------|
| `parser.test.ts` | lexer and parser |
| `unfold.test.ts`, `definitions.test.ts` | unfolding, fresh names, which clauses are definitions |
| `structure.test.ts`, `saturate.test.ts`, `forward-closure.test.ts` | recognised structure; the fast and reference engines agreeing |
| `checker.test.ts`, `runtime.test.ts`, `configuration.test.ts` | checking pipeline and page state |
| `lemmas.test.ts` | every proposition in the book, and the engine's regression lemmas (`fixtures/regression.geo`, expected failures listed) |
| `construction.test.ts` | 27 figures (including Euclid I.2 and I.3, kept as fixtures in `fixtures/constructions.geo`, and chains of equal angles): degrees of freedom, solver-free starting positions, 300 random drags each checked against every fact by an independent oracle; no point collapsing onto another |
| `angles.test.ts` | angles and spreads: recognised structure, the chapter's lemmas, the measures |
| `evidence.test.ts` | numeric evidence: every sampled book lemma holds in every sample; verdicts |
| `extraction.test.ts`, `words.test.ts` | the three readings of an unfolding; the word table and depiction; the plan checking every fact it read |
| `geometry.test.ts` | the figure (each relation's drawing) and the numerical solver |
| `marks.test.ts`, `provenance.test.ts` | marks from statements and proofs, equality chains, merging by the closure, right angles; where an element came from |
| `emphasis.test.ts`, `thumbnails.test.ts` | bringing forward what a hovered fact draws; the contents' miniatures |
| `standing.test.ts`, `discovery.test.ts` | satisfaction pinned in the Euclidean plane and the disk, theories, reach; the discovery record and the drawing checklist |
| `written.test.ts`, `proof.test.ts` | written proofs, their steps and constructions; every book lemma's proof replays |
| `core.test.ts` | the matching core against its oracle, lemma by lemma |
| `finite.test.ts` | the finite planes: their arithmetic, points and lines, that every line in the pictures passes through its points and clear of the others, that trying figures up to a motion leaves none out, drawing and dragging |
| `inversive.test.ts` | the inversive plane's readings, the circle tools in every plane that has them, a point sent to infinity, its theory |
| `elliptic.test.ts` | the elliptic plane's readings, points through the rim, its theory |
| `globe.test.ts` | what the globe shows where, turning and dragging, the scene drawn on it |
| `sphere.test.ts` | the sphere's readings, its tools against its measures, opposite points, its theory |
| `limits.test.ts` | what the engine holds in memory: a search's limit, and the searches kept |
| `hyperbolic.test.ts`, `affineProjective.test.ts` | the other planes: their measures, what they draw, their theories |
| `useKB.test.ts` | source references for bundled clauses |
