# Language

elements is written in Horn clauses: one clause form, read by a small set of conventions instead of
extra syntax. This page covers the syntax, what it means, and what the checker does with it. For how
the engine computes it see [architecture.md](architecture.md). The book written in it is in
`src/library/`.

## Names and comments

A name is letters, digits, `_` and `-`: `equilateral`, `a`, `p1`. An atom is a predicate name followed
by its arguments, separated by spaces: `circle a b c`. A predicate has one arity everywhere; using a
name with two arities is a parse error.

`#` starts a comment, to the end of the line. Comments directly above an item, with no blank line
between, are its *doc comment*: a predicate's page shows it above the clause. Because `#` can never be
part of a name, the engine's own names for auxiliary points (`d#1`, shown `d₁`) can never collide with
a name you write.

`false`, with no arguments, is reserved for contradiction (see [below](#distinct-points-and-contradiction)).

## What you can write

| Item | Example | Meaning |
|------|---------|---------|
| clause | `midpoint m a b: between a m b, eq-length a m m b` | for all values of its variables, the head holds when the body does |
| axiom | `eq-point a a: -` | a clause with no body: the head always holds |
| fact | `equilateral a b c` | this holds, for these particular points |
| lemma | `? eq-length a b b c: equilateral a b c` | does the head follow from the body? |
| theorem | `? between a a b: -` | does the head hold outright? |
| ground query | `? eq-length a b b c` | does it follow from the page's facts? |
| needs | `needs length circles` | this module uses these modules directly |

A body is written on one line, separated by commas, or indented, one atom per line:

```txt
equilateral a b c:
    circle a b c
    circle b a c
```

Lemmas can be indented the same way. Mixing the two (`circle a b c, circle b a c` on an indented line)
is an error.

**A written proof.** An indented lemma may go on with `?` lines, after its hypotheses: its proof, read in
order. Each step is shown from the hypotheses and the steps above it, and gets its own mark. A step
naming points not above it is a construction: the figure builds them from the points above, and the
step's mark says so ("constructs d"), so that a misspelt name is never silently a new point. A
construction may not choose a point the lemma's claim names, nor say anything new of the points above.
If its point is one already named, in every figure, the mark says that too ("it is g in every
figure"), and showing that they are one point is a step like any other. The head
is shown from everything above. Comments give the reasons, as prose; there is no citation syntax.

```txt
? eq-length o a o b:
    right a b c
    midpoint o a c
    ? double b o d           # continue b-o past o by its own length, to d
    ? eq-angle a o d c o b   # vertical angles
    ? eq-length a d c b       # side-angle-side
    ? eq-angle a o b c o d
    ? eq-length a b c d
    ? eq-length b d a c       # a rectangle's diagonals are equal
```

A step adds to what is known, never to what the lemma means: the lemma says what it said without its
proof.

**What a module needs.** A module's first line may be `needs`, then the modules it uses directly. Its
lemmas are proved from the module itself (the statements above them) and what its needs bring in,
directly or through their own needs; the rest of the book is out of reach. Needs are written by hand
and checked (`src/language/needs.ts`): a need must name a module, needs must not go round, a module
must need what its rules and its lemmas' proofs rest on (the tests fail it), and a need nothing comes
through is a warning. So no word may be called `needs`. A page may have a needs line too. A book
module without one needs nothing (the first, points); a reader's page without one sees the whole
book.

The book's `.geo` files hold clauses, axioms, lemmas and a needs line only. A page holds anything: its clauses extend
the knowledge base while the page is open, its facts are drawn, and its `?` lines are checked. Your own
predicates, made from the contents, are kept in your browser.

## Meaning

### Clauses and variables

Every clause holds for all values of its variables. A variable may appear in the head only: in
`foo a: bar b`, once some `bar` holds, `foo` holds of every object, including objects introduced later.
An axiom is the case with an empty body. A variable in the body only is an ordinary existential: the
rule fires whenever some value makes the body hold.

### Definitions

A clause can be a **definition**, read as *if and only if*, or a one-way implication. There is no
syntax for the difference; the definition is recognised:

> A predicate is **defined** by clause `D` when `D` has a non-empty body, `D` is not recursive, and
> every other clause for the predicate is provable from `D`. A predicate's only clause is recursive
> when unfolding it through definitions alone meets the predicate again, so it would unfold for ever;
> a rule elsewhere that concludes one of its words and mentions it is no cycle, since that rule is
> read with the definition in its place. A clause among several is recursive when the predicate is
> reachable from its body through the rules. When several clauses qualify, the first in source order is used.
> Every other predicate is **open**: it is derived, never unfolded.

This is exactly the case in which the completion of all the predicate's clauses is a single
conjunction, so it is still Horn. Consequences:

- A predicate's only clause is its definition. `tall x: giraffe x` on its own says that being tall
  *means* being a giraffe; if that is not what was meant, the mistake is in the knowledge base.
- Adding a clause that follows from the definition (`equilateral a b c: equilateral b c a`) never
  changes a meaning. Adding a weaker one (`equilateral a b c: circle a b c`) makes it the definition,
  because that is what the clauses now say together. Genuinely alternative clauses leave the
  predicate open.
- Axioms about a predicate in terms of itself (common notion 3 for `eq-length`) are recursive, so they
  are never taken for definitions. The geometry primitives (`eq-point`, `eq-length`, `between`,
  `collinear`, `distinct`) are open; `circle` is defined (`circle a b c: eq-length a b a c`).
- Nothing marks a definition, so a slip shows another way. Planes read only open words, never
  definitions; an open word no plane reads cannot be placed in any plane, and is listed as such
  (`src/standing/unread.ts`). A definition given a second rule by mistake becomes one. A new axiom
  about a word the planes read does not, and a new word with axioms of its own is listed until a plane
  reads it.

**Unfolding** replaces an atom of a defined predicate by its definition's body, recursively, until only
open predicates remain. A definition's body-only variables are a construction's auxiliary points; each
unfolding gives them fresh names (`d#1`, `d#2`, …), so two constructions in one figure never share
them. In Euclid's construction for copying a segment (kept in `tests/fixtures/constructions.geo`),

```txt
copy-segment a l b c:
    equilateral d a b
    circle b c g
    between d b g
    circle d g l
    between d a l
```

`d` and `g` exist whenever the construction does. A lemma cannot refer to them: in
`? eq-length d a d b: copy-segment a l b c`, `d` is an arbitrary new point.

### What a `?` line asks

Write `K` for the knowledge base and `comp(K)` for `K` with every defined predicate read as if and only
if. Then

```
? H: B   holds iff  H is in the least model of comp(K) ∪ B
? H      holds iff  H is in the least model of comp(K) ∪ F,  F the page's facts
```

where `B`'s variables are new constants (a body-only variable is some object, a head-only variable an
arbitrary one). A ground query is about the page's configuration: one that mentions a point no fact
introduces is rejected rather than read as introducing it.

The checker is sound but incomplete. Beside the proof search, each lemma is tested numerically on
sampled figures that satisfy its hypotheses (see [architecture.md](architecture.md#checking-lemmas-and-queries)),
and the verdict weighs the two:

- ✓ the head follows;
- ⊥ the hypotheses are contradictory (they derive `false`), so the lemma holds only vacuously. This
  takes precedence over ✓: anything follows from a contradiction, and a ✓ would hide the mistake;
- ✗ false: not derived, and a sampled figure satisfying the hypotheses breaks the head;
- ? not proven: not derived, with the reason why it is open. It may hold in every sampled figure
  (probably true: the proof may need a case split or an axiom the book lacks), the search may have run
  out of its budget, or the hypotheses may not be drawable;
- ! an alarm: derived, yet a sampled figure breaks it, so an axiom is false or the engine is wrong.

### How it is checked

1. **Unfold** each hypothesis, giving auxiliary points fresh names.
2. **Forward chaining**: compute the closure of the unfolded facts under every clause in scope (the
   module's own, and what its needs bring in).
3. **Look** for the head. The search stops as soon as the head appears, unless `false` is derivable at
   all from the kinds of facts involved; then it runs to the end to rule out a contradiction.

A written proof is tagged, by a comment on the line before its first step: `# proof: hint` when the
search leans on it, `# proof: for the reader` when it is there to be read. The language ignores the
tag; the tests try every written proof without its steps and fail on a hint no longer needed, on a
reader's proof the search needs, and on a proof with no tag (`src/language/proofTags.ts`).

A written proof is checked a step at a time (`checkWrittenProof`): each step by a short search from what
is known (a step's budget, a tenth of a lemma's), each construction on sampled figures. A step not
shown is still taken as given below, so later steps are checked; the lemma is then not ✓. A
construction's new points are never taken as different from the others (the convention, below, is
about the lemma's own names), even where every sampled figure shows them apart: a case no sample hits
may put one on another point. What the proof needs of them, it shows. A construction that exists only
as the figures witness it (two circles meeting) hedges the ✓: "follows, given its construction".

Forward chaining terminates: over a finite set of objects a set of Horn clauses reaches its least
fixpoint after finitely many new facts. A recursive clause is never a definition, so unfolding cannot
loop.

## Distinct points and contradiction

There is no negation. Distinctness is an ordinary relation, `distinct a b`, with its rules in the book
like any other (symmetry, substitution of equals, how it spreads along segments and orders). It lets
axioms be stated honestly, such as Euclid's first postulate: two *distinct* points determine a line.

A rule may conclude `false` (`false: eq-point a b, distinct a b`), and a lemma whose hypotheses derive
it is reported as ⊥, except a lemma that claims it: `? false: …` says the hypotheses contradict each
other, and is ✓ when they do. The drawing reads `distinct` too: it rules out an intersection that would land on
the given point, "the other intersection".

**Different names are different points.** A figure has always taken distinct names for distinct
points. A lemma's check now does too, where it must (November 2026): a lemma that does not follow as
written is checked again with `distinct` for every two of its points, named or introduced by a
definition, except those it relates by `eq-point` itself (in a hypothesis or its claim). Where the book
has the word `defines-a-line`, each two of them also define a line. A lemma cited in a proof is
cited only where its points are apart in the same way. A ✓ found
that way reads "follows, for figures whose points are all apart", the figures Euclid argues about; a
plain ✓ holds of degenerate figures too. Should the hypotheses make two names one point, they cannot
be apart, and the verdict (⊥) names the two. `eq-point` stays the way to say two names are one point.

## Equality

Equality of points (`eq-point`) and of segments (`eq-length`) is written as ordinary clauses:
reflexivity, symmetry, transitivity, substitution of equals into other predicates. Those clauses are
the whole meaning, with one exception: **equals for equals** for points is logic, so no module has to
say it. Wherever the rules use `eq-point`, the knowledge base supplies, for every word that is not a
definition, the clause that lets an equal point stand in each of its places (`src/logic/equality.ts`).
A definition needs none, since it unfolds into words that have it; a clause a module already states is
not added twice; and the clauses supplied belong to no module, so they hold in every theory. For speed the engine proves which predicates are equivalences, into which argument
positions equals may be substituted, and which argument permutations leave a predicate unchanged, and
uses union-find and canonical argument orders instead of firing those clauses. It computes the same
closure; see [architecture.md](architecture.md#the-knowledge-base).

## Not in the language

Negation as failure, comparisons of size, arithmetic on quantities and case splits. Adding quantities is
an open question on the [roadmap](roadmap.md#open-questions). For the rest a direction is decided:

## Beyond Horn clauses

Decided in December 2026 as the direction, not built. A Horn clause says: if all of these hold, this
holds. Three things fall outside that, and the aim is a language that has them (coherent logic, with an
order on magnitudes), in which geometry is usually axiomatised for automated proof. The syntax changes
little:

- **Or.** A head may offer alternatives, separated by `|`: `this a b | that a b: something a b`. It is the
  only new syntax. (Two rules already say "or" among hypotheses.)
- **There exists.** A head may name points its body does not, as a definition already may: "two lines
  meet" is a rule concluding facts about a new point x.
- **Greater than** is words, not syntax: `shorter a b c d`, `smaller-angle a b c d e f`, transitive,
  respecting equals, and never true of a thing and itself (`false: shorter a b a b`).

**What each opens.**

- *Or* makes paired words exhaustive (collinear or a triangle, one side of a line or the other), which
  is proof by cases. It gives order on a line, Pasch's axiom, trichotomy, III.32 as one lemma, and
  counting in the finite planes. The engine splits into cases and succeeds when each reaches the goal
  or a contradiction, within a budget. Proofs become trees.
- *There exists* gives each plane its defining axiom: two lines always meet, a parallel exists, there
  are two parallels. A construction is then justified by the module that says its point exists, not by
  sampled figures, and a plane's tools become its reading of those axioms. First only for construction
  steps a proof names; the engine choosing constructions for itself is the hard part of proving
  geometry.
- *Greater than* gives Book I's inequalities, Euclid's own form of the parallel postulate, and the angle
  sums that tell the curved planes apart. It needs trichotomy (or), "a point between makes the equal
  length" (there exists), and words for sums; and a solver for order, another structure recognised
  from the rules.

**Proving with alternatives.** Citing needs nothing new: a lemma with alternatives splits the proof
where it is cited. Writing a proof by cases goes from no syntax to a little: a written step is checked in
every open case; or the cases are lemmas, joined by one that says they are all there are; and only if
real proofs ask for it, blocks of steps under `case`.

**The points-apart convention stays,** with two refinements. It covers only the points a lemma speaks
of, not one its conclusion creates, which may land on a named point. And two points are exempt when any
alternative of the conclusion says they are one.

**In what order:** existence for named constructions first, then order, then cases.

**Until then,** the book works round what is missing, and says so where it does: III.32 is two lemmas; a
proof by contradiction takes a point it needs as a hypothesis (`curved-planes`); and the curved planes
are told apart by having no rectangle. Words that are each other's negation are paired by a `false`
rule, so that "or" can later make the pair exhaustive.
