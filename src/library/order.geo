# Order
#
# When does a point lie between two others, and which side of a line is a point on? Order along a
# line is betweenness; order in the plane is the two sides a line divides it into. This is Hilbert's
# second group of axioms, with half of Pasch's axiom in System E's pieces (the rest is on the Pasch
# page, which owns no words), and all of it holds in the hyperbolic plane too.

# ── between

# b lies on the segment from a to c.
between c b a: between a b c
between a a b: -
between a b b: -

# The points of a segment lie on one line.
collinear a b c: between a b c
collinear a b c: between b c a
collinear a b c: between c a b

# Order on a line.
between a b d: between a b c, between a c d
between a c d: between a b d, between b c d

# The only point between a point and itself is that point.
eq-point a b: between a b a

# Order on a line, when the inner points differ.
between a b d: between a b c, between b c d, distinct b c
between a c d: between a b c, between b c d, distinct b c

# Past a point distinct from a, every point is distinct from a.
distinct a c: between a b c, distinct a b

# A point on the line through distinct points a and c, and between a and some point of that line,
# lies on it too.
? collinear a b d: between a b c, collinear a c d, distinct a c

# ── equal points may be exchanged

between x b c: between a b c, eq-point x a
between a x c: between a b c, eq-point x b
between a b x: between a b c, eq-point x c

# ── points off a line

# A point between b and d is not a corner a off the line b-d.
distinct a m: between b m d, triangle a b d

# From a corner a, a point d of one side and e of the other, neither of them a, make a triangle with
# a: the two lines through a are different lines.
triangle a d e: triangle a b c, between a d b, between a e c, distinct a d, distinct a e

# Where a-d crosses the line b-c at y, short of b, d is off the line a-b: a-d meets that line only at
# a, and b-c meets it only at b.
triangle a b d: triangle a b c, between a y d, distinct b y, collinear b y c

# ── sides of a line
#
# p and q are on the same side of the line a-b; p and q are on opposite sides of it. Either says that
# p and q are off the line. (System E's same-side, said with points: a line is two of its points.
# docs/foundations.md, *Sides: taking stock*.)
same-side q p a b: same-side p q a b
same-side p q b a: same-side p q a b
other-side q p a b: other-side p q a b
other-side p q b a: other-side p q a b

same-side x q a b: same-side p q a b, eq-point x p
same-side p q x b: same-side p q a b, eq-point x a
other-side x q a b: other-side p q a b, eq-point x p
other-side p q x b: other-side p q a b, eq-point x a

triangle a b p: same-side p q a b

# Points on one side of the line with a third are on one side with each other.
same-side p r a b: same-side p q a b, same-side q r a b

# Across the line from a point on one side is across it from every point on that side.
other-side p r a b: same-side p q a b, other-side q r a b

# A segment crossing the line, from a point off it, joins opposite sides (half of Pasch, in System E's
# pieces). It crosses short of q: a segment that only reaches the line ends on it.
other-side p q a b: between p x q, collinear a b x, triangle a b p, distinct x q

# x is inside the angle a-b-c: on a's side of b-c and on c's side of b-a.
inside x a b c:
    same-side x a b c
    same-side x c b a

# A point of the segment a-c, short of its ends, is inside the angle a-b-c of a triangle: the segment
# meets each arm's line only at its end (a segment from a point of a line to a point off it is on
# one side of the line, System E).
same-side x c b a: between a x c, triangle a b c, distinct a x
same-side x a b c: between a x c, triangle a b c, distinct x c
