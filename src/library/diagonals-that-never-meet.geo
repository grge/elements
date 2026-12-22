# Diagonals that never meet
#
# In an affine plane whose arithmetic has one and one make nothing, with four points or sixteen,
# the two diagonals of a parallelogram are parallel. There are no midpoints: halving would be
# dividing by nothing.

needs one-parallel

parallel a c b d: parallelogram a b c d

# ── propositions

# So the four corners, taken in any order, are a parallelogram.
? parallelogram a c b d: parallelogram a b c d
