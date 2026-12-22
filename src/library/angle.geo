# Angle
#
# When are two angles equal? An angle is a corner and two arms, the corner named in the middle.
# Like lengths, angles are equal when a movement carries one onto the other; in the affine plane,
# when their arms are parallel, both pointing the same way or both the other.

needs sides-of-a-line

# ── equal angles: an equivalence

# The angle a-b-c is equal to the angle d-e-f.
eq-angle a b c a b c: defines-a-line a b, defines-a-line b c
eq-angle d e f a b c: eq-angle a b c d e f
eq-angle a b c g h i: eq-angle a b c d e f, eq-angle d e f g h i
eq-angle c b a d e f: eq-angle a b c d e f
eq-angle a b c c b a: defines-a-line a b, defines-a-line b c

# An angle is the same wherever along an arm its point is taken.
eq-angle a b c x b c: between b x a, distinct b x, defines-a-line b c

# ── supplements: two angles that make a straight line

# The angles a-b-c and d-e-f would make a straight line, put side by side.
supplementary d e f a b c: supplementary a b c d e f
supplementary c b a d e f: supplementary a b c d e f
supplementary a b c g h i: supplementary a b c d e f, eq-angle d e f g h i
eq-angle d e f g h i: supplementary a b c d e f, supplementary a b c g h i

# Continue an arm past the corner, and the angle beside is the supplement (I.13).
supplementary a b c c b d: between a b d, distinct a b, distinct b d, defines-a-line b c

# ── adding and taking away

# An arm b-x inside an angle cuts it in two. Equals added to equals are equal, and equals taken
# from equals leave equals (common notions 2 and 3).
eq-angle a b c d e f: inside x a b c, inside y d e f, eq-angle a b x d e y, eq-angle x b c y e f
eq-angle x b c y e f: inside x a b c, inside y d e f, eq-angle a b x d e y, eq-angle a b c d e f

# ── one arm for each angle

# On one side of a line, from one corner, equal angles have one arm (Hilbert's III.4).
collinear b c d: eq-angle a b c a b d, same-side c d a b

# And two angles that make a straight line, on opposite sides of their common arm, do lie along
# one (I.14).
collinear a b d: supplementary a b c c b d, other-side a d b c

# ── propositions

# Where two lines cross, the angles opposite each other are equal (I.15).
? eq-angle a e c b e d: between a e b, between c e d

# And if the angles opposite each other are equal, two of the arms in one line, so are the others.
? collinear c e d: between a e b, eq-angle a e c b e d, other-side c d a b
