# Desargues
#
# Two triangles seen from one point, corner behind corner. Where their sides cross, three by
# three, is one line. It is two triangles on one table in perspective, or one triangle and its
# shadow; and in space it needs no proof, for two planes meet in a line.
#
# In Euclid's plane this axiom is a theorem: it follows from the other modules there. It is an
# axiom here because the projective plane has none of them. Showing that where it holds would be
# worth doing one day (decisions.md, question 16).

needs lines

# From o, the corners a, b and c stand before d, e and f.
perspective o a b c d e f:
    triangle a b c
    triangle d e f
    collinear o a d
    collinear o b e
    collinear o c f
    triangle o a b
    triangle o b c
    triangle o c a
    distinct a d
    distinct b e
    distinct c f

# p, q and r are where the sides cross.
collinear p q r: perspective o a b c d e f, meet p b c e f, meet q c a f d, meet r a b d e

# ── propositions

# The other way about. The triangles a-d-q and b-e-p are seen from r, and the theorem for them is
# the converse for these.
? collinear o c f:
    triangle a b c
    triangle d e f
    meet p b c e f
    meet q c a f d
    meet r a b d e
    collinear p q r
    meet o a d b e
    triangle a d b
    triangle r a d
    triangle a d q
    triangle b e p
    triangle r a q
    triangle r d q
