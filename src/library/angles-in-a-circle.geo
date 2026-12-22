# Angles in a circle
#
# From every point of a circle, a chord is seen at one angle (Euclid's III.21): it is what makes
# circles turn up where no one drew them. Said as turns, there is one statement where Euclid needs
# two, for the near arc and the far.

needs one-perpendicular one-parallel right-angles-as-turns

# A chord a-b is seen at one turn from any two points of its circle. Euclid halves the angle at
# the centre; a turn cannot be halved, so this is taken as given. And where it is seen at one
# turn, the four points are on one circle.
eq-turn c a c b d a d b: concyclic a b c d, distinct a c, distinct b c, distinct a d, distinct b d
concyclic a b c d: eq-turn c a c b d a d b, triangle a b c, distinct a d, distinct b d

# In Euclid's words, with sides: equal angles from one side of the chord, and from its two sides
# angles that make a straight line (III.21, III.22).
eq-angle c a d c b d: concyclic a b c d, same-side a b c d
concyclic a b c d: eq-angle c a d c b d, same-side a b c d
supplementary c a d c b d: concyclic a b c d, other-side a b c d
concyclic a b c d: supplementary c a d c b d, other-side a b c d

# ── propositions

# The angle in a half circle is right (III.31, Thales).
? right a b c: circle o a b, midpoint o a c

# Two right angles on one line put their corners on one circle with its ends.
? concyclic a b d e: right a d b, right a e b

# Opposite corners of a four-sided figure in a circle (III.22): the sides turn alike at both.
? eq-turn b a b c d a d c: concyclic a b c d
? concyclic a b c d: eq-turn b a b c d a d c, triangle a b c, triangle a d c

# The angle between a tangent and a chord is the angle in the far arc (III.32). The diameter a-e
# makes a right angle at b. That needs e and b apart, so a chord through the centre is the next
# lemma: the language has no "or" to join the two cases.
? eq-turn a t a b c a c b:
    circle o a b
    circle o a c
    right o a t
    triangle o a b
    # proof: hint
    ? double a o e
    ? right a b e
    ? concyclic a b c e

# When the chord is a diameter, both angles are right (III.31).
? eq-turn a t a b c a c b: right o a t, circle o a c, midpoint o a b

# Two circles that cross at p and q, and a line through each crossing: the other ends make
# parallels (Reim).
? parallel a c b d: concyclic a p q c, concyclic b p q d, collinear a p b, collinear c q d

# Three circles, each through a corner of a triangle and the points marked on the two sides beside
# it, meet in one point (Miquel's point).
? concyclic c d e p: triangle a b c, collinear b d c, collinear c e a, collinear a f b, concyclic a e f p, concyclic b d f p
