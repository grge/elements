# Angle
#
# When are two angles the same? An angle is a vertex and two arms, and an angle stays the same however
# far along its arms we look. With side-angle-side, the first criterion for triangles being the same,
# come the isosceles triangle, vertical angles and right angles. No parallels yet: everything here
# holds in hyperbolic geometry too.
#
# The engine has equalities but no sums. Angles that together make a straight line are related
# directly (supplements); an angle cut in two by a point on a segment is the whole of its parts, as
# Euclid's common notions say, without the parts ever being added up.

# ── equal angles: an equivalence on angle triples, the vertex in the middle

# Angle a-b-c equals angle d-e-f.
eq-angle a b c a b c: -
eq-angle d e f a b c: eq-angle a b c d e f
eq-angle a b c g h i: eq-angle a b c d e f, eq-angle d e f g h i

# The same angle read backwards.
eq-angle a b c c b a: -
eq-angle c b a d e f: eq-angle a b c d e f

# ── equal points may be exchanged

eq-angle x b c d e f: eq-angle a b c d e f, eq-point x a
eq-angle a x c d e f: eq-angle a b c d e f, eq-point x b
eq-angle a b x d e f: eq-angle a b c d e f, eq-point x c
eq-angle a b c x e f: eq-angle a b c d e f, eq-point x d
eq-angle a b c d x f: eq-angle a b c d e f, eq-point x e
eq-angle a b c d e x: eq-angle a b c d e f, eq-point x f

# ── arms

# An angle is the same wherever its point is taken along an arm: x on the arm from b through a, short
# of a or beyond it.
eq-angle a b c x b c: between b x a, distinct b x
eq-angle a b c x b c: between b a x, distinct b a

# ── adding and taking away angles

# Common notions 2 and 3, for angles: an arm b-x inside the angle a-b-c cuts it into a-b-x and x-b-c.
# Angles cut into equal parts are equal (equals added to equals); and from equal angles, equal parts
# taken away leave equal parts. Inside is said by its definition, x on a's side of b-c and on c's side
# of b-a, so that inside stays a definition (a clause for eq-angle that mentioned inside would make
# inside depend on itself, through triangle, as right would).
eq-angle a b c d e f:
    same-side x a b c
    same-side x c b a
    eq-angle a b x d e y
    eq-angle x b c y e f
    same-side y d e f
    same-side y f e d
eq-angle x b c y e f:
    same-side x a b c
    same-side x c b a
    eq-angle a b x d e y
    eq-angle a b c d e f
    same-side y d e f
    same-side y f e d

# ── the triangle criteria

# Side-angle-side (Euclid I.4, an axiom here as in Hilbert): two sides and the angle between them
# equal, then the third sides are equal, and so are the angles at a and d.
eq-length a c d f: eq-length b a e d, eq-length b c e f, eq-angle a b c d e f
eq-angle b a c e d f: eq-length b a e d, eq-length b c e f, eq-angle a b c d e f

# Side-side-side (Euclid I.8) and angle-side-angle (I.26). Axioms for now: their proofs argue about
# which side of a line a point lies on, which the engine cannot do yet. Angle-side-angle needs a true
# triangle: three points on a line have angles of nothing or a straight line, which fix no lengths.
eq-angle a b c d e f: eq-length b a e d, eq-length b c e f, eq-length a c d f
eq-length b a e d: eq-angle a b c d e f, eq-angle b c a e f d, eq-length b c e f, triangle a b c

# Angle-angle-side, the second half of I.26: two angles and a side that is not between them, equal,
# then the triangles are equal. An axiom here as angle-side-angle is (Euclid argues it by comparing
# sizes). Said with the side opposite the first angle; opposite the second is the same with the angles
# named the other way round, and saying both only doubles the search.
eq-length a b d e: eq-angle b a c e d f, eq-angle a b c d e f, eq-length b c e f, triangle a b c

# ── supplements: two angles that together make a straight line, related without adding them

# Angles a-b-c and d-e-f are supplements.
supplementary d e f a b c: supplementary a b c d e f
supplementary c b a d e f: supplementary a b c d e f
supplementary a b c g h i: supplementary a b c d e f, eq-angle d e f g h i

# On a line: with b between a and d, angles a-b-c and c-b-d make the line.
supplementary a b c c b d: between a b d, distinct a b, distinct b d

# Angles with a common supplement are equal.
eq-angle d e f g h i: supplementary a b c d e f, supplementary a b c g h i

# ── right angles

# A right angle: one equal to its own supplement.
right a b c:
    between a b d
    distinct a b
    distinct b d
    eq-angle a b c c b d

# All right angles are equal (Euclid's fourth postulate), said of angles each equal to its own
# supplement, so that right stays a definition (a clause for eq-angle that mentioned right would make
# right depend on itself).
eq-angle a b c d e f:
    between a b g
    distinct a b
    distinct b g
    eq-angle a b c c b g
    between d e h
    distinct d e
    distinct e h
    eq-angle d e f f e h

# A right angle's arms are two lines: on one line an angle and the one beside it are nothing and two
# right angles, never equal. Said through right's definition, so that right stays a definition.
triangle a b c: between a b d, eq-angle a b c c b d, distinct a b, distinct b d, distinct b c, distinct a c, distinct c d

# ══ Hypotenuse-leg ═════════════════════════════════════════════════════════════════════════════════

# Two right-angled triangles with equal hypotenuses, a-c and d-f, and one pair of legs equal, a-b and
# d-e, have their other legs equal. True in both planes, and an axiom here as angle-angle-side is: its
# proof sets the two triangles back to back, which needs the construction. Said through right's
# definition, so that right stays a definition.
eq-length b c e f:
    between a b g
    distinct a b
    distinct b g
    eq-angle a b c c b g
    between d e h
    distinct d e
    distinct e h
    eq-angle d e f f e h
    eq-length a b d e
    eq-length a c d f

# The same about one perpendicular: from o to the line at m, with a and b on that line as far from o.
# Separate, since the right angle at m is said of a alone, and nothing puts m between a and b. a and m
# must differ: an arm of no length is no right angle, and with it the rule would make every b equal a.
eq-length m a m b:
    between o m g
    distinct o m
    distinct m g
    distinct a m
    eq-angle o m a a m g
    collinear a m b
    eq-length o a o b

# Two right triangles, at b and at e, with the hypotenuses equal and a leg equal.
right-triangles a b c d e f:
    right a b c
    right d e f
    eq-length a c d f
    eq-length a b d e

# Hypotenuse-leg: their other legs are equal too. Euclid does not state it.
? eq-length b c e f: right-triangles a b c d e f

# ══ Triangles ════════════════════════════════════════════════════════════════════════════════════

# The isosceles triangle (Euclid I.5): the angles at the base are equal. Pappus's proof: compare a-b-c
# with itself read as a-c-b; two sides and the angle between them agree, so the angles do.
? eq-angle a b c a c b: eq-length a b a c

# And the converse (I.6), by angle-side-angle on the same pair.
? eq-length a b a c: eq-angle a b c a c b, triangle a b c

# An equilateral triangle's three angles are equal.
? eq-angle a b c b c a: eq-triangle a b c
? eq-angle b c a c a b: eq-triangle a b c

# Vertical angles are equal (I.15): where lines a-b and c-d cross at e, angles a-e-c and b-e-d share the
# supplement c-e-b.
? eq-angle a e c b e d:
    between a e b
    between c e d
    distinct a e
    distinct e b
    distinct c e
    distinct e d
