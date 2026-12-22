# Right angles
#
# An angle equal to the one beside it. The affine plane has none: no slide or half turn carries a
# line onto one across it.

needs circles isosceles-triangles

# The angle a-b-c is right: it is its own supplement.
right a b c:
    distinct a b
    distinct b c
    supplementary a b c a b c

# All right angles are equal (Euclid's fourth postulate).
eq-angle a b c d e f: right a b c, right d e f

# A right angle's arms are two lines.
triangle a b c: right a b c

# It belongs to the two lines, not to the arms: run an arm the other way and it is right still.
supplementary x b c x b c: right a b c, collinear a b x, defines-a-line b x

# At a point of a line there is one perpendicular to it.
collinear p a q: right p a b, right q a b

# ── propositions

? right c b a: right a b c
? right a b c: right d e f, eq-angle a b c d e f

# Euclid's definition: a line standing on another, with the angles on both sides equal.
? right a b c: between a b d, eq-angle a b c c b d
? eq-angle a b c c b d: right a b c, between a b d

# ── perpendiculars

# The perpendicular at c to a-c (I.11): a-c doubled to e, and an equilateral triangle on a-e.
perpendicular a c d:
    double a c e
    equilateral a e d

? right a c d: perpendicular a c d

# The perpendicular from p to the line e-f (I.12): e and f on a circle about p, and m halfway
# between.
drop-perpendicular p e f m:
    circle p e f
    midpoint m e f
    distinct p m

? right p m e: drop-perpendicular p e f m

# The line from the centre to a chord's midpoint is perpendicular to it (III.3).
? right o m a: circle o a b, midpoint m a b

# Every point on the perpendicular at the midpoint is as far from one end as from the other.
? eq-length p a p b: right p m a, midpoint m a b

# So the perpendiculars at the midpoints of two sides of a triangle meet as far from one corner as
# from the others: at the centre of the circle through all three (IV.5). In the hyperbolic plane
# they need not meet.
? circle o b c: triangle a b c, midpoint d a b, right o d a, midpoint e a c, right o e a

# The mirror halves the line between a point and its image, at right angles.
? midpoint m p q: reflect a b p q, between a m b, between p m q
? right a m p: reflect a b p q, between a m b, between p m q

# ── a tangent

# The tangent from p (III.17): the circle about o through p meets the perpendicular to o-p at e in
# f; and o-f meets the circle at b.
tangent-from o e p b f:
    circle o e b
    circle o p f
    between o e p
    right o e f
    between o b f

? right o b p: tangent-from o e p b f
