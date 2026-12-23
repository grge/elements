# The interface's text

Everything the app says that is not the book, a chapter or a plane, grouped by where it appears. Each
entry has a name, by which the code shows it, then the text, then where it goes. Values it shows are in
braces. Change a text here and it changes on the page; a test fails on a name the code uses that is
missing here, and on an entry nothing uses.

## Masthead

- `masthead.name`: Elements
  The wordmark at the left; opens the contents.
- `masthead.scratch`: Scratch
  The scratchpad: its title, and its place at the top of the contents.
- `masthead.delete`: delete
  Deletes the reader's own word.
- `masthead.settings`: settings
  Opens the settings.

## Settings

- `settings.title`: Settings
  The heading of the settings.
- `settings.close`: close
  Closes the settings.
- `settings.marks`: Other marks
  Whether a figure shows equalities its page does not speak of, though they hold of it.
- `settings.marks-off`: off
  A choice of that setting.
- `settings.marks-faint`: faint
  A choice of that setting.

## Planes

- `plane.elliptic`: elliptic
  The plane's name, in the bar at the foot and in sentences.
- `plane.inversive`: inversive
  The plane's name, in the bar at the foot and in sentences.
- `plane.sphere`: sphere
  The plane's name, in the bar at the foot and in sentences.
- `plane.euclidean`: Euclidean
  The plane's name, in the bar at the foot and in sentences.
- `plane.hyperbolic`: hyperbolic
  The plane's name, in the bar at the foot and in sentences.
- `plane.affine`: affine
  The plane's name, in the bar at the foot and in sentences.
- `plane.finite`: order-{order} {plane}
  A finite plane, `order-4 projective`.
- `plane.projective`: projective
  The plane's name, in the bar at the foot and in sentences.

## The bar at the foot

- `bar.open`: Planes
  The tab that opens the bar.
- `bar.close`: Close
  Closes the bar.
- `bar.plane`: Plane
  The heading of the planes.
- `bar.several`: Several
  Turns the picker to several planes at once, side by side.
- `bar.all`: all
  Chooses every plane; or picks every tool up; or, for the modules, says none has been singled out.
- `bar.tools`: Tools
  The heading of the tools, on the scratchpad.
- `bar.euclid`: Euclid's tools
  Puts away all but the straightedge and the compass.
- `bar.modules`: Modules
  The heading of the modules the scratchpad is proved from.
- `bar.choose`: Choose
  Opens the list of modules.
- `bar.remove`: Remove
  Over a chosen module: takes it away.
- `bar.order`: Order
  Of a finite plane, beside its tile.
- `bar.real`: ℝ
  Among the orders: the plane with every number, not a finite one.
- `bar.model`: Model
  Names a plane's pictures, for a screen reader.
- `bar.disk`: Disk
  A way to draw the hyperbolic and projective planes.
- `bar.flat`: Flat
  The projective plane drawn flat, with its line at infinity left out.
- `bar.half-plane`: Half-plane
  The hyperbolic plane drawn above a line.
- `bar.klein`: Klein
  The hyperbolic plane drawn in a disk with its lines straight.
- `bar.globe`: Globe
  A way to draw the sphere, and the inversive plane.
- `bar.map`: Map
  A way to draw the sphere, and the inversive plane.

## Contents

- `contents.browse`: Browse by
  Names the three views in the masthead, for a screen reader.
- `contents.contents`: contents
  The view by chapter: the home page.
- `contents.index`: index
  The view as a table of words.
- `contents.graph`: graph
  The view as a graph of words.
- `contents.chapters`: Chapters
  Names the list of chapters, for a screen reader.
- `contents.yours`: Yours
  The reader's own words, after the book's chapters.
- `contents.new`: + new word
  Makes a word of the reader's own.
- `contents.new-name`: New word
  Asks for the new word's name.
- `contents.new-comment`: What {word} means.
  The comment a new word starts with, for the reader to write over.

## Index

- `index.search`: search
  In the search field.
- `index.search-label`: Search
  Names the search field, for a screen reader.
