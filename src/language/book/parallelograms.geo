# Parallelograms
#
# Parallelograms, rectangles and squares, and the midline of a triangle: the first figures of Euclid's
# plane, proved with the parallel postulate.

# ══ Parallelograms ═══════════════════════════════════════════════════════════════════════════════

# A parallelogram a-b-c-d: opposite sides run the same way, and its diagonals a-c and b-d cross (which
# follows from the parallels, by an argument about sides the engine cannot make).
parallelogram a b c d:
    parallel a b d c
    parallel a d b c
    between a m c
    between b m d
    triangle a b c
    triangle c d a

# Opposite sides are equal (I.34): the diagonal a-c makes two triangles with equal alternate angles at
# both ends of a common side.
? eq-lines a b c d: parallelogram a b c d
? eq-lines a d b c: parallelogram a b c d

# And opposite angles.
? eq-angle a b c c d a: parallelogram a b c d

# Equal sides that run the same way make a parallelogram (I.33): the diagonal a-c makes two triangles
# with two sides and the angle between them equal, so the other alternate angles are equal too.
? parallel a d b c:
    parallel a b d c
    eq-lines a b d c
    between b m d
    collinear a m c
    triangle a b c
    triangle c d a

# The diagonals bisect each other: the triangles on a-b and c-d have equal alternate angles at both ends
# of equal sides. The parallelogram is written out, to name where its diagonals cross.
? midpoint m a c:
    parallel a b d c
    parallel a d b c
    between a m c
    between b m d
    triangle a b c
    triangle c d a
? midpoint m b d:
    parallel a b d c
    parallel a d b c
    between a m c
    between b m d
    triangle a b c
    triangle c d a

# ══ Rectangles and squares ═══════════════════════════════════════════════════════════════════════

# A rectangle a-b-c-d: a parallelogram with a right angle.
rectangle a b c d:
    parallelogram a b c d
    right d a b

# Its angles at a and b are equal, and opposite angles are equal, so all four are right angles. The
# angle at a is carried to b by alternate angles at a-b, which needs d-a extended past a to x on the
# far side of a-b from c (x-c crosses a-b at n): a fact about sides the engine cannot see, so it is
# said here.
? eq-angle d a b a b c: rectangle a b c d, between d a x, distinct a x, between x n c, collinear a n b

# Its diagonals are equal: the triangles d-a-b and c-b-a have two sides and the angle between them equal.
? eq-lines a c b d: rectangle a b c d, between d a x, distinct a x, between x n c, collinear a n b

# A square: a parallelogram with a right angle and two sides from a corner equal. Its sides are all
# equal (opposite sides of a parallelogram are). It is a rectangle, so its angles are right and its
# diagonals equal, with the same fact about sides.
square a b c d:
    parallelogram a b c d
    right a b c
    eq-lines a b b c

? eq-lines b c c d: square a b c d
? eq-lines c d d a: square a b c d

# ══ The midline ══════════════════════════════════════════════════════════════════════════════════

# The midline of a triangle a-b-c: d and e halve a-b and a-c, and d-e runs the way b-c does (that it
# is half as long waits for ratios, in Proportion).
midline a b c d e:
    triangle a b c
    midpoint d a b
    midpoint e a c

# The proof draws a point the figure does not have: d-e doubled to f. The triangles a-e-d and c-e-f
# are congruent about the vertical angles at e, so c-f is as long as a-d, and runs the way a-b does
# (the angles at a and c are alternate). So c-f is as long as d-b and runs the way it does, and
# d-b-c-f is a parallelogram (I.33): d-f, which is d-e, runs the way b-c does.
? parallel d e b c:
    midline a b c d e
    ? double d e f            # continue d-e past e by its own length, to f
    ? eq-angle a e d c e f    # vertical angles
    ? eq-lines a d c f        # side-angle-side
    ? eq-angle d a e f c e
    ? parallel a b c f        # alternate angles
    ? eq-lines d b c f
    ? parallel d f b c        # I.33
