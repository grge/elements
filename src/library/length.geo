# Length
#
# When do two segments have the same length? Equal segments are an equivalence on unordered pairs of
# points, and along a line they keep Euclid's common notions: equals added to equals are equal, and
# equals taken from equals leave equals.

# ── equal segments: an equivalence on unordered pairs of points

# The segments a-b and c-d have the same length.
eq-length a b b a: -
eq-length a b e f: eq-length a b c d, eq-length c d e f
eq-length c d a b: eq-length a b c d
eq-length a b c d: eq-length b a c d
eq-length a b c d: eq-length a b d c

# A segment of no length joins a point to itself.
eq-length a b c c: eq-point a b
eq-point a b: eq-length a b c c

# ── equal points may be exchanged

eq-length x b c d: eq-length a b c d, eq-point x a
eq-length a x c d: eq-length a b c d, eq-point x b
eq-length a b x d: eq-length a b c d, eq-point x c
eq-length a b c x: eq-length a b c d, eq-point x d

# ── length along a line

# A point strictly between two others is nearer to each than they are to each other.
eq-point b c: between a b c, eq-length a b a c
eq-point a b: between a b c, eq-length a c b c

# Common notion 2, equals added to equals: if a-b-c and d-e-f, ab = de and bc = ef, then ac = df.
eq-length a c d f: between a b c, between d e f, eq-length a b d e, eq-length b c e f

# Common notion 3, equals taken from equals: if d-a-l and d-b-g, da = db and dl = dg, then al = bg.
eq-length a l b g: between d a l, between d b g, eq-length d a d b, eq-length d l d g

# ── distinct points

# A segment as long as one joining distinct points joins distinct points.
distinct a b: eq-length a b c d, distinct c d

# ── a line and a circle

# A line meets a circle at most twice: three different points equally far from one point are not on
# one line (Euclid III.2 and III.10 come near it; taken as an axiom here). Said with equal lengths, not
# with circle: a clause for triangle that mentioned circle would put circle's definition on a cycle,
# through side-angle-side.
triangle a b c: eq-length o a o b, eq-length o a o c, distinct a b, distinct b c, distinct a c