- `index.count`: {shown} of {all}
  Beside the search field: how many words are shown.
- `index.clear`: clear
  Clears the search and every filter.
- `index.nothing`: No matches
  In the table, when the search finds nothing.
- `index.key-itself`: itself
  In the key above the table: the plane knows the word itself.
- `index.key-definition`: definition
  In the key above the table: through the words of its definition.
- `index.key-rules`: rules
  In the key above the table: proved from its rules.
- `index.filter`: Filter by {column}
  Names a column's filter, for a screen reader.
- `index.all`: all
  A filter that leaves nothing out.
- `index.word`: Word
  A column.
- `index.page`: Module
  A column.
- `index.defined`: Defined
  A column.
- `index.constructs`: Constructs
  A column.
- `index.draws`: Draws
  A column.
- `index.marks`: Marks
  A column.
- `index.measured`: Measured
  A column.
- `index.convention`: Convention
  A column.
- `index.discovered`: Discovered
  A column.
- `index.is-defined`: defined
  In the Defined column.
- `index.is-open`: open
  In the Defined column.
- `index.itself`: itself
  In a column: the word does it itself.
- `index.via-definition`: via definition
  In a column: the words of its definition do it.
- `index.hypothesis-only`: hypothesis only
  In the Measured column: only where it is given, not claimed.
- `index.no`: no
  In a column's filter: it does not.
- `index.no-for`: no: {words}
  In the Measured column: the words that cannot be measured.
- `index.yes`: yes
  In the Convention column's filter.
- `index.names-apart`: names apart
  In the Convention column.
- `index.none-found`: nothing
  In the Discovered column's filter.
- `index.no-clauses`: no clauses
  In the Module column: a word the book uses and says nothing about.
- `index.unused`: unused
  In the Module column: a word nothing uses.

## Graph

- `graph.key-open`: open
  In the key above the graph: a word that rests on nothing.
- `graph.key-defined`: defined
  In the key above the graph: a word with a definition.
- `graph.key-plane`: plane
  In the key above the graph: a word the plane reads.
- `graph.uses`: uses
  In the key above the graph: the colour of what the word pointed at rests on.
- `graph.used-by`: used by
  In the key above the graph: the colour of what rests on the word pointed at.
- `graph.unused`: Unused
  The lane of words nothing uses.
- `graph.no-clauses`: No clauses
  The lane of words the book says nothing about.

## Tools

- `tool.straightedge`: straightedge
  The line through two points.
- `tool.compass`: compass
  The circle about a point with a length for its radius.
- `tool.bisector`: bisector
  The perpendicular bisector of two points.
- `tool.midpoint`: midpoint
  Halfway between two points (the affine plane).
- `tool.perpendicular`: perpendicular
  At a point of a line, or dropped to it.
- `tool.angle`: equal angle
  An angle copied onto a line.
- `tool.angle-bisector`: angle bisector
  The line halving an angle.
- `tool.parallel`: parallel
  The parallel through a point.
- `tool.slide`: slide
  A segment moved without turning (the affine plane).
- `tool.scale`: scale
  A segment moved without turning, and taken in a ratio (the affine plane).
- `tool.quarter`: quarter
  The line a point is the pole of (the sphere).
- `tool.touching`: touching circle
  The circle that touches another at a point of it.
- `tool.across`: crossing circle
  The circle that crosses another at right angles.
- `tool.limiting`: limiting ray
  The ray to the end of another (the hyperbolic plane).
- `tool.horocycle`: horocycle
  The circle about the end of a ray (the hyperbolic plane).
- `tool.cross-ratio`: cross-ratio
  The fourth point of a cross-ratio, on a line with three.
- `tool.conic`: conic
  The conic through five points.
- `tool.thales`: Thales circle
  The circle on a diameter.
- `tool.circumcircle`: circumcircle
  The circle through three points.
- `tool.area`: equal area
  The parallel at the height that gives an area.
- `tool.proportional`: scaled circle
  The circle whose radius is a fourth proportional.
- `tool.apollonius`: Apollonius circle
  The points at distances in a ratio.
