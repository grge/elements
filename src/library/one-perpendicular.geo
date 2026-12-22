# One perpendicular
#
# From a point to a line there is only one perpendicular. On the sphere that fails: from the pole,
# every line to the equator is one. So this page, like The exterior angle, is for the planes whose
# lines go on for ever; and it is where a circle's chords and tangents are.

needs right-angles exterior-angle

# From p to a line, one foot.
eq-point m n: right p m a, right p n a, collinear a m n

# Right triangles with equal longest sides, and one pair of other sides equal, are equal.
eq-length b c e f: right a b c, right d e f, eq-length a c d f, eq-length a b d e

# Three points of a line are never equally far from one point: a line meets a circle twice at
# most.
triangle a b c: eq-length o a o b, eq-length o a o c, distinct a b, distinct b c, distinct a c

# ── propositions

# Points of a line equally far from p are equally far from the foot.
? eq-length m a m b: right p m a, collinear a m b, eq-length p a p b

# Lines perpendicular to one line are parallel.
? parallel a b c d: right a b c, right d c b, other-side a d b c
? parallel a b c d: right a b c, right d c b, same-side a d b c

# The perpendicular from the centre halves a chord (III.3).
? eq-length a m m b: circle o a b, collinear a m b, right o m a

# The two tangents from a point are equal, and the line to the centre halves the angle between
# them.
tangents o a b p:
    circle o a b
    right o a p
    right o b p

? eq-length p a p b: tangents o a b p
? eq-angle a p o b p o: tangents o a b p

# Equal chords are equally far from the centre (III.14).
? eq-length o m o n:
    circle o a b
    circle o a c
    circle o a d
    eq-length a b c d
    midpoint m a b
    midpoint n c d

# ── the circle inside a triangle

# A point on the line halving an angle is as far from one arm as from the other (the incircle's
# centre, IV.4).
? eq-length i e i f: eq-angle b a i i a c, right i e a, right i f a, between a e b, between a f c, triangle a b c

# The incentre i: the lines halving the angles at a and b meet there, and it is as far from all
# three sides (IV.4).
incentre a b c i d e f:
    triangle a b c
    inside i b a c
    eq-angle b a i i a c
    inside i a b c
    eq-angle a b i i b c
    between b d c
    right i d b
    between c e a
    right i e a
    between a f b
    right i f a

? eq-length i e i f: incentre a b c i d e f
? eq-length i d i f: incentre a b c i d e f

# And so the third angle is halved too.
? eq-angle a c i i c b: incentre a b c i d e f
