# Right angles as turns
#
# A right angle is a quarter turn: the same turn either way round. Only Euclid's plane has both
# turns and right angles, so this is kept apart from Turns, which the affine plane has too.

needs right-angles turns

# A right angle is a quarter turn, and all quarter turns are alike.
eq-turn b a b c b c b a: right a b c
supplementary a b c a b c: triangle a b c, eq-turn b a b c b c b a
eq-turn b a b c e d e f: right a b c, right d e f

# ── propositions

# Lines perpendicular to one line are parallel, and no word is needed of sides.
? parallel a b c d: right a b c, right d c b
