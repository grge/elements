# Lines of three points
#
# In the smallest projective plane, and in the affine plane of nine, every line has three points
# and no more. So two points of a line tell the third.

needs lines

eq-point d e: collinear a b d, collinear a b e, distinct a b, distinct a d, distinct b d, distinct a e, distinct b e
