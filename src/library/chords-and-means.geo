# Chords and means
#
# Proportion where it meets circles and right angles, which only Euclid's plane has: two chords
# that cross, the tangent, the mean between two lengths, and the line that halves an angle. Euclid
# proves them with similar triangles; they are kept apart from Similar triangles, whose rules the
# affine plane has too.

needs parallels-and-proportion angles-in-a-circle similar-triangles

# ── propositions

# Two chords cross at p: the parts of one are to the parts of the other, the other way about
# (III.35).
? eq-ratio p a p c p d p b: concyclic a b c d, between a p b, between c p d, triangle a p c

# And two lines from p outside, cutting the circle (III.36).
? eq-ratio p a p c p d p b: concyclic a b c d, between p a b, between p c d, triangle p b d

# The perpendicular from the right angle (VI.8): b-d is the mean of a-d and d-c. Ruler and compass
# take square roots.
mean a b c d:
    right a b c
    right b d a
    between a d c

? eq-ratio a d d b d b d c: mean a b c d
? eq-ratio a d a b a b a c: mean a b c d

# The tangent from p, and a line from p cutting the circle (III.36): p-t is the mean of p-a and
# p-b.
? eq-ratio p a p t p t p b:
    circle o a b
    circle o a t
    right o t p
    between p a b
    triangle p a t
    triangle o a t
    # proof: hint
    ? eq-turn t p t a b t b a
    ? eq-turn t p t a b t b p

# The line halving the angle at a cuts b-c in the ratio of the sides (VI.3). The parallel to it
# through c meets b-a continued at e, and a-c-e is isosceles.
? eq-ratio b d d c a b a c:
    triangle a b c
    eq-turn a b a d a d a c
    between b d c
    # proof: hint
    ? fourth-proportional b d c a e
    ? eq-length a c a e
