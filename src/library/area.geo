# Area
#
# When do two figures take up the same room? Euclid never measures an area. He cuts figures into
# pieces and puts the pieces together again, and figures are equal when that can be done. Here the
# pieces are triangles: two have the same area when they are congruent; and triangles cut into equal
# pieces are equal. A sum is shown as a figure cut into its parts, never added up.
#
# All of this holds in the hyperbolic plane too, where a triangle's area is its defect: it is neutral
# geometry. What leans on the parallel postulate, triangles between the same parallels and a median
# halving a triangle, is on the next page (Triangles between parallels).

# ── equal area: an equivalence on triangles, whatever the order of their corners

# Triangle a-b-c has the same area as triangle d-e-f.
eq-area a b c a b c: -
eq-area d e f a b c: eq-area a b c d e f
eq-area a b c g h i: eq-area a b c d e f, eq-area d e f g h i

# The same triangle, its corners taken in another order.
eq-area b a c d e f: eq-area a b c d e f
eq-area b c a d e f: eq-area a b c d e f

# ── equal points may be exchanged

eq-area x b c d e f: eq-area a b c d e f, eq-point x a
eq-area a x c d e f: eq-area a b c d e f, eq-point x b
eq-area a b x d e f: eq-area a b c d e f, eq-point x c
eq-area a b c x e f: eq-area a b c d e f, eq-point x d
eq-area a b c d x f: eq-area a b c d e f, eq-point x e
eq-area a b c d e x: eq-area a b c d e f, eq-point x f

# A triangle with the area of a true triangle is a true triangle: its area is not nothing.
triangle d e f: triangle a b c, eq-area a b c d e f

# ── what has the same area

# Congruent triangles (Euclid's common notion 4: things that coincide are equal): two sides and the
# angle between them equal, which side-side-side and angle-side-angle (Angle) also give.
eq-area a b c d e f:
    eq-angle a b c d e f
    eq-length b a e d
    eq-length b c e f

# ── cutting a triangle from a corner

# Common notions 2 and 3, for areas: a point e between b and c cuts the triangle a-b-c into a-b-e and
# a-e-c. Triangles cut into equal pieces are equal; from equal triangles, equal pieces taken away leave
# equal pieces. The cut point apart from the ends, and a true triangle, are said for the engine's sake:
# without them these two rules make the book's checks six times slower (November 2026), though they
# derive nothing false.
eq-area a b c x y z:
    between b e c
    distinct b e
    distinct e c
    triangle a b c
    eq-area a b e x y w
    eq-area a e c x w z
    between y w z
eq-area a e c x w z:
    between b e c
    distinct b e
    distinct e c
    triangle a b c
    eq-area a b e x y w
    eq-area a b c x y z
    between y w z
