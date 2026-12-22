# The hyperbolic plane
#
# Two axioms of the hyperbolic plane that Horn clauses can say. Both fail in the Euclidean plane and
# hold in the Poincaré disk, so this page and Parallels are alternatives: the library's order branches
# here, after the modules both planes share (docs/map.md, *The library and its order*). A plane reads
# the one that holds in it.
#
# The page owns no words: its rules are about Angle's and Length's.

# No rectangles: four right angles round a quadrilateral, its diagonals crossing, cannot be. In
# neutral geometry with continuity this amounts to the hyperbolic parallel postulate: through a point
# off a line there is more than one line not meeting it.
false:
    right d a b
    right a b c
    right b c d
    right c d a
    other-side a c b d
    other-side b d a c

# Similar triangles are congruent: triangles with their three angles equal have their sides equal. In
# the hyperbolic plane a triangle's angles fix its area (its defect), and with it its size.
eq-length a b d e:
    eq-angle b a c e d f
    eq-angle a b c d e f
    eq-angle b c a e f d
    triangle a b c
    triangle d e f
