# Nine points
#
# The affine plane with three points to a line. The third point of a line is as much a midpoint of
# the other two as it can be, and then every triangle's medians are parallel.

needs parallel-lines

# d and e are the third points of two sides of a triangle.
parallel a d b e: triangle a b c, collinear b c d, collinear a c e, distinct b d, distinct c d, distinct a e, distinct c e
parallel d e a b: triangle a b c, collinear b c d, collinear a c e, distinct b d, distinct c d, distinct a e, distinct c e

# ── propositions

# All three medians are parallel.
? parallel a d c f: triangle a b c, collinear b c d, collinear a c e, collinear a b f
