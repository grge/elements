# Curved planes
#
# On the sphere and in the hyperbolic plane there is no such thing as the same shape in another
# size. A triangle's angles settle its sides, a small figure is nearly Euclid's and a large one is
# not, and no figure has four right angles. Of the planes here with right angles, only Euclid's is
# flat.

needs saccheri-quadrilateral area

# Triangles with equal angles are equal.
eq-length a b d e: eq-angle b a c e d f, eq-angle a b c d e f, eq-angle b c a e f d, triangle a b c

# No triangle's angles make a straight line. Laid beside the angle at a, the angles at b and c
# come short of the line d-a-e in the hyperbolic plane, and go past it on the sphere.
false: triangle a b c, between d a e, eq-angle d a b a b c, eq-angle e a c a c b, other-side d c a b, other-side e b a c, distinct a d, distinct a e

# There is no rectangle: four lines never meet two by two at right angles. (This stands in for the
# hyperbolic plane's own axiom, two different parallels through a point, which needs "there exists":
# expressiveness.md.)
false: right d a b, right a b c, right b c d, right c d a

# ── propositions

# So the angles at the top of Saccheri's quadrilateral are never right.
? false: saccheri a b c d, right a d c

# Triangles with equal angles have equal areas: in these planes the angles are what measures area.
? eq-area a b c d e f: eq-angle b a c e d f, eq-angle a b c d e f, eq-angle b c a e f d, triangle a b c

# Thales is wrong here: the angle in a half circle is never right. With b doubled about the centre
# to d, the triangle would be half a rectangle. (d is a hypothesis only because a proof that
# something is impossible cannot construct points yet: decisions.md, question 28.)
? false: right a b c, circle o a b, midpoint o a c, midpoint o b d

# Two lines have one common perpendicular at most: with two, they would make a rectangle.
? false: right a b c, right b c d, right x y z, right y z w, collinear a b x, collinear a b y, collinear c d z, collinear c d w
