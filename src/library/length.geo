# Length
#
# When do two segments have the same length? Equal segments are an equivalence on unordered pairs of
# points, and along a line they keep Euclid's common notions: equals added to equals are equal, and
# equals taken from equals leave equals.

# ── equal segments: an equivalence on unordered pairs of points

# The segments a-b and c-d have the same length.
eq-lines a b b a: -
eq-lines a b e f: eq-lines a b c d, eq-lines c d e f
eq-lines c d a b: eq-lines a b c d
eq-lines a b c d: eq-lines b a c d
eq-lines a b c d: eq-lines a b d c

# A segment of no length joins a point to itself.
eq-lines a b c c: eq-point a b
eq-point a b: eq-lines a b c c

# ── equal points may be exchanged

eq-lines x b c d: eq-lines a b c d, eq-point x a
eq-lines a x c d: eq-lines a b c d, eq-point x b
eq-lines a b x d: eq-lines a b c d, eq-point x c
eq-lines a b c x: eq-lines a b c d, eq-point x d

# ── length along a line

# A point strictly between two others is nearer to each than they are to each other.
eq-point b c: between a b c, eq-lines a b a c
eq-point a b: between a b c, eq-lines a c b c

# Common notion 2, equals added to equals: if a-b-c and d-e-f, ab = de and bc = ef, then ac = df.
eq-lines a c d f: between a b c, between d e f, eq-lines a b d e, eq-lines b c e f

# Common notion 3, equals taken from equals: if d-a-l and d-b-g, da = db and dl = dg, then al = bg.
eq-lines a l b g: between d a l, between d b g, eq-lines d a d b, eq-lines d l d g

# ── distinct points

# A segment as long as one joining distinct points joins distinct points.
distinct a b: eq-lines a b c d, distinct c d

# ── a line and a circle

# A line meets a circle at most twice: three different points equally far from one point are not on
# one line (Euclid III.2 and III.10 come near it; taken as an axiom here). Said with equal lengths, not
# with circle: a clause for triangle that mentioned circle would put circle's definition on a cycle,
# through side-angle-side.
triangle a b c: eq-lines o a o b, eq-lines o a o c, distinct a b, distinct b c, distinct a c
