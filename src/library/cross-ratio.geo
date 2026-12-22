# The cross-ratio
#
# Lengths change when a picture is seen from the side; so do ratios of lengths. The ratio of two
# ratios does not. Four points on a line have one number that every view of them keeps, and these
# pages say when two sets of four have the same.

needs lines

# ── the same cross-ratio: an equivalence on sets of four points of a line, any two defining it

eq-cross-ratio a b c d a b c d: collinear a b c, collinear a b d, defines-a-line a b, defines-a-line a c, defines-a-line a d, defines-a-line b c, defines-a-line b d, defines-a-line c d
eq-cross-ratio e f g h a b c d: eq-cross-ratio a b c d e f g h
eq-cross-ratio a b c d i j k l: eq-cross-ratio a b c d e f g h, eq-cross-ratio e f g h i j k l

collinear a b c: eq-cross-ratio a b c d e f g h
defines-a-line a b: eq-cross-ratio a b c d e f g h

# Two pairs may change places.
eq-cross-ratio b a d c e f g h: eq-cross-ratio a b c d e f g h
eq-cross-ratio c d a b e f g h: eq-cross-ratio a b c d e f g h

# One change made on both sides changes both alike.
eq-cross-ratio b a c d f e g h: eq-cross-ratio a b c d e f g h
eq-cross-ratio a c b d e g f h: eq-cross-ratio a b c d e f g h

# Three points and the cross-ratio fix the fourth. (Not on the sphere, where a point and its
# opposite have the same cross-ratio.)
eq-point d e: eq-cross-ratio a b c d a b c e

# ── propositions

? eq-cross-ratio d c b a a b c d: collinear a b c, collinear a b d
? distinct c d: eq-cross-ratio a b c d e f g h
? collinear b c d: eq-cross-ratio a b c d e f g h