- `tool.quadrance`: square sum
  The points whose squares add up.
- `tool.turn`: directed angle
  A turn copied onto a line.
- `tool.inscribed`: inscribed angle
  The circle on which a segment is seen at an angle.

## A word's page

- `word.definition`: Definition
  The heading of the word's definition.
- `word.axioms`: Axioms
  The heading of the axioms that conclude the word.
- `word.concludes`: Concludes
  The heading of the lemmas that conclude the word.
- `word.assumes`: Assumes
  The heading of the axioms and lemmas with the word among their conditions.

## Editor

- `editor.placeholder`: circle a b c
  In the empty scratchpad.
- `editor.unknown-word`: nothing defines or uses {word}
  Over a word the library does not have.
- `editor.open`: {key}-click to open
  Under a word's signature, when the pointer rests on it.

## Figure

- `figure.unread`: no meaning
  In place of a figure, where the plane does not read the statement's words.
- `figure.none`: no such figure
  In place of the figure, in a finite plane: every one has been tried.
- `figure.empty`: no figure
  In place of the figure.
- `figure.point`: {point}: {how}
  Over a point of the figure.
- `figure.free`: drag to move
  How a point is placed.
- `figure.slide`: drag along its line or circle
  How a point is placed.
- `figure.fixed`: determined by the construction; dragging reverses it
  How a point is placed.
- `figure.locked`: determined by the construction
  How a point is placed.
- `figure.solved`: found by solving: the construction does not place it
  How a point is placed.
- `figure.not-drawn`: not drawn: {word}
  Under the figure: a word it cannot show.

## Notices

- `notice.solved`: Solved
  The tag of a notice: the figure is solved, not constructed.
- `notice.solved-whole`: No configuration of this construction meets every fact, so the figure is solved numerically.
  Beside it.
- `notice.solved-point`: Point {point} placed by the numerical solver.
  Beside it.
- `notice.solved-points`: Points {points} placed by the numerical solver.
  Beside it.
- `notice.not-met`: Not met
  The tag of a notice: the figure does not meet its facts.
- `notice.not-met-solver`: The solver found no figure that meets every fact. This is its closest try.
  Beside it.
- `notice.not-met-here`: Does not hold here: {facts}
  Beside it.
- `notice.stuck`: Stuck
  The tag of a notice: the construction cannot be carried out.
- `notice.stuck-at`: {point}: {why}
  Beside it.

## Construction

- `steps.anywhere`: anywhere
  How a point is placed, in the list of steps under the text.
- `steps.on`: on {locus}
  How a point is placed.
- `steps.meet`: where {first} meets {second}
  How a point is placed.
- `steps.then-solved`: {how}, then found by solving
  How a point is placed, when the solver moves it after.
- `steps.not-constructed`: Not constructed: {fact}. The solver places {point} so that it holds.
  After the steps: a fact the construction does not give.
- `steps.not-met`: Not constructed: {fact}. The solver did not find a figure where it holds.
  After the steps: a fact the construction does not give, and the solver does not meet.
- `steps.from`: {fact}, from {written}
  A fact, and the written one it was unfolded from.

## Lines and circles

- `locus.line`: line {line}
  Where a point lies, in a step or a notice.
- `locus.circle`: circle about {centre} with radius {radius}
  Where a point lies.
- `locus.bisector`: the perpendicular bisector of {segment}
  Where a point lies.
- `locus.parallel`: the parallel to {line} through {point}
  Where a point lies.
- `locus.arm`: the arm from {vertex} at angle {angle} to {arm}
  Where a point lies.
- `locus.arm-supplement`: the arm from {vertex} at the supplement of angle {angle} to {arm}
  Where a point lies.
- `locus.angle-bisector`: the bisector of angle {angle}
  Where a point lies.
- `locus.outer-bisector`: the outer bisector of angle {angle}
  Where a point lies.
- `locus.area`: a parallel to {base} at the height that gives the area of {area}
  Where a point lies.
- `locus.thales`: the circle on {diameter}
  Where a point lies.
