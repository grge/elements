# Rectangles and squares
#
# Four right angles: what no other plane has. In the hyperbolic plane a four-sided figure's angles
# come to less than four right angles, and on the sphere to more.

needs one-line lines-go-on-for-ever saccheri-quadrilateral exterior-angle parallels-and-angles

# A rectangle is a parallelogram with a right angle.
rectangle a b c d:
    parallelogram a b c d
    right d a b

? right a b c: rectangle a b c d
? right b c d: rectangle a b c d

# Its diagonals are equal.
? eq-length a c b d: rectangle a b c d

# Two equal perpendiculars on one base (Saccheri's quadrilateral) make a rectangle.
? parallel a b d c: saccheri a b c d
? right a d c: saccheri a b c d

# A square is a rectangle with the two sides from its right-angled corner equal.
square a b c d:
    rectangle a b c d
    eq-length d a a b

? eq-length a b b c: square a b c d
? eq-length c d d a: square a b c d

# Its diagonals cross at right angles.
? right a m b: square a b c d, meet m a c b d

# The middle of a right triangle's longest side is as far from the right angle as from the ends.
# Double b-o to d: a-b-c-d is a rectangle, and its diagonals are equal.
? eq-length o a o b:
    right a b c
    midpoint o a c
    # proof: hint
    ? double b o d
    ? eq-length a b c d
    ? eq-length a d b c
    ? parallelogram a b c d
    ? right b c d
    ? eq-length a c b d
