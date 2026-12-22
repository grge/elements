# Parallelograms
#
# Slide a finite line without turning it and it sweeps out a parallelogram. In the affine plane,
# slides and half turns are all the movement there is, and this page is most of what they can do.

needs lines-go-on-for-ever exterior-angle parallels-and-angles

# ── sides, angles and diagonals

# Its diagonals cross: each has the other two corners on opposite sides.
? other-side b d a c: parallelogram a b c d

# Opposite sides are equal, and so are opposite angles (I.34).
? eq-length a b d c: parallelogram a b c d
? eq-angle a b c c d a: parallelogram a b c d

# The diagonals halve each other.
? midpoint m a c: parallelogram a b c d, meet m a c b d

# And a figure whose diagonals halve each other is a parallelogram.
? parallel a b c d: midpoint m a c, midpoint m b d, triangle a b c

# Equal and parallel sides make a parallelogram (I.33).
? parallel a d b c: parallel a b d c, eq-length a b d c, other-side b d a c, triangle a b c

# ── the midline

# d and e halve two sides of a triangle: d-e is parallel to the third.
midline a b c d e:
    triangle a b c
    midpoint d a b
    midpoint e a c

# Double d-e to f. The triangles a-e-d and c-e-f are equal, so c-f is equal and parallel to d-b.
? parallel d e b c:
    midline a b c d e
    # proof: hint
    ? double d e f
    ? eq-length a d c f
    ? parallel a d c f
    ? parallel d f b c

# The midpoints of the sides of any four-sided figure make a parallelogram (Varignon).
varignon a b c d p q r s:
    triangle a b c
    triangle a c d
    midpoint p a b
    midpoint q b c
    midpoint r c d
    midpoint s d a

? parallel p q s r:
    varignon a b c d p q r s
    # proof: hint
    ? parallel p q a c
    ? parallel s r a c

# ── the medians

# The medians a-d and b-e cross at g. Double c-g to p: g-d and g-e are midlines, so a-p-b-g is a
# parallelogram, and the line c-g goes through the middle of a-b: the third median.
? collinear c g f:
    triangle a b c
    midpoint d b c
    midpoint e a c
    midpoint f a b
    between a g d
    between b g e
    # proof: hint
    ? double c g p
    ? parallel g d b p
    ? parallel g e a p
    ? midpoint f g p
