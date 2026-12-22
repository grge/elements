# Length
#
# When are two finite lines equally long? When a movement of the plane carries one onto the other.
# In the Euclidean plane, the hyperbolic plane and on the sphere a movement can slide, turn and
# reflect. The affine plane's movements are slides and half turns, so there only lengths along
# parallel lines can be compared.

needs between

# ── equally long: an equivalence on pairs of points

# a-b is as long as c-d.
eq-length a b b a: -
eq-length c d a b: eq-length a b c d
eq-length a b e f: eq-length a b c d, eq-length c d e f
eq-length b a c d: eq-length a b c d

# A point is as long as any other point, and as nothing else.
eq-length a b c c: eq-point a b
eq-point a b: eq-length a b c c
distinct a b: eq-length a b c d, distinct c d

# ── along a line

# Equals added to equals are equal (common notion 2), and equals taken from equals leave equals
# (common notion 3).
eq-length a c d f: between a b c, between d e f, eq-length a b d e, eq-length b c e f
eq-length b c e f: between a b c, between d e f, eq-length a b d e, eq-length a c d f

# From a, one point of a finite line is at each distance; and one beyond it (Euclid I.3 cuts it
# off).
eq-point x y: between a x b, between a y b, eq-length a x a y, distinct a b
eq-point x y: between a b x, between a b y, eq-length a x a y, distinct a b

# ── propositions

# Two finite lines with a piece taken from the same end of each.
? eq-length a l b g: between d a l, between d b g, eq-length d a d b, eq-length d l d g

# A part as long as the whole is the whole.
? eq-point b c: between a b c, eq-length a b a c
