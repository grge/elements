# Area
#
# When do two triangles take up the same room? Euclid never measures an area. He cuts figures into
# pieces and puts them together again, and figures made of equal pieces are equal.

needs congruent-triangles

# ── equal in area: an equivalence on triangles, the corners in any order

# The triangle a-b-c has the area of the triangle d-e-f.
eq-area a b c a b c: -
eq-area d e f a b c: eq-area a b c d e f
eq-area a b c g h i: eq-area a b c d e f, eq-area d e f g h i
eq-area b a c d e f: eq-area a b c d e f
eq-area b c a d e f: eq-area a b c d e f

# Only a triangle has the area of a triangle.
triangle d e f: triangle a b c, eq-area a b c d e f

# Congruent triangles are equal (common notion 4).
eq-area a b c d e f: eq-angle a b c d e f, eq-length b a e d, eq-length b c e f

# ── cutting

# e cuts the triangle a-b-c in two. Equals added to equals are equal, and equals taken from equals
# leave equals.
eq-area a b c x y z: between b e c, between y w z, eq-area a b e x y w, eq-area a e c x w z, distinct b e, distinct e c, triangle a b c
eq-area a e c x w z: between b e c, between y w z, eq-area a b e x y w, eq-area a b c x y z, distinct b e, distinct e c, triangle a b c

# ── propositions

? eq-area a b c d e f: eq-length a b d e, eq-length b c e f, eq-length a c d f
? eq-area a b c d e f: eq-angle a b c d e f, eq-angle b c a e f d, eq-length b c e f, triangle a b c

# Two finite lines that halve each other cut off equal triangles.
? eq-area m a c m b d: midpoint m a b, midpoint m c d
