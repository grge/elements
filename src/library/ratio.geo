# Ratio
#
# a-b is to c-d as e-f is to g-h. Euclid's fifth book makes a theory of it that has nothing to do
# with lines or angles, only with how many of one thing go into another. So it holds wherever
# lengths can be compared. What makes a figure's sides proportional is the next page's business.

needs length

# ── the same ratio: an equivalence on pairs of lengths

eq-ratio a b c d a b c d: distinct c d
eq-ratio e f g h a b c d: eq-ratio a b c d e f g h
eq-ratio a b c d i j k l: eq-ratio a b c d e f g h, eq-ratio e f g h i j k l
eq-ratio b a c d e f g h: eq-ratio a b c d e f g h
eq-ratio a b d c e f g h: eq-ratio a b c d e f g h

# Alternately (V.16): if a-b is to c-d as e-f to g-h, then a-b is to e-f as c-d to g-h.
eq-ratio a b e f c d g h: eq-ratio a b c d e f g h

# Equal lengths have equal ratios, and only they have the ratio of a length to itself (V.7, V.9).
eq-ratio i j c d e f g h: eq-ratio a b c d e f g h, eq-length a b i j
eq-ratio a b c d a b a b: eq-length a b c d, distinct a b, distinct c d
eq-length a b c d: eq-ratio a b c d a b a b, distinct a b, distinct c d

# ── along a line

# The parts are in one ratio exactly when the wholes are to the parts (V.17, V.18).
eq-ratio a c b c d f e f: between a b c, between d e f, eq-ratio a b b c d e e f
eq-ratio a b b c d e e f: between a b c, between d e f, eq-ratio a c b c d f e f

# A finite line is cut in a given ratio at one point.
eq-point x y: between a x b, between a y b, eq-ratio a x x b a y y b, distinct a x, distinct x b, distinct a b

# ── propositions

# Equal ratios put end to end (V.22).
? eq-ratio a b e f g h k l: eq-ratio a b c d g h i j, eq-ratio c d e f i j k l
? eq-ratio c d a b g h e f: eq-ratio a b c d e f g h
? eq-ratio a b a c d e d f: between a b c, between d e f, eq-ratio a b b c d e e f
