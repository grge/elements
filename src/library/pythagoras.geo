# Pythagoras
#
# The square on the longest side of a right triangle is the squares on the other two (Euclid
# I.47). Euclid's figure, the windmill: a line from the right angle, parallel to the sides of the
# great square, cuts it into two rectangles, and each is equal to the square on the side next to
# it. That is how these pages can say it: the square cut into parts equal to the two, not a sum.

needs rectangles-and-squares triangles-between-parallels

# The right angle is at a. The squares stand outside: a-b-f-g on a-b, with g-a running on along
# a-c, and c-b-d-e on c-b. l is on the line through a parallel to b-d.
windmill a b c f g d e l:
    triangle a b c
    square a b f g
    between g a c
    square c b d e
    parallel b d a l
    inside a f b c
    inside c a b d

# The triangles a-b-d and f-b-c are equal: two sides each a side of a square, and the angles at b
# both a right angle and the angle a-b-c.
? eq-area a b d f b c: windmill a b c f g d e l

# f-b-c is half the square on a-b.
? eq-area f b c f b a: square a b f g, between g a c

# So the halves of the square on a-b, and of the rectangle on b-d reaching the line a-l, are
# equal.
? eq-area a b f l b d: windmill a b c f g d e l