- `locus.quarter`: the points a quarter from {point}
  Where a point lies (the sphere).
- `locus.drop`: the perpendicular from {point} to {line}
  Where a point lies.
- `locus.perpendicular`: the perpendicular to {line} at {point}
  Where a point lies.
- `locus.through`: the circle through {points}
  Where a point lies.
- `locus.touching`: the circle through {point} that touches the circle {circle} at {at}
  Where a point lies.
- `locus.across`: the circle through {points} at right angles to the circle {circle}
  Where a point lies.
- `locus.limiting`: the ray from {point} to the end of {ray}
  Where a point lies (the hyperbolic plane).
- `locus.limiting-back`: the ray from {point} away from the end of {ray}
  Where a point lies (the hyperbolic plane).
- `locus.horocycle`: the horocycle through {point} about the end of {ray}
  Where a point lies (the hyperbolic plane).
- `locus.cross-ratio`: the point with {three} at the cross-ratio of {four}
  Where a point lies.
- `locus.harmonic`: the point harmonic with {three}
  Where a point lies.
- `locus.conic`: the conic through {points}
  Where a point lies.
- `locus.proportional`: the circle about {centre} with radius the fourth proportional to {first}, {second} and {third}
  Where a point lies.
- `locus.apollonius`: the points whose distances to {from} and {to} are as {first} to {second}
  Where a point lies.
- `locus.quadrance`: the circle about {centre} whose quadrance is {quadrance}
  Where a point lies.
- `locus.quadrance-sum`: the points whose quadrances to {from} and {to} make {quadrance}: a circle about the midpoint of {segment}
  Where a point lies.
- `locus.quadrance-difference`: the points whose quadrance to {from} exceeds that to {to} by {quadrance}: a line across {segment}
  Where a point lies.
- `locus.scaled`: the length of {segment} on from {point}, either way, taken as {first} is of {second}
  Where a point lies.
- `locus.slid`: the length of {segment} on from {point}, either way
  Where a point lies.
- `locus.halfway`: halfway along {segment}
  Where a point lies.
- `locus.turned`: the line through {point} turned from {line} as {first} turns to {second}
  Where a point lies.
- `locus.turned-back`: the line through {point} turned back from {line} as {first} turns to {second}
  Where a point lies.
- `locus.seen`: the circle through {segment} on which {segment} is seen as {first} turns to {second}
  Where a point lies.

## Stuck constructions

- `stuck.outside`: {point} is outside the plane
  Why a construction cannot go on, in the Stuck notice.
- `stuck.locus-outside`: {locus} lies outside the plane
  Why a construction cannot go on.
- `stuck.degenerate`: {locus} is degenerate
  Why a construction cannot go on.
- `stuck.point-degenerate`: a locus of {point} is degenerate
  Why a construction cannot go on.
- `stuck.order`: no point of {locus} satisfies its order
  Why a construction cannot go on.
- `stuck.coincide`: {loci} coincide
  Why a construction cannot go on.
- `stuck.no-meeting`: {loci} do not meet
  Why a construction cannot go on.
- `stuck.meeting-order`: neither meeting point of {loci} satisfies {facts}
  Why a construction cannot go on.
- `stuck.meeting-apart`: where {loci} meet is {points}, which {point} must differ from
  Why a construction cannot go on.
- `stuck.meeting-taken`: {loci} meet only at {points}, which {point} must differ from
  Why a construction cannot go on.

## Where a mark on the figure came from

- `origin.line`: line {line}
  Where a fact is written, under the figure when the pointer is on something drawn.
- `origin.page`: this page
  Where a fact is written, when it has no line.
- `origin.written`: {fact} ({where})
  A fact and where it is written.
- `origin.unfolded`: {fact}, in {written} ({where}), one level down
  A fact found inside a written one.
- `origin.unfolded-deep`: {fact}, in {written} ({where}), {levels} levels down
  A fact found deeper inside a written one.
- `origin.proven-fact`: {fact} (proven, of {facts})
  A fact a lemma proves, and what of.
- `origin.stated`: stated: {fact}
  Why two marked things are equal.
