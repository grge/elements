# Congruent triangles
#
# Three equal parts, rightly chosen, make two triangles equal in everything. Euclid moves one
# triangle onto the other, which is what equal means here: a movement of the plane does it. So
# these are axioms, as they are for Hilbert, and they hold wherever movements do.

needs midpoints angle

# Two sides and the angle between them (I.4).
eq-length a c d f: eq-length b a e d, eq-length b c e f, eq-angle a b c d e f
eq-angle b a c e d f: eq-length b a e d, eq-length b c e f, eq-angle a b c d e f

# Three sides (I.8).
eq-angle a b c d e f: eq-length b a e d, eq-length b c e f, eq-length a c d f

# Two angles and the side between them (I.26). A true triangle: three points on a line have angles
# of nothing, which fix no lengths.
eq-length b a e d: eq-angle a b c d e f, eq-angle b c a e f d, eq-length b c e f, triangle a b c

# ── propositions

? eq-angle b c a e f d: eq-length b a e d, eq-length b c e f, eq-angle a b c d e f
? eq-length c a f d: eq-angle a b c d e f, eq-angle b c a e f d, eq-length b c e f, triangle a b c

# Copying an angle (I.23): the angle a-b-c copied to e, by its three lengths.
copy-angle a b c d e f:
    eq-length e d b a
    eq-length e f b c
    eq-length d f a c

? eq-angle a b c d e f: copy-angle a b c d e f

# Two finite lines that halve each other: the ends make equal and opposite sides.
? eq-length a c b d: midpoint m a b, midpoint m c d
? eq-angle c a b d b a: midpoint m a b, midpoint m c d
