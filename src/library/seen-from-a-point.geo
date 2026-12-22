# Seen from a point
#
# From o, the points of one line are seen on another. This changes every length, and keeps every
# cross-ratio.

needs cross-ratio

# a, b, c and d on one line are seen from o at e, f, g and h on another.
projected o a b c d e f g h:
    collinear a b c
    collinear a b d
    collinear e f g
    collinear e f h
    collinear o a e
    collinear o b f
    collinear o c g
    collinear o d h
    triangle o a b
    triangle o e f

eq-cross-ratio a b c d e f g h: projected o a b c d e f g h, distinct a c, distinct a d, distinct b c, distinct b d, distinct c d, distinct e g, distinct e h, distinct f g, distinct f h, distinct g h

# ── propositions

? projected o e f g h a b c d: projected o a b c d e f g h

# Seen once and seen again.
? eq-cross-ratio a b c d i j k l: projected o a b c d e f g h, projected p e f g h i j k l

# Two lines from one point a, with equal cross-ratios from it: the lines joining their other
# points pair by pair meet in one point.
? collinear o d h:
    eq-cross-ratio a b c d a f g h
    triangle a b f
    collinear o b f
    collinear o c g
    triangle o a b
    triangle o a f
    # proof: hint
    ? meet x o d a f
