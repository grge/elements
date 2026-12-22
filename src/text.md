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
- `masthead.as-written`: the page as written
  Beside a module's title; also its card in the contents.
- `masthead.your-word`: your predicate
  Beside the title of a word the reader made.
- `masthead.delete`: delete
  Deletes the reader's own word.
- `masthead.settings`: settings
  Opens the settings.
- `masthead.settings-help`: Working settings: choices the design has not settled
  Over the settings button.

## Colour themes

- `theme.all`: Colour theme
  Names the row of theme dots, for a screen reader.
- `theme.byrne-blue`: Byrne blue
  Over its dot.
- `theme.vermilion`: Vermilion
  Over its dot.
- `theme.ochre`: Ochre
  Over its dot.
- `theme.vellum`: Vellum
  Over its dot.
- `theme.night`: Night
  Over its dot.
- `theme.verdigris`: Verdigris
  Over its dot.
- `theme.shuffle`: shuffle
  Turns changing the theme on and off.
- `theme.shuffle-help`: Change theme whenever something is opened from the contents
  Over the shuffle button.
- `theme.next`: {theme}: tap for the next theme
  Over the one dot a phone shows.
- `theme.next-label`: Colour theme {theme}; next theme
  The same dot, for a screen reader.

## Settings

- `settings.title`: Settings
  The heading of the settings.
- `settings.close`: close
  Closes the settings.
- `settings.note`: Choices still being settled. Remembered in this browser.
  Under the heading.
- `settings.marks`: Marks from elsewhere
  A setting's name.
- `settings.marks-help`: Equalities a page's lemmas don't speak of, though they hold of its figure: the area of a parallelogram's halves, on the parallelogram's page.
  Under that setting.
- `settings.marks-off`: off
  A choice of that setting.
- `settings.marks-faint`: faint
  A choice of that setting.
- `settings.plane`: Plane
  A setting's name.
- `settings.plane-help`: Read the page in the Euclidean plane, or in the hyperbolic plane, drawn in the Poincaré disk. In the disk, words that need lines' directions (turns, spreads) have no meaning, a parallel is a line that never meets, and a ✓ whose proof rests on more than the disk is known to have is grey. The affine plane has no lengths or angles; the projective plane has no order or parallels either.
  Under that setting.
- `settings.model`: Model
  A setting's name.
- `settings.model-help`: How the hyperbolic plane is shown: in the Poincaré disk, or in the half-plane above a line. One plane, drawn two ways, by a map that keeps circles circles and angles as they are. The figure is planned in the disk either way.
  Under that setting.
- `settings.model-disk`: disk
  A choice of that setting.
- `settings.model-half-plane`: half-plane
  A choice of that setting.

## Planes

- `plane.euclidean`: Euclidean
  The plane's name, in the settings and in sentences.
- `plane.hyperbolic`: hyperbolic
  The plane's name, in the settings and in sentences.
- `plane.affine`: affine
  The plane's name, in the settings and in sentences.
- `plane.projective`: projective
  The plane's name, in the settings and in sentences.

## Contents

- `contents.browse`: Browse by
  Names the three views, for a screen reader.
- `contents.pages`: pages
  The view by module.
- `contents.index`: index
  The view as a table of words.
- `contents.graph`: graph
  The view as a graph of words.
- `contents.chapters`: Chapters
  Names the row of modules, for a screen reader.
- `contents.page-help`: read it through: the figure follows the text
  On a module's card.
- `contents.page-about`: it owns no words of its own: its axioms are about {word}
  On the card of a module that defines no word.
- `contents.page-about-others`: it owns no words of its own: its axioms are about others
  The same, when no one word is its subject.
- `contents.yours`: Your predicates
  The reader's own words, after the book's.
- `contents.new`: + new predicate
  Makes a word of the reader's own.
- `contents.new-name`: Name of the new predicate
  Asks for the new word's name.
- `contents.new-comment`: What {word} means.
  The comment a new word starts with, for the reader to write over.

## Index

- `index.search`: search words
  In the search field.
- `index.search-label`: Search words
  Names the search field, for a screen reader.
- `index.count`: {shown} of {all}
  Beside the search field: how many words are shown.
- `index.clear`: clear filters
  Clears the search and every filter.
- `index.nothing`: No word matches.
  In the table, when the search finds nothing.
- `index.key-itself`: the plane knows it itself
  In the key above the table.
- `index.key-definition`: through its definition
  In the key above the table.
- `index.key-rules`: proved from its rules
  In the key above the table.
- `index.filter`: Filter by {column}
  Names a column's filter, for a screen reader.
- `index.all`: all
  A filter that leaves nothing out.
- `index.word`: Word
  A column.
