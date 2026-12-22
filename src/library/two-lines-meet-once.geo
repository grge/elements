# Two lines meet once
#
# Two points fix a line, and two lines fix a point: at most one. It is the other half of
# incidence. It holds in every plane with lines but the sphere, where two great circles cross
# twice, at opposite points. Whether two lines meet at all is another matter: in the projective
# plane they always do, which is said by the plane's ruler (it always finds the point), not by a
# rule.

needs lines

# The lines a-x and c-x are two, so x is the only point on both.
eq-point x y: triangle a c x, collinear a x y, collinear c x y

# ── propositions

# Two different lines cross at one point.
? eq-point x y: triangle a b c, meet x a b c d, meet y a b c d

# A point on two sides of a triangle is the corner between them.
? eq-point a x: triangle a b c, collinear a b x, collinear a c x
