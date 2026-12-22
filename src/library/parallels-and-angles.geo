# Parallels and angles
#
# With one parallel through a point, alternate angles are equal, and the angles of every triangle
# make a straight line.

needs angle one-parallel

# Parallels make equal alternate angles, and angles on one side that make a straight line (I.29).
# Euclid gets the second from the first by continuing a line; here that would need a point the
# figure may not have, so both are said.
eq-angle a e f d f e: parallel a e f d, other-side a d e f
supplementary a e f e f d: parallel a e f d, same-side a d e f

# ── propositions

# And equal corresponding angles.
? eq-angle a e f d f g: parallel a e f d, between e f g, same-side a d e f

# The angles of a triangle (I.32). Draw d-a-e parallel to b-c: the angles at b and c come to a,
# one on each side of the angle there, and the three make the straight line d-a-e.
angle-sum a b c d e:
    triangle a b c
    between d a e
    parallel d e b c
    other-side d c a b
    other-side e b a c

? eq-angle d a b a b c: angle-sum a b c d e
? eq-angle e a c a c b: angle-sum a b c d e

# The exterior angle, at c with b-c continued to f, is the two inside and opposite, put together:
# the parallel to a-b through c cuts it.
? eq-angle b a c a c g: triangle a b c, parallel a b c g, other-side b g a c
