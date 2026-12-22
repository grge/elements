# Triangles between parallels
#
# Slide a triangle's tip along a line parallel to its base, and its area stays the same, however
# long and thin it grows. It is the most surprising thing about area in Euclid's plane, and the
# affine plane shares it: area there can be compared, though lengths in different directions
# cannot.

needs one-parallel area

# Triangles on one base, between the same parallels (I.37).
eq-area a b c a b d: parallel a b c d

# And equal triangles on one base, on one side of it, are between the same parallels (I.39).
parallel a b c d: eq-area a b c a b d, same-side c d a b, distinct c d

# A median halves a triangle (I.38, for bases side by side).
eq-area c a b c b d: midpoint b a d

# ── propositions

# A diagonal halves a parallelogram, and the other diagonal's halves are the same size (I.34).
? eq-area a b c c d a: parallelogram a b c d
? eq-area a b c a b d: parallelogram a b c d

# Parallelograms on one base between the same parallels (I.35).
? eq-area b c d b c f: parallelogram a b c d, parallelogram e b c f, collinear a d e

# The complements (I.43): through k on the diagonal a-c, the parallels to the sides cut a
# parallelogram in four, and the two pieces the diagonal misses are equal.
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

? eq-area e b f k g d: complements a b c d k e f g h

# A corner dropped (I.45's step): a four-sided figure a-b-c-d made a triangle a-b-e of its size,
# by sliding d along the parallel to the diagonal a-c.
drop-corner a b c d e:
    triangle a b c
    triangle a c d
    parallel a c d e
    between b c e

? eq-area a c e a c d: drop-corner a b c d e

# The three medians cut a triangle into equal parts about the point where they cross.
? eq-area g a b g b c: triangle a b c, midpoint e a c, between b g e
