# Similar triangles
#
# One shape in two sizes. The affine plane has it as well as Euclid's: there a triangle is similar
# to its copies made larger or smaller with their sides parallel to its own, since nothing turns.
# Euclid's plane adds the copies turned round and turned over. In the curved planes a triangle's angles settle its
# size, so there is no similar triangle but the same one (Curved planes).
#
# A reader of Euclid will find this close to Parallels and proportion, which holds in the same
# planes; it is a separate topic, since proportion along parallels needs no angles. What Euclid
# proves with similar triangles about circles and right angles is in Chords and means, because the
# affine plane has neither.

needs angle ratio turns

# Triangles that turn alike at two corners have their sides in one ratio (VI.4); so have a
# triangle and the mirror image of one, whose turns go the other way.
eq-ratio a b d e b c e f: eq-turn b a b c e d e f, eq-turn c b c a f e f d, triangle a b c, triangle d e f
eq-ratio b c e f c a f d: eq-turn b a b c e d e f, eq-turn c b c a f e f d, triangle a b c, triangle d e f
eq-ratio a b d e b c e f: eq-turn b a b c e f e d, eq-turn c b c a f d f e, triangle a b c, triangle d e f
eq-ratio b c e f c a f d: eq-turn b a b c e f e d, eq-turn c b c a f d f e, triangle a b c, triangle d e f

# The same in equal angles, which do not mind a mirror (VI.4); and back: sides in one ratio about
# equal angles (VI.6), or all three sides in one ratio (VI.5), make the angles equal.
eq-ratio a b d e b c e f: eq-angle a b c d e f, eq-angle b c a e f d, eq-angle c a b f d e, triangle a b c
eq-angle b c a e f d: eq-angle a b c d e f, eq-ratio a b d e b c e f, triangle a b c, distinct d e, distinct e f
eq-angle a b c d e f: eq-ratio a b d e b c e f, eq-ratio b c e f c a f d, triangle a b c, triangle d e f
