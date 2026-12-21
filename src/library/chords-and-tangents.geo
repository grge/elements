# Chords and tangents
#
# Euclid's third book: chords, tangents, and the angles a circle makes. The circle's angles are turns
# (Four points on a circle) and its lengths come by quadrance (Quadrance), which needs no comparing of
# sizes. So each proposition below is said as Euclid says it, in equal lengths and right angles, or as a
# turn where Euclid's angle would need a side.

# ══ Chords ═══════════════════════════════════════════════════════════════════════════════════════

# A chord a-b of the circle about o, and its midpoint m.
chord-midpoint o a b m:
    circle o a b
    midpoint m a b
    distinct o m

# The line from the centre to a chord's midpoint is perpendicular to it (III.1, III.3): the triangles
# o-m-a and o-m-b have their sides equal.
? right a m o: chord-midpoint o a b m

# A chord a-b, and the foot m of the perpendicular from the centre to its line.
chord-foot o a b m:
    circle o a b
    collinear a m b
    right o m a
    distinct o m

# The perpendicular from the centre bisects the chord (III.3's converse): hypotenuse-leg on the two
# sides of its foot.
? eq-lines a m m b: chord-foot o a b m

# Two equal chords, a-b and c-d, of the circle about o.
equal-chords o a b c d:
    circle o a b
    circle o a c
    circle o a d
    eq-lines a b c d

# Equal chords stand on equal angles at the centre (III.26 to III.29): side-side-side.
? eq-angle a o b c o d: equal-chords o a b c d

# ══ Tangents ═════════════════════════════════════════════════════════════════════════════════════

# The tangent from p (III.17). The circle about o through p; o-p meets the given circle at e; the
# perpendicular to o-p at e meets the big circle at f; o-f meets the given circle at b. Then p-b
# touches the circle at b: the triangles o-e-f and o-b-p are equal (side-angle-side).
tangent-from o e p b f:
    circle o e b
    circle o p f
    between o e p
    right o e f
    between o b f

? right o b p: tangent-from o e p b f

# The two tangents from p to the circle about o, touching it at a and b.
tangents o a b p:
    circle o a b
    right o a p
    right o b p

# Two tangents from one point are equal (hypotenuse-leg).
? eq-lines p a p b: tangents o a b p

# And the line from that point to the centre halves the angle between them.
? eq-angle a p o b p o: tangents o a b p

# A point i on the line halving the angle at a of the triangle a-b-c, and the feet e and f of the
# perpendiculars from it to the sides a-b and a-c.
bisector-feet a b c i e f:
    triangle a b c
    eq-angle b a i i a c
    between a e b
    right i e a
    between a f c
    right i f a

# It is as far from both sides (the incircle's centre is such a point for all three angles, IV.4): the
# feet make triangles with two angles and a side equal (angle-angle-side).
? eq-lines i e i f: bisector-feet a b c i e f

# ══ Turns in a circle ════════════════════════════════════════════════════════════════════════════

# Two right angles standing on one side put their vertices on one circle with its ends (the circle on
# that side as diameter, III.31's converse): the right angles are alike quarter turns, so the side is
# seen at one turn from both. The circles a proof of the altitudes finds are these.
? cyclic a b d e: right a d b, right a e b, triangle a b d, triangle a b e

# A quadrilateral whose opposite angles make two right angles is in a circle (III.22's converse): as
# turns, the diagonal a-c is seen alike from b and from d.
? cyclic a b c d: eq-turn b a b c d a d c, triangle a b c, triangle a d c

# Four points a, b, c and d on the circle about o.
inscribed o a b c d:
    circle o a b
    circle o a c
    circle o a d

# Angles in the same segment (III.21), the axiom of Four points on a circle, said of a circle about a
# centre.
? eq-turn c a c b d a d b: inscribed o a b c d

# The opposite angles of a quadrilateral in a circle (III.22), as turns: seen from b and from d, the
# turn from the side to a to the side to c is the same. Euclid: the angles make two right angles; the
# same, directed.
? eq-turn b a b c d a d c: inscribed o a b c d

# A point b on the semicircle on the diameter a-c, about o.
semicircle a b c o:
    circle o a b
    circle o a c
    between a o c

# The angle in a semicircle is right (III.31): the turn at b to the diameter's ends is its own reverse.
? eq-turn b a b c b c b a: semicircle a b c o

# The tangent a-t at a, a chord a-b, and a point c of the circle.
tangent-chord o a b c t:
    circle o a b
    circle o a c
    right o a t

# The angle between a tangent and a chord is the angle in the other segment (III.32): the tangent a-t
# turns to the chord a-b as the chord is seen from c. The proof draws the far end e of the diameter
# through a: a-b-e is the angle in a semicircle. That needs e and b apart, so the chord is not a
# diameter (o, a, b a triangle); a chord through the centre is the next lemma, since the language has
# no "or" to join the two cases.
? eq-turn a t a b c a c b:
    tangent-chord o a b c t
    triangle o a b
    ? double a o e            # the diameter through a, to e

# When the chord is a diameter, both angles are right: c sees it in a semicircle (III.31).
? eq-turn a t a b c a c b:
    right o a t
    circle o a c
    midpoint o a b
    ? semicircle a c b o
