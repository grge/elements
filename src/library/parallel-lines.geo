# Parallel lines
#
# Two lines that never meet, or one line twice. This much is the same in every plane where lines
# can miss each other, even one with only four points. What differs is how many parallels a point
# has: see One parallel, and The hyperbolic plane.

needs lines

# The line a-b is parallel to the line c-d.
parallel a b a b: defines-a-line a b
parallel c d a b: parallel a b c d
parallel b a c d: parallel a b c d

# Any two points of a line name it.
parallel a b a c: collinear a b c, distinct a b, distinct a c
parallel a b c e: parallel a b c d, collinear c d e, distinct c d, distinct c e

# Parallels with a common point are one line; so a parallel to a-b through a point off it stays
# off it.
collinear a b c: parallel a b a c
triangle a b d: parallel a b c d, triangle a b c, distinct c d
triangle c d a: parallel a b c d, triangle a b c, distinct c d

# ── propositions

? collinear a b d: parallel a b c d, collinear a b c
? collinear c d e: parallel a b c d, parallel a b a c, collinear a b e
