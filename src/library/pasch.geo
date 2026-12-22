# Pasch
#
# What order says about segments and the sides of a line, beyond the order page: Pasch's axiom, in
# the pieces System E breaks it into, and the rest of E's side axioms. A line meets a triangle's side
# and so crosses it, or a segment stays on one side.
#
# This page owns no words: every rule here concludes a word of the order page (or of points and
# lines), from more than that word. So no lemma's words need it, and a search reaches it only when the
# modules its words need fall short (foundations.md, *Modules and strata: the spike*). Its rules
# conclude `between` and `triangle`, the commonest words of the book: on the order page, they would
# join nearly every search (*Sides: the first build*).

# ── a line has two sides

# A point with a side is off the line, whichever side.
triangle a b p: other-side p q a b

# A point off the line is on its own side.
same-side p p a b: triangle a b p

# Twice across is back on the first side. Nothing is on both sides.
same-side p r a b: other-side p q a b, other-side q r a b
false: same-side p q a b, other-side p q a b

# Any two points of the line name it.
same-side p q a c: same-side p q a b, collinear a b c, distinct a c
other-side p q a c: other-side p q a b, collinear a b c, distinct a c

# ── Pasch's axiom, in pieces

# A segment with both ends on one side stays on that side.
same-side p x a b: between p x q, same-side p q a b

# A segment from a point of the line to a point off it is on one side of the line.
same-side x q a b: between p x q, collinear a b p, triangle a b x

# Where the segment joining opposite sides meets the line, it crosses it.
between p x q: other-side p q a b, collinear a b x, collinear p x q

# A segment with one part across the line is across it as a whole.
other-side p q a b: between p x q, other-side p x a b
