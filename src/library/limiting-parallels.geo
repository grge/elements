# Limiting parallels
#
# In the hyperbolic plane many lines through a point miss a given line. Two of them are special:
# the last to miss it on each side, which come closer to it for ever and never arrive. Gauss,
# Bolyai and Lobachevsky each built the new geometry on them.

needs one-line right-angles parallel-lines

# The ray from a through b and the ray from c through d run together at infinity.
limiting a b a b: distinct a b
limiting c d a b: limiting a b c d
limiting a b e f: limiting a b c d, limiting c d e f
distinct a b: limiting a b c d

# A ray is the same from any of its points, and through any.
limiting a x c d: limiting a b c d, between a x b, distinct a x
limiting a x c d: limiting a b c d, between a b x
limiting x b c d: limiting a b c d, between a x b, distinct x b
limiting x b c d: limiting a b c d, between x a b

# The lines never meet.
parallel a b c d: limiting a b c d

# A line runs two ways, to two different ends.
false: limiting a b c d, limiting a b d c

# From one point, one ray runs each way to infinity.
collinear a b c: limiting a b a c

# ── the triangle with a corner at infinity

# a-c, with the rays from a and c running together, is a triangle that needs two things to fix it,
# not three: a side and an angle, or both its angles.
eq-angle a c d p r s: limiting a b c d, limiting p q r s, eq-length a c p r, eq-angle b a c q p r, triangle a b c, triangle p q r
eq-length a c p r: limiting a b c d, limiting p q r s, eq-angle b a c q p r, eq-angle a c d p r s, triangle a b c, triangle p q r

# ── propositions

# The angle of parallelism depends only on the distance: p-m and q-n equal perpendiculars to two
# lines, and the limiting parallels from p and q.
? eq-angle m p u n q v: right p m a, right q n b, limiting p u m a, limiting q v n b, eq-length p m q n

# And the distance only on the angle: an angle in this plane is a length.
? eq-length p m q n: right p m a, right q n b, limiting p u m a, limiting q v n b, eq-angle m p u n q v

# The two limiting parallels through p make equal angles with the perpendicular.
? eq-angle m p u m p v: right p m a, between a m b, limiting p u m a, limiting p v m b

# ── horocycles

# A circle whose centre has gone to infinity: a and c are on one horocycle, about the end their
# rays share, when the rays make equal angles with a-c.
horocycle a b c d:
    limiting a b c d
    triangle a b c
    eq-angle b a c d c a

# Two points on it with c, about one end, are on it with each other.
eq-angle b a e f e a: horocycle a b c d, horocycle c d e f, triangle a b e, triangle a e f, distinct a e

# ── propositions about them

? horocycle a b e f: horocycle a b c d, horocycle c d e f, triangle a b e, triangle a e f

# The line from the midpoint of a chord to the centre at infinity is perpendicular to the chord,
# as in a circle.
? right n m a: horocycle a b c d, midpoint m a c, limiting m n a b