- `index.word-help`: The word, with its arguments
  Over that column's heading.
- `index.page`: Page
  A column.
- `index.page-help`: The page that first defines it
  Over that column's heading.
- `index.defined`: Defined
  A column.
- `index.defined-help`: Defined: the book gives it a definition the engine may unfold. Open: only rules about it.
  Over that column's heading.
- `index.constructs`: Constructs
  A column.
- `index.constructs-help`: The planner reads it when placing points
  Over that column's heading.
- `index.draws`: Draws
  A column.
- `index.draws-help`: The figure draws ink for it
  Over that column's heading.
- `index.marks`: Marks
  A column.
- `index.marks-help`: Equalities shown on the figure: ticks, arcs, arrows, hatching, the square of a right angle
  Over that column's heading.
- `index.measured`: Measured
  A column.
- `index.measured-help`: Whether a claim of it can be checked against a figure’s positions
  Over that column's heading.
- `index.convention`: Convention
  A column.
- `index.convention-help`: Held by the checker’s convention that different names are different points
  Over that column's heading.
- `index.discovered`: Discovered
  A column.
- `index.discovered-help`: Structure the engine proves from the rules: the equality, equivalences, symmetries
  Over that column's heading.
- `index.is-defined`: defined
  In the Defined column.
- `index.is-open`: open
  In the Defined column.
- `index.itself`: itself
  In a column: the word does it itself.
- `index.via-definition`: via definition
  In a column: the words of its definition do it.
- `index.hypothesis-only`: hypothesis only
  In the Measured column's filter: only where it is given, not claimed.
- `index.as-hypothesis`: as a hypothesis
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
  In the Page column: a word the book uses and says nothing about.
- `index.unused`: unused
  In the Page column: a word nothing uses.

## Graph

- `graph.key-edges`: Each word points to the words its definition uses.
  In the key above the graph.
- `graph.key-open`: open: rests on nothing
  In the key above the graph.
- `graph.key-defined`: defined
  In the key above the graph.
- `graph.key-plane`: a word of the plane
  In the key above the graph.
- `graph.hint`: Arrows between pages show on hover. Hover a word to trace what it rests on
  In the key above the graph, before a swatch of that colour.
- `graph.hint-up`: and what rests on it
  Goes on from the hint, before a swatch of the other colour.
- `graph.unused`: Not used
  The lane of words nothing uses.
- `graph.no-clauses`: Without clauses
  The lane of words the book says nothing about.

## Editor

- `editor.placeholder`: circle a b c
  In the empty scratchpad.
- `editor.unknown-word`: nothing defines or uses {word}
  Over a word the library does not have.
- `editor.open`: {key}-click to open
  Under a word's signature, when the pointer rests on it.

## Figure

- `figure.empty`: nothing to draw yet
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
- `figure.not-drawn`: Not drawn: {word} (the figure has no reading for it).
  Under the figure: a word it cannot show.
- `figure.not-drawn-many`: Not drawn: {words} (the figure has no reading for them).
  Under the figure: words it cannot show.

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
- `notice.not-here`: Not here
  The tag of a notice: the page's module does not hold in this plane.
- `notice.not-here-fails`: This page does not hold in the {plane} plane: some of its axioms fail there. Its lemmas are checked without it.
  Beside it.
- `notice.not-here-meaningless`: This page does not hold in the {plane} plane: its words have no meaning there. Its lemmas are checked without it.
  Beside it.
- `notice.not-here-empty`: This page does not hold in the {plane} plane: nothing it says applies there. Its lemmas are checked without it.
  Beside it.
- `notice.not-here-needs`: This page does not hold in the {plane} plane: it rests on modules that do not. Its lemmas are checked without it.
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
- `locus.drop`: the perpendicular from {point} to {line}
  Where a point lies.
- `locus.perpendicular`: the perpendicular to {line} at {point}
  Where a point lies.
- `locus.through`: the circle through {points}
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

## Marks beside a line

- `mark.checking`: checking…
  A line not yet checked.
- `mark.uncheckable`: could not be checked: {error}
  An error while checking.
- `mark.follows`: follows
  ✓: proved.
- `mark.follows-apart`: follows, for figures whose points are all apart
  ✓: proved with different names taken as different points.
- `mark.follows-given`: {follows}, given its construction (line {line})
  ✓: proved, if a construction in its proof exists.
- `mark.other-modules`: ✓ in the Euclidean plane. Its proof rests on {modules}, which the {plane} plane is not known to have.
  A grey ✓, in another plane.
- `mark.other-proof`: ✓ in the Euclidean plane. Its proof is not one the {plane} plane can be read into.
  A grey ✓, in another plane.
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
