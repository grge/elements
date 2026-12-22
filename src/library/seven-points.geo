# Seven points
#
# The smallest projective plane: seven points on seven lines, three to a line. Draw a triangle,
# the third point of each side, and the point in the middle: there is nothing more.

needs lines-of-three-points

# d, e and f are the third points of a triangle's sides, and a-d, b-e cross at g. The line c-g
# meets a-b in its third point too: the three lines from the corners meet in one point.
? collinear c f g:
    triangle a b c
    collinear b c d
    collinear c a e
    collinear a b f
    meet g a d b e
    # proof: hint
    ? meet h c g a b

# And d, e and f are on one line: it is the line that is drawn as a circle.
? collinear d e f:
    triangle a b c
    collinear b c d
    collinear c a e
    collinear a b f
    meet g a d b e
    # proof: hint
    ? collinear c f g
