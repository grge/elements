# Parallelograms
#
# Parallelograms, rectangles and squares, and the midline of a triangle: the first figures of Euclid's
# plane, proved with the parallel postulate.

# ══ Parallelograms ═══════════════════════════════════════════════════════════════════════════════

# A parallelogram a-b-c-d: opposite sides run the same way, and each diagonal has the other two corners
# on opposite sides of it, so that a-b-c-d goes round (which follows from the parallels, by an argument
# about sides the engine cannot make).
parallelogram a b c d:
    parallel a b d c
    parallel a d b c
    other-side b d a c
    other-side a c b d

# Opposite sides are equal (I.34): the diagonal a-c makes two triangles with equal alternate angles at
# both ends of a common side.
? eq-length a b c d: parallelogram a b c d
? eq-length a d b c: parallelogram a b c d

# And opposite angles.
? eq-angle a b c c d a: parallelogram a b c d

# Equal sides that run the same way make a parallelogram (I.33): the diagonal a-c makes two triangles
# with two sides and the angle between them equal, so the other alternate angles are equal too.
? parallel a d b c:
    parallel a b d c
    eq-length a b d c
    other-side b d a c

# The diagonals bisect each other: they cross, since each joins two corners on opposite sides of the
# other (Pasch), and the triangles on a-b and c-d have equal alternate angles at both ends of equal
# sides.
? midpoint m a c: parallelogram a b c d, collinear a m c, collinear b m d
? midpoint m b d: parallelogram a b c d, collinear a m c, collinear b m d

# ══ Rectangles and squares ═══════════════════════════════════════════════════════════════════════

# A rectangle a-b-c-d: a parallelogram with a right angle.
rectangle a b c d:
    parallelogram a b c d
    right d a b

# Its angles at a and b are equal, and opposite angles are equal, so all four are right angles. The
# angle at a is carried to b by alternate angles at a-b. The right angle at a gives d-a extended past
# a; that point is across a-b from d, and d is on c's side, since d-c runs the way a-b does.
? eq-angle d a b a b c: rectangle a b c d

# Its diagonals are equal: the triangles d-a-b and c-b-a have two sides and the angle between them equal.
? eq-length a c b d: rectangle a b c d

# A square: a parallelogram with a right angle and two sides from a corner equal. Its sides are all
# equal (opposite sides of a parallelogram are). It is a rectangle, so its angles are right and its
# diagonals equal.
square a b c d:
    parallelogram a b c d
    right a b c
    eq-length a b b c

? eq-length b c c d: square a b c d
? eq-length c d d a: square a b c d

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
    # proof: for the reader
    ? double d e f            # continue d-e past e by its own length, to f
    ? eq-angle a e d c e f    # vertical angles
    ? eq-length a d c f        # side-angle-side
    ? eq-angle d a e f c e
    ? parallel a b c f        # alternate angles
    ? eq-length d b c f
    ? parallel d f b c        # I.33

# The complements (I.43): through a point k on the diagonal a-c of a parallelogram a-b-c-d, the
# parallels to its sides cut it into two parallelograms about the diagonal and two complements,
# e-b-f-k and h-k-g-d. The line e-k-g runs the way a-d does, from a-b to d-c, and h-k-f the way a-b
# does, from a-d to b-c.
complements a b c d k e f g h:
    parallelogram a b c d
    between a k c
    between a e b
    between d g c
    between e k g
    parallel e g a d
    between a h d
    between b f c
    between h k f
    parallel h f a b
