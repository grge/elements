# The diagonal triangle
#
# The three diagonal points of four points are not on one line. It looks too plain to say; but in
# planes whose arithmetic has one and one make nothing (The diagonal line) it is false.

needs four-points

triangle p q r: quadrangle a b c d p q r

# ── propositions

# So the line through two of them cuts the other two sides in two different points.
? triangle p q r: four-points a b c d, meet p a b c d, meet q a c b d, meet r b c a d
