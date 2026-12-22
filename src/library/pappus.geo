# Pappus
#
# Three points on each of two lines, joined crosswise. The three crossings are on one line (Pappus
# of Alexandria, about 320): no lengths, no angles, no circles, and nobody had seen that this was
# a new kind of geometry.
#
# In Euclid's plane this axiom is a theorem: it follows from the other modules there. It is an
# axiom here because the projective plane has none of them. Showing that where it holds would be
# worth doing one day (decisions.md, question 16).

needs lines

collinear p q r: collinear a b c, collinear d e f, four-points a b d e, four-points b c e f, four-points a c d f, meet p a e b d, meet q a f c d, meet r b f c e

# ── propositions

# The lines a-b-c and d-e-f, taken the other way round.
? collinear p q r: collinear a b c, collinear d e f, four-points a b d e, four-points b c e f, four-points a c d f, meet p d b e a, meet q d c f a, meet r e c f b
