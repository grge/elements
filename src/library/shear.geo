# Triangles between parallels
#
# Euclid's other ways for triangles to have the same area: on one base between the same parallels, and
# the halves a median cuts a triangle into. Both lean on the parallel postulate, and both fail in the
# hyperbolic plane, where a triangle's area is its defect: so they are a page of their own, after
# Area, which holds in both planes. The page owns no words: its rules are about Area's and Direction's,
# kept apart because they hold in fewer planes (docs/map.md, *The library and its order*).

# Triangles on one base between the same parallels (I.37): a-b-c and a-b-d, with c-d parallel to a-b.
eq-area a b c a b d: parallel a b c d

# A median halves a triangle (I.38, for bases side by side): with b the midpoint of a-d, the halves
# c-a-b and c-b-d of the triangle c-a-d have equal bases under one apex.
eq-area c a b c b d: between a b d, eq-length a b b d

# Euclid proves these two from parallelograms (I.35, I.36), by cutting and pasting pieces that depend on
# where the apexes fall: a split into cases the engine cannot make. So they are axioms here. Equal bases
# apart on one line (the rest of I.38) would need a third triangle, translated from one to the other,
# which the engine cannot make either.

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

# The complements (I.43, defined on Parallelograms) are equal, shown by their halves e-b-f and k-g-d. The diagonal halves the whole and
# both parallelograms about it; take the halves of those two from the halves of the whole, and the
# complements' halves are left (common notion 3).
? eq-area e b f k g d: complements a b c d k e f g h
