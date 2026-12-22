# Ratio
#
# Euclid's sixth book, with the theory of proportion of his fifth behind it: a-b is to c-d as e-f is
# to g-h. Equal ratios are an equivalence on pairs of segments, and more: a ratio is a difference of
# lengths' logarithms, as a turn is a difference of lines' directions, and the engine recognises it
# from the rules below as it recognised turns (logic/structure.ts), so ratios are multiplied and divided
# by the same solver. The bridge from direction to ratio is the intercept theorem (VI.2), taken here as
# an axiom, as Euclid's proof of it needs areas compared by his fifth book; and similar triangles are
# said by turns, which, as in a circle, need no sides.

# ── equal ratios: an equivalence on pairs of segments

# a-b is to c-d as e-f is to g-h.
eq-ratio a b c d a b c d: -
eq-ratio e f g h a b c d: eq-ratio a b c d e f g h
eq-ratio a b c d i j k l: eq-ratio a b c d e f g h, eq-ratio e f g h i j k l

# A segment read backwards is the same segment.
eq-ratio b a c d e f g h: eq-ratio a b c d e f g h
eq-ratio a b d c e f g h: eq-ratio a b c d e f g h

# ── equal points may be exchanged

eq-ratio x b c d e f g h: eq-ratio a b c d e f g h, eq-point x a
eq-ratio a x c d e f g h: eq-ratio a b c d e f g h, eq-point x b
eq-ratio a b x d e f g h: eq-ratio a b c d e f g h, eq-point x c
eq-ratio a b c x e f g h: eq-ratio a b c d e f g h, eq-point x d
eq-ratio a b c d x f g h: eq-ratio a b c d e f g h, eq-point x e
eq-ratio a b c d e x g h: eq-ratio a b c d e f g h, eq-point x f
eq-ratio a b c d e f x h: eq-ratio a b c d e f g h, eq-point x g
eq-ratio a b c d e f g x: eq-ratio a b c d e f g h, eq-point x h

# ── ratios of lengths

# Alternando (V.16): if a-b is to c-d as e-f is to g-h, then a-b is to e-f as c-d is to g-h.
eq-ratio a b e f c d g h: eq-ratio a b c d e f g h

# A segment as long as another may stand for it.
eq-ratio i j c d e f g h: eq-ratio a b c d e f g h, eq-length a b i j

# Equal segments are in the ratio of any segment to itself; and segments in that ratio are equal.
eq-ratio a b c d a b a b: eq-length a b c d, distinct a b, distinct c d
eq-length a b c d: eq-ratio a b c d a b a b, distinct a b, distinct c d

# ── ratios of sums, along lines

# Componendo (V.18) and dividendo (V.17), the sums and differences along lines: a-b-c in a row and
# d-e-f in a row, a-b is to b-c as d-e is to e-f exactly when a-c is to b-c as d-f is to e-f. A ratio
# of a sum in general cannot be said (it is no difference of logarithms); along a line, its parts named,
# it can.
eq-ratio a c b c d f e f: between a b c, between d e f, eq-ratio a b b c d e e f
eq-ratio a b b c d e e f: between a b c, between d e f, eq-ratio a c b c d f e f

# ── the intercept theorem

# A line parallel to one side of a triangle cuts the other two in one ratio (VI.2): d on a-b, e on a-c,
# d-e parallel to b-c. Said in four forms, so that no ratio of a sum is needed: the near parts to the
# wholes, the near parts to the far, the far parts to the wholes, and the parallel side to the third
# side as the near parts to the wholes (the triangle cut off is like the whole, VI.4).
eq-ratio a d a b a e a c: triangle a b c, between a d b, between a e c, parallel d e b c
eq-ratio a d d b a e e c: triangle a b c, between a d b, between a e c, parallel d e b c
eq-ratio d b a b e c a c: triangle a b c, between a d b, between a e c, parallel d e b c
eq-ratio d e b c a d a b: triangle a b c, between a d b, between a e c, parallel d e b c

# And its converse: a line cutting two sides in one ratio is parallel to the third.
parallel d e b c: triangle a b c, between a d b, between a e c, eq-ratio a d d b a e e c

# ── similar triangles, by turns

# Two triangles whose turns are equal at two corners have their sides in one ratio; and so a triangle
# and the mirror image of one, its turns reversed. Said by turns, as the circle's angles are, so that
# no side need be said: the triangles may lie anyhow.
eq-ratio a b d e b c e f: eq-turn b a b c e d e f, eq-turn c b c a f e f d, triangle a b c, triangle d e f
eq-ratio b c e f c a f d: eq-turn b a b c e d e f, eq-turn c b c a f e f d, triangle a b c, triangle d e f
eq-ratio a b d e b c e f: eq-turn b a b c e f e d, eq-turn c b c a f d f e, triangle a b c, triangle d e f
eq-ratio b c e f c a f d: eq-turn b a b c e f e d, eq-turn c b c a f d f e, triangle a b c, triangle d e f
