# Between
#
# Which points make up the finite line from a to b? This is the part of order that is about one
# finite line, and it holds on the sphere too, where a finite line is the shorter arc of a great
# circle.

needs lines

# b lies on the finite line from a to c.
between c b a: between a b c
between a a b: -
between a b b: -

# The points of a finite line lie on one line.
collinear a b c: between a b c

# From a point to itself there is nothing between.
eq-point a b: between a b a

# A part of a part is a part; and what is left beyond it is in order too.
between a b d: between a b c, between a c d
between b c d: between a b c, between a c d

# ── propositions

? collinear a b d: between a b c, collinear a c d
? between a c d: between a b d, between b c d
