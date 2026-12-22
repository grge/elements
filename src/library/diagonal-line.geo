# The diagonal line
#
# In the plane of seven points, and every plane whose arithmetic has one and one make nothing, the
# three diagonal points of four points lie on one line. Gino Fano took the opposite for an axiom
# (1892), having found this plane.

needs four-points

collinear p q r: quadrangle a b c d p q r

# ── propositions

# So any two of the diagonal points tell where the third is: on their line, and on a side.
? meet r p q a d: quadrangle a b c d p q r
