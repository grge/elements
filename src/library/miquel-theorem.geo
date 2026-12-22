# Miquel's theorem
#
# Eight points at the corners of a box, and a circle for each face. If five of the faces have
# their corners on a circle, so has the sixth. It is to circles what Desargues and Pappus are to
# lines.

needs points-on-a-circle

concyclic e f g h: concyclic a b c d, concyclic a b f e, concyclic b c g f, concyclic c d h g, concyclic d a e h, distinct a b, distinct a c, distinct a d, distinct b c, distinct b d, distinct c d, distinct a e, distinct b f, distinct c g, distinct d h, distinct a f, distinct b e, distinct b g, distinct c f, distinct c h, distinct d g, distinct a h, distinct d e

# ── propositions

? concyclic a b c d: concyclic a b f e, concyclic b c g f, concyclic c d h g, concyclic d a e h, concyclic e f g h
