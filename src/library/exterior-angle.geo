# The exterior angle
#
# Continue one side of a triangle, and the angle outside is greater than either of the two inside
# and opposite (Euclid's I.16). These pages have no greater and less, so it cannot be said; but
# two things follow from it that can, and they are taken here. Both fail on the sphere, as it
# does. No postulate about parallels is needed.

needs congruent-triangles parallel-lines

# Equal alternate angles make parallels (I.27): e-f crosses a-e and f-d, with a and d on opposite
# sides. So do angles on one side that make a straight line (the end of I.28).
parallel a e f d: eq-angle a e f d f e, other-side a d e f
parallel a e f d: supplementary a e f e f d, same-side a d e f

# Two angles and a side opposite one of them make triangles equal (I.26, the second half).
eq-length a b d e: eq-angle b a c e d f, eq-angle a b c d e f, eq-length b c e f, triangle a b c

# A parallel to a line stays on one side of it.
same-side c d a b: parallel a b c d, triangle a b c

# ── propositions

# Equal corresponding angles make parallels (I.28).
? parallel a e f d: eq-angle a e f d f g, between e f g, same-side a d e f

# The parallel to a-b through p (I.31): the angle a-b-p copied at p, on the other side of b-p.
parallel-through a b p q:
    triangle a b p
    copy-angle a b p q p b
    other-side a q b p

? parallel a b p q: parallel-through a b p q
