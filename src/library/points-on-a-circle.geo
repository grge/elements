# Points on a circle
#
# Four points on one circle, with no centre named. In the inversive plane this is the only word
# there is, and a line is a circle like any other, through the point at infinity. The other planes
# borrow that: four points on a line count as on a circle here.

needs points

# a, b, c and d are on one circle.
concyclic b a c d: concyclic a b c d
concyclic a c b d: concyclic a b c d
concyclic a b d c: concyclic a b c d

# Three different points fix a circle.
concyclic a b d e: concyclic a b c d, concyclic a b c e, distinct a b, distinct b c, distinct a c

# d is off the circle a-b-c; and so is each of the four off the circle of the others.
off-circle b a c d: off-circle a b c d
off-circle b c d a: off-circle a b c d
false: off-circle a b c d, concyclic a b c d
distinct a b: off-circle a b c d
off-circle a b e d: off-circle a b c d, concyclic a b c e, distinct a e, distinct b e

# ── propositions

# Any three points of a circle name it.
? concyclic c d e f: concyclic a b c d, concyclic a b c e, concyclic a b c f

# Two different circles through a and b meet nowhere else.
? off-circle a b d x: off-circle a b c d, concyclic a b c x
