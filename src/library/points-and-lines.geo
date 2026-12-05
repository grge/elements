# Points and lines
#
# When are two names the same point, when are two points different, and when do three points lie on
# one line? These are the words every other page is built on: incidence, in Hilbert's grouping. Three
# points not on a line are the corners of a triangle.
#
# The page opens with axioms, as Euclid's Book I opens with postulates and common notions. They are
# ordinary clauses. The engine recognises their structure (equality of points, the symmetries of
# collinear and triangle) and uses it to run them fast; see docs/architecture.md.

# ── equal points

# Two names for the same point.
eq-point a a: -
eq-point b a: eq-point a b
eq-point a c: eq-point a b, eq-point b c

# ── points on a line

# a, b and c lie on one line.
collinear b a c: collinear a b c
collinear a b c: collinear c a b
collinear a a b: -

# ── equal points may be exchanged

collinear x b c: collinear a b c, eq-point x a
collinear a x c: collinear a b c, eq-point x b
collinear a b x: collinear a b c, eq-point x c

# ── distinct points

# a and b are different points. Nothing is both equal and distinct: `false` marks a contradiction,
# and a lemma whose hypotheses lead to it holds vacuously.
distinct b a: distinct a b
distinct x b: distinct a b, eq-point x a
false: eq-point a b, distinct a b

# Two distinct points determine a line (Euclid's first postulate).
collinear a c d: collinear a b c, collinear a b d, distinct a b

# ── triangles

# a, b and c are the corners of a triangle: three points not on one line. Like distinct, it is said
# positively, and its meaning is what it rules out.
triangle b a c: triangle a b c
triangle a c b: triangle a b c
triangle x b c: triangle a b c, eq-point x a
false: triangle a b c, collinear a b c
distinct a b: triangle a b c

# A point off a line is off it however the line is named: c is off a-b, and d is on a-b, so c is off a-d.
triangle c a d: triangle c a b, collinear a b d, distinct a d
