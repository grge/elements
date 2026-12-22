# The parallel postulate
#
# From here on the plane is Euclid's. A hyperbolic book shares the pages before this one, and leaves
# this one out.

# Lines that run the same way as a third run the same way as each other (I.30). With the axioms of
# Direction this is Playfair's postulate: through a point, only one parallel to a line.
parallel a b e f: parallel a b c d, parallel c d e f

# Parallels make equal alternate angles (I.29), the converse of I.27. Euclid proves it from his fifth
# postulate by an argument about angles that together fall short of two right angles, a sum the engine
# cannot make; here it is taken with the postulate. The two lines must be two: a-e-f a true triangle
# (on one line, e-a and f-d would be the same line, and its angles at e and f 0 or straight).
eq-angle a e f d f e:
    parallel e a f d
    other-side a d e f
    triangle a e f
    distinct f d

# Playfair's form: through c, only one line runs the same way as a-b.
? collinear c d e: parallel a b c d, parallel a b c e

# ── corresponding angles, and angles on the same side
#
# Below, the line e-g crosses e-a at e and f-d at f, in the order e, f, g, and d is on the same side of
# it as a. The line d-f continued past f to x has x on the far side from d, and so from a.

# Parallels make equal corresponding angles (I.29): a-e-f and x-f-e are alternate, and x-f-e and d-f-g
# are vertical angles.
? eq-angle a e f d f g:
    parallel e a f d
    between e f g
    between d f x
    same-side a d e f
    triangle a e f
    distinct f d
    distinct f x
    distinct f g

# And the angles they make on the same side together make a straight line (I.29), supplements, so no
# sum is needed.
? supplementary a e f e f d:
    parallel e a f d
    between d f x
    same-side a d e f
    triangle a e f
    distinct f d
    distinct f x
