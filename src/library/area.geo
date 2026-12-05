# Area
#
# When do two figures take up the same room? Euclid never measures an area. He cuts figures into
# pieces and puts the pieces together again, and figures are equal when that can be done. Here the
# pieces are triangles: two have the same area when they are congruent, when they stand on one base
# between the same parallels, or when a median cuts them from one triangle; and triangles cut into
# equal pieces are equal. A parallelogram is compared by its halves, the triangles a diagonal cuts it
# into. A sum is shown as a figure cut into its parts, never added up.
#
# Everything here leans on the parallel postulate, through the parallels the shear slides along: this
# is Euclid's plane, not the hyperbolic one.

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
    eq-lines b a e d
    eq-lines b c e f

# Triangles on one base between the same parallels (I.37): a-b-c and a-b-d, with c-d parallel to a-b.
eq-area a b c a b d: parallel a b c d

# A median halves a triangle (I.38, for bases side by side): with b the midpoint of a-d, the halves
# c-a-b and c-b-d of the triangle c-a-d have equal bases under one apex.
eq-area c a b c b d: between a b d, eq-lines a b b d

# Euclid proves these two from parallelograms (I.35, I.36), by cutting and pasting pieces that depend on
# where the apexes fall: a split into cases the engine cannot make. So they are axioms here. Equal bases
# apart on one line (the rest of I.38) would need a third triangle, translated from one to the other,
# which the engine cannot make either.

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

# ══ Parallelograms and triangles ═════════════════════════════════════════════════════════════════

# A diagonal cuts a parallelogram into two equal triangles (I.34): their sides are equal.
? eq-area a b c c d a: parallelogram a b c d

# The other diagonal's halves are the same size: a-b-c and a-b-d stand on a-b between the parallels a-b
# and d-c. So all four halves are equal.
? eq-area a b c a b d: parallelogram a b c d

# Parallelograms on one base between the same parallels are equal (I.35): a-b-c-d and e-b-c-f on b-c,
# with a, d, e and f on one line. Their halves on b-c stand between the same parallels.
? eq-area b c d b c f: parallelogram a b c d, parallelogram e b c f, collinear a d e, distinct a e

# A parallelogram is double a triangle on its base between the same parallels (I.41): e-b-c, with e on
# the line a-d, is half of a-b-c-d.
? eq-area a b c e b c: parallelogram a b c d, collinear a d e, distinct a e

# The two halves a median cuts a triangle into: a-b-m and a-m-c, with m halving b-c.
? eq-area a b m a m c: midpoint m b c, triangle a b c

# The complements (I.43): through a point k on the diagonal a-c of a parallelogram a-b-c-d, the
# parallels to its sides cut it into two parallelograms about the diagonal and two complements,
# e-b-f-k and h-k-g-d. The line e-k-g runs the way a-d does, from a-b to d-c, and h-k-f the way a-b
# does, from a-d to b-c.
complements a b c d k e f g h:
    parallelogram a b c d
    between a k c
    between a e b
    between d g c
    between e k g
    parallel e g a d
    between a h d
    between b f c
    between h k f
    parallel h f a b

# The complements are equal, shown by their halves e-b-f and k-g-d. The diagonal halves the whole and
# both parallelograms about it; take the halves of those two from the halves of the whole, and the
# complements' halves are left (common notion 3).
? eq-area e b f k g d: complements a b c d k e f g h
