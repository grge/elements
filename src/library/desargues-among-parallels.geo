# Desargues among parallels
#
# The same two triangles, with their sides parallel instead of crossing. If each corner slides the
# same way to its partner, or all run out from one point, two pairs of parallel sides make the
# third pair parallel. It is why slides and enlargements can be drawn at all.

needs one-parallel

# Slid: a, b and c go to d, e and f along parallels.
parallel a c d f: parallel a b d e, parallel b c e f, parallel a d b e, parallel b e c f, triangle a b c, triangle a b d, triangle b c e, distinct d f

# Grown: they go along lines from o.
parallel a c d f: parallel a b d e, parallel b c e f, collinear o a d, collinear o b e, collinear o c f, triangle o a b, triangle o b c, triangle a b c, distinct o d, distinct o e, distinct o f, distinct d f

# ── propositions

# Two parallelograms on one side make a third.
? parallelogram a c f d: parallelogram a b e d, parallelogram b c f e, triangle a b c, triangle a c d