- `origin.derived`: follows from the figure's facts
  Why two marked things are equal.
- `origin.proven`: proven, of {facts}
  Why two marked things are equal.
- `origin.because`: {member} ({why})
  A marked thing, and why it equals the one before.

## Marks beside a statement

- `mark.checking`: checking
  …: a line not yet checked.
- `mark.proved`: proved
  ✓: beside the figure, when the statement is chosen.
- `mark.every`: every figure
  ✓: true on every figure there is, in a finite plane.
- `mark.fails`: fails
  ✗: the figure shows it failing.
- `mark.figures`: {samples} figures
  ?: true on every figure tried.
- `mark.figure`: one figure
  ?: true on the only figure there is.
- `mark.none`: no figure
  ?: there is no figure to try it on.

## The checker's reasons

- `mark.uncheckable`: could not be checked: {error}
  An error while checking.
- `mark.follows`: follows
  ✓: proved.
- `mark.follows-apart`: follows, for figures whose points are all apart
  ✓: proved with different names taken as different points.
- `mark.follows-given`: {follows}, given its construction (line {line})
  ✓: proved, if a construction in its proof exists.
- `mark.vacuous`: holds only vacuously: the hypotheses contradict each other
  ⊥: nothing can satisfy the hypotheses.
- `mark.vacuous-why`: holds only vacuously: {why}
  ⊥, with what contradicts.
- `mark.one-point`: the hypotheses make {first} and {second} one point, so they cannot be taken as different points
  What contradicts.
- `mark.not-a-question`: not a question about this page
  ✗: a question about no point of the page.
- `mark.not-introduced`: mentions {points}, which no fact on this page introduces
  ✗: a question about points the page does not have.
- `mark.false`: false: {fact} fails in a figure that satisfies the hypotheses
  ✗: a figure refutes it.
- `mark.alarm`: proven, yet {fact} fails in a sampled figure: an axiom may be false
  !: a proof and a figure disagree.
- `mark.not-derived`: not derived
  ?: the search ended without a proof.
- `mark.out-of-budget`: the search ran out of its budget
  ?: the search was cut short.
- `mark.but-holds`: {unproven}, but it holds in all {samples} sampled figures
  ?: not proved, and no figure refutes it.
- `mark.no-figures`: {unproven} (no figures to test: {why})
  ?: not proved, and no figure to try it on.
- `mark.no-figure`: no figure satisfies the hypotheses
  Why there is no figure to try.
- `mark.cannot-draw`: {word} cannot be drawn
  Why there is no figure to try.
- `mark.cannot-measure`: {word} cannot be measured
  Why no figure tells.
- `mark.own-points`: the claim introduces points of its own
  Why no figure tells.
- `mark.unshown`: follows, but the hypotheses could not be shown consistent: no figure of them was found, and the search for a contradiction ran out of its budget
  ?: proved from what may be a contradiction.

## Marks on a written proof

- `proof.follows`: follows from the lines above
  ✓ on a step.
- `proof.follows-apart`: follows from the lines above, for figures whose points are all apart
  ✓ on a step proved with different names taken as different points.
- `proof.not-shown`: not shown from the lines above by a short search; taken as given below
  ? on a step.
- `proof.cannot-construct`: cannot construct {points}: {why}
  ✗ on a step that constructs.
- `proof.cannot-construct-figure`: cannot construct {points}: no figure
  ✗ on a step that constructs, with no reason known.
- `proof.is`: constructs {points}: it is {point} in every figure
  ✓ on a step that constructs a point already there.
- `proof.constructs`: constructs {points}: {how}, {exists}
  ✓ on a step that constructs.
- `proof.constructs-not-apart`: constructs {points}: {how}, {exists}; not apart from the other points ({why}), so not taken as different from them
  ✓ on a step whose new point may be one of the others.
- `proof.some-figure`: in some figure
  Why a new point is not apart, when no more is known.
- `proof.determined`: determined
  How a new point is placed.
- `proof.chosen`: freely chosen
  How a new point is placed.
