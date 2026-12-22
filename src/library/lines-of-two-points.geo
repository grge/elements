# Lines of two points
#
# The smallest affine plane has four points, and a line is any two of them. No three points are on
# one line, and any two lines that share no point are parallel.

needs one-parallel

triangle a b c: distinct a b, distinct b c, distinct a c
parallel a b c d: distinct a b, distinct a c, distinct a d, distinct b c, distinct b d, distinct c d

# ── propositions

# Every four points are a parallelogram, whichever way round.
? parallelogram a b c d: -
