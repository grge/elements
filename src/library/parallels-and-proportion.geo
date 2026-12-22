# Parallels and proportion
#
# Parallels cut every line that crosses them in one ratio. It is called after Thales, who is said
# to have measured a pyramid by it. In the affine plane only lengths along parallel lines compare,
# and this is what carries a ratio from one direction to another. It needs no angles, so it is
# kept apart from Similar triangles, which says much the same with them.

needs one-line parallelograms ratio

# d on a-b and e on a-c, with d-e parallel to b-c (VI.2): the sides are cut alike, and the small
# triangle is the whole one to scale. Euclid proves it from areas, by his fifth book's theory;
# that comparison of areas cannot be said here.
eq-ratio a d a b a e a c: triangle a b c, between a d b, between a e c, parallel d e b c
eq-ratio d e b c a d a b: triangle a b c, between a d b, between a e c, parallel d e b c

# And a line that cuts two sides alike is parallel to the third.
parallel d e b c: triangle a b c, between a d b, between a e c, eq-ratio a d a b a e a c

# The same with a between: two triangles tip to tip.
eq-ratio a d a b a e a c: triangle a b c, between d a b, between e a c, parallel d e b c
eq-ratio d e b c a d a b: triangle a b c, between d a b, between e a c, parallel d e b c

# ── propositions

? eq-ratio a d d b a e e c: triangle a b c, between a d b, between a e c, parallel d e b c

# Three parallels cut two lines in one ratio.
? eq-ratio d f f b e g g c:
    triangle a b c
    between a d f
    between d f b
    between a e g
    between e g c
    parallel d e b c
    parallel f g b c

# The midline is half the third side: as a-d is of a-b.
? eq-ratio d e b c a d a b: midline a b c d e

# The medians cut each other two to one: g-d is to g-a as half a side to the side.
? eq-ratio g d g a d b c b:
    triangle a b c
    midpoint d b c
    midpoint e a c
    between a g d
    between b g e
    # proof: for the reader
    ? parallel d e a b
    ? eq-ratio d e a b c d c b

# ── the arithmetic of proportion

# A finite line cut in three (VI.9): three equal steps a-x, x-y, y-z along another line, and
# parallels to z-b through x and y.
trisect a b x y z d e:
    triangle a b z
    double a x y
    double x y z
    between a y z
    between a d e
    between a e b
    parallel x d z b
    parallel y e z b

? eq-length a d d e: trisect a b x y z d e
? eq-length d e e b: trisect a b x y z d e

# The fourth proportional (VI.12): a-b is to b-c as a-d is to d-e. With it, lengths multiply and
# divide.
fourth-proportional a b c d e:
    triangle a b d
    between a b c
    between a d e
    parallel b d c e

? eq-ratio a b b c a d d e: fourth-proportional a b c d e

# The diagonals of a trapezium cut each other in the ratio of its parallel sides.
? eq-ratio m a m c a b d c: parallel a b d c, between a m c, between b m d, triangle a b c