- `proof.always-exists`: always exists
  Whether a new point exists.
- `proof.sampled-exists`: exists in every sampled figure
  Whether a new point exists.
- `proof.gap-construction`: follows from its steps, but its construction on line {line} is not shown
  ? on a lemma whose proof has a gap.
- `proof.gap-step`: follows from its steps, but its step on line {line} is not shown
  ? on a lemma whose proof has a gap.
- `proof.unshown-construction`: not shown, and its construction on line {line} is not shown
  ? on a lemma whose proof has a gap, and does not reach it.
- `proof.unshown-step`: not shown, and its step on line {line} is not shown
  ? on a lemma whose proof has a gap, and does not reach it.
- `proof.cannot-draw-above`: {word} cannot be drawn, so the construction cannot be checked
  Why a point cannot be constructed.
- `proof.cannot-draw-step`: {word} cannot be drawn: a construction must be a figure
  Why a point cannot be constructed.
- `proof.condition`: it says more than where {points} is: it would put a condition on the points above
  Why a point cannot be constructed.
- `proof.condition-many`: it says more than where {points} are: it would put a condition on the points above
  Why points cannot be constructed.
- `proof.in-claim`: {point} is in the claim: a construction cannot choose it
  Why a point cannot be constructed.
- `proof.in-claim-many`: {points} are in the claim: a construction cannot choose them
  Why points cannot be constructed.
- `proof.not-from-above`: it says {fact} of the points above, which is not shown from them
  Why a point cannot be constructed.
- `proof.no-figures`: constructions are checked on figures, and there are none here
  Why a point cannot be constructed.
- `proof.no-figure-above`: the lines above have no figure yet, so the construction cannot be checked
  Why a point cannot be constructed.
- `proof.nowhere`: no figure has {points} where this step puts it
  Why a point cannot be constructed.
- `proof.nowhere-many`: no figure has {points} where this step puts them
  Why points cannot be constructed.
- `proof.meets`: {point} meets {other} in a figure
  Why a new point is not apart from the others.

## Mistakes in what is written

- `syntax.unexpected`: unexpected {found}
  Under the line that cannot be read.
- `syntax.expected-word`: expected a predicate name, found {found}
  Under the line that cannot be read.
- `syntax.expected-body`: expected a body after ':', found {found}
  Under the line that cannot be read.
- `syntax.no-body`: expected a body after ':': indented lines below, or - for none
  Under the line that cannot be read.
- `syntax.indent`: this line is indented to a depth no line above it has
  Under the line that cannot be read.
- `syntax.character`: unexpected character '{character}'
  Under the line that cannot be read.
- `syntax.invisible`: unexpected invisible character {code}
  Under the line that cannot be read.
- `syntax.needs-first`: a module's `needs` line comes first, and only once
  Under the line that cannot be read.
- `syntax.needs-names`: `needs` names the modules this one uses
  Under the line that cannot be read.
- `syntax.needs-unknown`: no module {word}
  Under the scratchpad's `needs` line.
- `syntax.step-in-clause`: a ? line in a body belongs to a lemma's proof, not to a clause
  Under the line that cannot be read.
- `syntax.step-per-line`: a proof has one step per line
  Under the line that cannot be read.
- `syntax.hypothesis-late`: a hypothesis after the proof's steps: hypotheses come first
  Under the line that cannot be read.
- `syntax.one-per-line`: Indented bodies must have exactly one predicate per line
  Under the line that cannot be read.
- `syntax.arguments-one`: {word} has 1 argument here but {before} where it is first used
  Under the line that cannot be read.
- `syntax.arguments`: {word} has {here} arguments here but {before} where it is first used
  Under the line that cannot be read.
- `syntax.end-of-line`: the end of the line
  What was found.
- `syntax.end-of-text`: the end of the text
  What was found.
- `syntax.indented-line`: an indented line
  What was found.
- `syntax.end-of-body`: the end of a body
  What was found.
- `syntax.something-else`: something else
  What was found.

## Lists

- `list.and`: {first} and {last}
  Joins the last of several things to the others.
