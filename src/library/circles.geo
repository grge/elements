# Circles
#
# A circle is the points at one distance from a centre (Euclid's third postulate). What can be
# built with nothing but circles and lines between points: Euclid's first three propositions.

needs length points-on-a-circle

# The circle about o through a passes through b.
circle o a b: eq-length o a o b

# Four points on a circle about a centre are on one circle.
concyclic a b c d: circle o a b, circle o a c, circle o a d

# ── propositions

? circle o b c: circle o a b, circle o a c

# The equilateral triangle on a-b (I.1): where the circle about a through b meets the circle about
# b through a.
equilateral a b c:
    circle a b c
    circle b a c

? eq-length a b b c: equilateral a b c
? eq-length a c b c: equilateral a b c
? equilateral b c a: equilateral a b c

# From a, a finite line as long as b-c, with a compass that closes when lifted (I.2): the
# equilateral triangle a-b-d, d-b continued to g on the circle about b through c, d-a continued to
# l on the circle about d through g.
transfer a b c l:
    equilateral a b d
    between d b g
    circle b c g
    between d a l
    circle d g l

? eq-length a l b c: transfer a b c l

# Cutting from a-d a piece a-e as long as b-c (I.3).
cut a b c d e:
    transfer a b c l
    circle a l e
    between a e d

? eq-length a e b c: cut a b c d e
