# Isosceles triangles
#
# Two equal sides, two equal angles. From it come the constructions that halve: an angle, and a
# finite line.
#
# Euclid builds these on circles: his equilateral triangle (I.1) is where two circles meet. Here
# a circle would only be a name for equal distances, so everything is said in equal lengths, and
# the page needs no circles. That lets it hold in the affine plane too, where lengths compare only
# along one direction: there no triangle has two equal sides, so it says almost nothing.

needs congruent-triangles

# The angles at the base of an isosceles triangle are equal (I.5). Pappus's proof: the triangle
# and its mirror image a-c-b have two sides and the angle between them equal.
? eq-angle a b c a c b: eq-length a b a c

# A triangle with two equal angles has the sides opposite them equal (I.6).
? eq-length a b a c: eq-angle a b c a c b, triangle a b c

# A triangle with three equal sides has three equal angles.
? eq-angle a b c b c a: eq-length a b a c, eq-length b a b c

# ── halving

# Halving the angle a-b-c (I.9): e on the arm b-c as far from b as a is, and d as far from a as
# from e, as far as a and e are apart (the equilateral triangle on a-e).
bisect-angle a b c d:
    eq-length b a b e
    between b e c
    eq-length a e a d
    eq-length e a e d

? eq-angle a b d d b c: bisect-angle a b c d

# Two equilateral triangles on a-b, one on each side.
vesica a b c d:
    eq-length a b a c
    eq-length b a b c
    eq-length a b a d
    eq-length b a b d
    other-side c d a b

# Halving a-b (I.10): the line joining their tips cuts it at m.
bisect a b m:
    vesica a b c d
    between c m d
    between a m b

? midpoint m a b: bisect a b m

# ── the mirror

# q is p reflected in the line a-b: as far from a as p is, and as far from b.
reflect a b p q:
    eq-length a p a q
    eq-length b p b q
    distinct p q

? eq-angle p a b q a b: reflect a b p q
? eq-angle a p b a q b: reflect a b p q

# ── equal chords

# Points equally far from o: equal chords stand on equal angles at o, and equal angles on equal
# chords (III.26 to III.29, said of a circle about o).
? eq-angle a o b c o d: eq-length o a o b, eq-length o a o c, eq-length o a o d, eq-length a b c d
? eq-length a b c d: eq-length o a o b, eq-length o a o c, eq-length o a o d, eq-angle a o b c o d
