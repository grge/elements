# Squaring
#
# To square a figure is to draw a square of its size. A triangle goes to a rectangle and a
# rectangle to a square, with ruler and compass only (Euclid's II.14, where his second book ends).
# The circle will not go: nobody can square it.

needs rectangles-and-squares triangles-between-parallels chords-and-means

# A triangle made a rectangle of its size (I.42, in a right angle): e halves b-c, and the
# rectangle on e-c reaches the parallel to b-c through a.
triangle-to-rectangle a b c e f g:
    triangle a b c
    midpoint e b c
    rectangle e c g f
    parallel b c f a

? eq-area f e c a b e: triangle-to-rectangle a b c e f g

# A rectangle a-b-c-d made a square (II.14): a-b continued by b-c to e, a-e halved at m, and the
# half circle on a-e cut at h by c-b continued. The square stands on b-h.
rectangle-to-square a b c d e m h:
    rectangle a b c d
    between a b e
    eq-length b e b c
    midpoint m a e
    circle m a h
    between c b h

# b-h is the mean of a-b and b-c: the square on it is the rectangle (by the squares of Sums of
# squares).
? right a h e: rectangle-to-square a b c d e m h
? eq-ratio a b b h b h b e:
    rectangle-to-square a b c d e m h
    # proof: for the reader
    ? right a h e
    ? right h b a
