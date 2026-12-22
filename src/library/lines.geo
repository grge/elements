# Lines
#
# Two points that define a line fix it. That is Euclid's first postulate, and all a line is here:
# which points lie on it.

needs points

# ── two points that define a line

# a and b define a line: they are different points, and one line only passes through both. In most
# planes any two different points do (that is the module one-line). On the sphere, two opposite
# points are different, but every line through one passes through the other.
defines-a-line b a: defines-a-line a b
distinct a b: defines-a-line a b

# ── points on a line

# a, b and c lie on one line.
collinear b a c: collinear a b c
collinear a b c: collinear c a b
collinear a a b: -

# Two points that define a line fix it.
collinear a c d: collinear a b c, collinear a b d, defines-a-line a b

# ── points off a line

# a, b and c are the corners of a triangle: they are not on one line.
triangle b a c: triangle a b c
triangle a c b: triangle a b c
false: triangle a b c, collinear a b c
defines-a-line a b: triangle a b c

# c is off the line a-b however the line is named, so off a-d too, with d on it.
triangle c a d: triangle c a b, collinear a b d, defines-a-line a d

# A point off a line is none of its points (nor, on the sphere, opposite one).
defines-a-line c d: triangle a b c, collinear a b d

# ── propositions

# Any two points of a line name it.
? collinear c d e: collinear a b c, collinear a b d, collinear a b e

# Points on two sides of a triangle make a triangle with the corner between them.
? triangle a d e: triangle a b c, collinear a b d, collinear a c e

# ── where lines cross

# x is on both lines, a-b and c-d.
meet x a b c d:
    collinear a b x
    collinear c d x

# ── four points

# No three of a, b, c and d are on one line.
four-points a b c d:
    triangle a b c
    triangle a b d
    triangle a c d
    triangle b c d

? four-points b c d a: four-points a b c d
? four-points b a c d: four-points a b c d
