# Four points on a circle
#
# Four points on one circle, said without its centre, and the heart of the circle's theory: a chord is
# seen at one angle from every point of the circle (III.21). Euclid gets there by halving the angle at
# the centre, which needs to know which side of the chord the centre lies on. Here the circle's angles
# are turns (Turns), directed, which need no sides.

# ── four points on one circle

# Four points on one circle: a, b, c and d are cyclic. Said without its centre, since the circles
# a proof finds (two corners and the feet of two altitudes, standing on one side) have none the figure
# names. A circle about a centre makes its points cyclic, in any order.
concyclic a b c d: eq-length o a o b, eq-length o a o c, eq-length o a o d
concyclic b a c d: concyclic a b c d
concyclic a c b d: concyclic a b c d
concyclic a b d c: concyclic a b c d

# Three points not on a line fix a circle: two that share them are one.
concyclic a b d e: concyclic a b c d, concyclic a b c e, triangle a b c

# Angles in the same segment (III.21), as turns: from any point of a circle, a chord a-b is seen at
# one turn. Directed, there is no "same segment": from the other arc the angle is the supplement, and
# the turn is the same. Euclid proves it from the angle at the centre (III.20), halving the angle there,
# which needs to know which side of the chord the centre lies. With turns that halving is not sound
# (twice a quarter turn and twice no turn are both no turn), and sides cannot be said. So here it is
# taken as an axiom of turns, as the full-angle method takes it: a theorem in Euclid, given here.
eq-turn c a c b d a d b: concyclic a b c d, distinct c a, distinct c b, distinct d a, distinct d b

# And its converse (III.21's, which Euclid leaves unsaid until III.22 and the circle through three
# points): where a chord is seen at one turn from two points off its line, the four are on a circle.
concyclic a b c d: eq-turn c a c b d a d b, triangle a b c, triangle a b d
