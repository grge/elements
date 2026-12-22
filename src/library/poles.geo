# Poles
#
# The equator has two poles, each a quarter of the way round from every point of it; and so has
# every line on the sphere. Take opposite points for one point and the two poles are one: that is
# the elliptic plane, where every line has one pole and every point is the pole of one line. So
# points and lines change places.

needs lines

# a and b are a quarter of a line's way round from each other.
quarter-apart b a: quarter-apart a b
defines-a-line a b: quarter-apart a b

# If p is a quarter from two points of a line, it is a quarter from all of them: it is the line's
# pole.
quarter-apart p c: quarter-apart p a, quarter-apart p b, collinear a b c, defines-a-line a b

# And all the points a quarter from p are on one line.
collinear a b c: quarter-apart p a, quarter-apart p b, quarter-apart p c

# Of the three pairs of opposite corners of four lines, if two pairs are a quarter apart, so is
# the third (Hesse).
quarter-apart p q: quarter-apart a d, quarter-apart b e, four-points a b d e, meet p a b d e, meet q a e b d

# ── propositions

# p is the pole of the line a-b.
pole p a b:
    quarter-apart p a
    quarter-apart p b
    defines-a-line a b

# The poles of the lines through a point lie on one line: the one whose pole is that point.
? collinear p q r: pole p x a, pole q x b, pole r x c

# If the poles p and q of two lines a-b and c-d are known, the pole of p-q is where the lines
# cross.
? pole x p q: pole p a b, pole q c d, meet x a b c d

# The polar triangle: p, q and r are the poles of the sides of a-b-c. Then a, b and c are the
# poles of the sides of p-q-r.
polar-triangle a b c p q r:
    pole p b c
    pole q c a
    pole r a b

? polar-triangle p q r a b c: polar-triangle a b c p q r
