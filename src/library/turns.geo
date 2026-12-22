# Turns
#
# The turn from one line to another: how far the first must go round, always the same way, to lie
# along the second. A turn has no sides to keep track of, so what Euclid proves by cases, one for
# each way the figure can fall, is proved once. Turns add up, and lines that turn by nothing are
# parallel: so there are turns wherever parallels are one kind of sameness, in the affine plane as
# in Euclid's. In the affine plane two turns are alike when their lines are parallel pair by pair;
# Euclid's plane adds turning one pair to match the other. A right angle as a quarter turn needs
# Euclid's plane, so it has a module of its own (Right angles as turns).

needs length parallel-lines

# ── equal turns: an equivalence on pairs of lines

# The turn from a-b to c-d is the turn from e-f to g-h.
eq-turn a b c d a b c d: defines-a-line a b, defines-a-line c d
eq-turn e f g h a b c d: eq-turn a b c d e f g h
eq-turn a b c d i j k l: eq-turn a b c d e f g h, eq-turn e f g h i j k l
eq-turn b a c d e f g h: eq-turn a b c d e f g h
eq-turn a b d c e f g h: eq-turn a b c d e f g h

# If a-b turns to c-d as e-f to g-h, then a-b turns to e-f as c-d to g-h. This is all of adding
# turns.
eq-turn a b e f c d g h: eq-turn a b c d e f g h

# ── turns and parallels

eq-turn i j c d e f g h: eq-turn a b c d e f g h, parallel a b i j
eq-turn a b c d a b a b: parallel a b c d, distinct a b, distinct c d
parallel a b c d: eq-turn a b c d a b a b, distinct a b, distinct c d

# ── turns and lengths

# The base of an isosceles triangle turns to one side as the other side turns to it (I.5), and
# only an isosceles triangle's does (I.6).
eq-turn b a b c c b c a: eq-length a b a c, distinct a b, distinct b c
eq-length a b a c: eq-turn b a b c c b c a, triangle a b c

# ── propositions

# Parallels are met alike by any line.
? eq-turn a b e f c d e f: parallel a b c d

# Turns go back, and add.
? eq-turn c d a b g h e f: eq-turn a b c d e f g h
? eq-turn a b e f g h k l: eq-turn a b c d g h i j, eq-turn c d e f i j k l
