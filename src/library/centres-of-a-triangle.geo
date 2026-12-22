# The centres of a triangle
#
# Three lines rarely meet in one point. In a triangle they keep doing it.

needs rectangles-and-squares parallels-and-proportion angles-in-a-circle similar-triangles

# ── the circle through the corners

# o is as far from a as from b and from c (IV.5). The line from it to a side's midpoint is
# perpendicular to the side.
circumcentre o a b c:
    triangle a b c
    circle o a b
    circle o a c

? right o m b: circumcentre o a b c, midpoint m b c

# ── the altitudes

# d and e are the feet of the perpendiculars from a and b, crossing at h.
orthocentre a b c d e h:
    triangle a b c
    collinear b d c
    right a d b
    collinear a e c
    right b e a
    meet h a d b e

# c-h is perpendicular to a-b: the third altitude goes through the same point.
? right c f a: orthocentre a b c d e h, meet f c h a b

# ── Simson's line

# From a point p of the circle, the feet of the perpendiculars to the three sides are on one line.
? collinear d e f:
    concyclic a b c p
    triangle a b c
    collinear b c d
    right p d b
    collinear c a e
    right p e c
    collinear a b f
    right p f a

# ── the nine-point circle

# The midpoints d, e and f of the sides, and the foot k of an altitude, are on one circle. In the
# right triangles a-k-b and a-k-c, f and e are the middles of the longest sides, so as far from k
# as from a: k is a reflected in e-f.
? concyclic d e f k:
    triangle a b c
    midpoint d b c
    midpoint e c a
    midpoint f a b
    between b k c
    right a k b
    # proof: hint
    ? eq-length f a f k
    ? right a k c
    ? eq-length e a e k
    ? parallel d e a b
    ? parallel d f a c
    ? eq-turn k e k f a f a e
    ? eq-turn d e d f a f a e
