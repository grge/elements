# Turns
#
# The turn from one line to another: how far the first must turn, always the same way round, to lie
# along the second. A turn is directed: the turn back is the other way. A half turn brings a line back
# to itself, so lines that run the same way turn by nothing. Turns are about directions alone, so they
# belong to Euclid's plane: that turns add up, as below, is the parallel postulate at work.

# ── an equivalence on pairs of lines

# The turn from line a-b to line c-d is the turn from line e-f to line g-h.
eq-turn a b c d a b c d: -
eq-turn e f g h a b c d: eq-turn a b c d e f g h
eq-turn a b c d i j k l: eq-turn a b c d e f g h, eq-turn e f g h i j k l

# A line read backwards is the same line.
eq-turn b a c d e f g h: eq-turn a b c d e f g h
eq-turn a b d c e f g h: eq-turn a b c d e f g h

# ── equal points may be exchanged

eq-turn x b c d e f g h: eq-turn a b c d e f g h, eq-point x a
eq-turn a x c d e f g h: eq-turn a b c d e f g h, eq-point x b
eq-turn a b x d e f g h: eq-turn a b c d e f g h, eq-point x c
eq-turn a b c x e f g h: eq-turn a b c d e f g h, eq-point x d
eq-turn a b c d x f g h: eq-turn a b c d e f g h, eq-point x e
eq-turn a b c d e x g h: eq-turn a b c d e f g h, eq-point x f
eq-turn a b c d e f x h: eq-turn a b c d e f g h, eq-point x g
eq-turn a b c d e f g x: eq-turn a b c d e f g h, eq-point x h

# ── turns are of directions
#
# A pair of one point names no line, so it has no turn; a turn said of one would be equal to every turn
# (nothing to measure), and with the equivalence would make every two turns equal. So every rule
# below that could name such a pair says its points are distinct. Rules that only move turns about
# (above, and the exchange below) keep proper turns proper.

# A turn depends only on which way its lines run: a line may be swapped for any line running its way,
# itself named by other points included.
eq-turn i j c d e f g h: eq-turn a b c d e f g h, parallel a b i j

# Lines that run the same way turn by nothing; and lines that turn by nothing run the same way.
eq-turn a b c d a b a b: parallel a b c d, distinct a b, distinct c d
parallel a b c d: eq-turn a b c d a b a b, distinct a b, distinct c d

# ── turns add

# If a-b turns to c-d as e-f turns to g-h, then a-b turns to e-f as c-d turns to g-h: both say the
# same four directions differ alike. With the equivalence, this is all of adding turns: a-b to c-d and
# on to e-f is a-b to e-f.
eq-turn a b e f c d g h: eq-turn a b c d e f g h

# ── bridges to angles

# A right angle: its arms turn to each other the same either way round, a quarter turn.
eq-turn b a b c b c b a: between a b d, distinct a b, distinct b d, eq-angle a b c c b d, distinct b c

# All right angles turn alike: each is a quarter turn, and round a half turn a quarter turn either way
# is the same (Euclid's fourth postulate, directed).
eq-turn b a b c e d e f:
    between a b x
    distinct a b
    distinct b x
    eq-angle a b c c b x
    distinct b c
    between d e y
    distinct d e
    distinct e y
    eq-angle d e f f e y
    distinct e f

# And so of turns alone: a turn its own reverse is no turn or a quarter turn; between lines that are
# not one line it is a quarter turn, and all quarter turns are alike.
eq-turn b a b c e d e f: eq-turn b a b c b c b a, triangle a b c, eq-turn e d e f e f e d, triangle d e f

# The base of an isosceles triangle: its legs turn to it as it turns back to them, the turns at b
# and c mirror images. (I.5, directed.)
eq-turn b a b c c b c a: eq-length a b a c, distinct a b, distinct b c

# And back (I.6, directed): a triangle whose base turns are mirror images has its legs equal.
eq-length a b a c: eq-turn b a b c c b c a, triangle a b c

# ── propositions

# Parallels are turned to alike by any line: corresponding angles, without sides.
? eq-turn a b e f c d e f: parallel a b c d

# Turning back undoes a turn.
? eq-turn c d a b g h e f: eq-turn a b c d e f g h

# Turns add: a-b to c-d and on to e-f is a-b to e-f.
? eq-turn a b e f g h k l: eq-turn a b c d g h i j, eq-turn c d e f i j k l
