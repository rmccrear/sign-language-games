# Plots for Spelling Stories

The plan each Spelling Story is written from. Claude plots a story here first: what
happens, and the word and action of every choice. A Fireworks model then writes the
final wording in `packages/shared/src/spelling/` and `spelling-part*.ts`.

The shape follows the plot-formula research (pull request 14): the whole plot is fixed
before any wording. Chapters 1-2 are the hook, 3-4 the complication, 5-6 a discovery
that changes what the player wants, 7 the climax, and 8 the ending.

Choose a word because it is the natural key to an action in that world, never because
it fits the letters. Each chapter's letters are in `spelling-rules.ts`. The last
chapter's choices are the closing lines of the story.

Format: `[scene] what is happening`, then `WORD: action` for choices A to D.

## adventure
Title: The Wreck of the Lark. Want: find out what your grandmother left behind when her ship sank. Tone: salt air, old secrets, family.
[1] After a wild storm, a locked sea chest washes up in your bay. Your own family name is carved on it.
OLD: take it to the old lighthouse keeper, who knows every wreck
LID: prise up the lid with a driftwood stick
DIG: dig in the sand where it lay, in case there is more
BAY: search the bay for the ship it came from
[2a] The keeper goes pale. The chest is from the Lark, your grandmother's ship, lost forty years ago.
GOLD: ask if the Lark was carrying gold
COCOA: make cocoa and ask for the whole story
LOG: read the Lark's entry in the lighthouse log
BOLD: be bold and ask why nobody ever told you
[2b] The lid cracks open. The chest looks empty, but a torn map is hidden under a false bottom.
FOLD: fold the map along its old creases to line up the coast
ODD: trace the odd symbol in the corner
COAL: rub it with coal to bring up hidden marks
ADD: add up the numbers along its edge
[2c] Your fingers strike brass: a ship's telescope, packed in clay to keep it safe.
CLAY: wash off the clay and look for a name
BAG: wrap it up safely in your bag
DIAL: turn the tiny dial on its side
FOG: point it through the fog at the horizon
[2d] At low water a broken mast pokes out of the waves, with a name board: Lark.
FLAG: untangle the faded flag from the mast
COIL: fetch a coil of rope to pull the name board in
ICY: wade into the icy shallows for a closer look
LAD: ask the lad mending nets what he knows
[3] Everything points to Gull Island, where the Lark went down. At dawn you and the lighthouse keeper reach it by boat. Sharp rocks ring the shore.
SAIL: sail through the one gap in the rocks
TIDE: wait for the tide to drop and show a way in
EAST: go round to the quiet east beach
BOAT: anchor the boat and wade ashore
[4a] The current grabs the boat and swings it toward the rocks.
WHEEL: spin the wheel hard
HOLD: hold the course and trust the gap
SHOUT: shout directions to the keeper from the bow
TUG: tug the sail down to slow the boat
[4b] The water sinks and uncovers a cave mouth, with a lantern hook by the entrance.
WADE: wade in while the water is low
LIGHT: hang a light on the hook and look inside
ECHO: call out and listen to the echo
SHELL: follow the line of shells someone laid on the floor
[4c] A goat path climbs to a small stone hut. The roof is gone, but the doorstep has been swept.
HUT: look around inside the hut
CLUE: search the window ledge for a clue
FOLLOW: follow the goat path further up
DUST: brush the dust off a carved stone
[4d] There are fresh footprints in the sand. Somebody lives here.
HIDE: hide behind the dunes and look
WATCH: watch the smoke rising over the hill
SHADOW: stay in the shadow of the cliff
CHAT: walk up openly and start a chat
[5] In the heart of the island an old sailor stands before a stone door. She is Nell, your grandmother's first mate, and she has guarded it for forty years. Only family may open it.
SOLVE: solve the three stone rings on the door
RING: show her the ring your grandmother left you
ANSWER: answer her question about your grandmother
LISTEN: listen to what happened that night
[6a] The rings show a moon, a ship and a key. They turn with a deep click.
MOON: line up the moon first
KEY: turn the key to the top
SHIP: set the ship on the wave line
PUSH: push all three rings at once
[6b] The ring fits a slot in the rock. The door grinds half open and sticks.
KNEEL: kneel and clear the sand from under it
CLIMB: climb through the gap at the top
LAMP: pass a lamp through and look
PULL: pull together with Nell
[6c] Nell asks what your grandmother loved best in the world.
MUSIC: say music, because she sang at every meal
HOME: say home, because she always came back
STORM: say a good storm, because she never feared one
PEOPLE: say her people, every one of her crew
[6d] Nell says your grandmother let the ship sink to save every sailor aboard.
THANK: thank Nell for telling you
SPEAK: speak your grandmother's name to the door
KEEP: promise to keep the story alive
MAP: lay your map beside Nell's
[7] The door opens. There is no gold: only what the crew left behind. Letters, instruments, the ship's bell. The sea is creeping into the cave, and there is little time.
BOX: carry out the box of letters
QUICK: be quick and help Nell gather her things
EXTRA: use the extra rope to haul out the bell
SIX: pass the treasures out six at a time
[8a] The letters are dry. Each is addressed to a family in your village, never delivered.
JOIN: join Nell and knock on the first door together
AMAZE: amaze the village by reading one aloud
PRIZE: keep the one addressed to you as your prize
DOZEN: deliver a dozen before the sun goes down
[8b] Nell steps into your boat with one small bag. She has not left the island in forty years.
JIG: dance a jig with her on the dock
COZY: give her the cozy room with the sea view
BREEZE: let the breeze carry you both home
HAZE: watch the island fade into the haze
[8c] The bell of the Lark swings free, green with age and still whole.
JETTY: hang it on the jetty for every sailor to hear
BRONZE: polish the bronze until her name shines
SEIZE: seize the rope and ring it for the crew
ENJOY: enjoy its first long note in forty years
[8d] Every last thing is saved, lined up on the sand in the evening sun.
OBJECT: give each object back to its family
JEWEL: keep only the little jewel she always wore
BLAZE: light the lighthouse so its lamp blazes for the Lark (use the word as "in a blaze of light")
FROZEN: warm your frozen fingers at Nell's stove and begin the story

## fantasy
Title: The Last Ember. Want: bring back the dragon's stolen fire before winter swallows the valley. Tone: hushed, wintry, a true fairy tale.
[1] Snow is falling in midsummer. The dragon whose fire warms your valley lies grey and still. Her ember was stolen, she whispers, and taken to the ice castle.
COAL: tuck a glowing coal beside her heart and walk with her
FLY: fly there on her back before her last warmth fades
BOG: go ahead through the bog, the quickest way on foot
OLD: take the old road that nobody dares to use
[2a] The coal is fading, and the wind is getting stronger.
LOG: split a dry log and build the fire up
CLAY: shelter the coal in a clay pot
DIG: dig a hollow in the snow, out of the wind
OIL: wake the coal with a drop of lamp oil
[2b] High above the mountains, ice creeps along her wings.
ICY: chip the icy crust from her wings
CLIFF: guide her down to rest on a cliff
FOLD: tell her to fold her wings and glide
BOLD: be bold and steer straight for the tallest tower
[2c] Pale lights drift over the black water. A voice asks who is crossing.
LILY: step from lily pad to lily pad
GOLD: offer the voice your gold button
FOG: follow the lights into the fog
ALLY: ask the bog spirit to be your ally
[2d] Stone giants line the old road. As you pass, one opens its eyes.
FOOD: share your food with it
LOYAL: swear that you are loyal to the dragon
BALLAD: sing the ballad of the sleeping giants
ODD: read the odd runes on its chest
[3] The ice castle rises from the snow. Behind one high window something glows red: the ember.
GATE: walk up to the gate and ask to come in
SLIDE: slide down a frozen drain into the cellar
COAT: borrow a guard's white coat
EDGE: climb along the edge of the roof
[4a] A guard made of snow blocks the gate and asks what brings you.
BOW: bow and tell it who you are
SHOW: show it a scale from the dragon
DUTY: say that helping her is your duty
CHILD: say you are a child from the valley, and it is cold
[4b] The cellar is dark. Something large is breathing. Slowly you make out a white wolf.
WOLF: hold out your hand to the wolf
HUSH: hush, and stay very still
LIGHT: light your lantern
GLOW: creep toward the red glow under the door
[4c] The guards take you for one of their own and march you inside.
FOLLOW: follow them, keeping in step
SHIELD: hide your face behind a shield
WATCH: offer to take the night watch by the ember
HOOD: pull the hood down low
[4d] The roof creaks under your feet. A snow owl lands beside you and stares.
OWL: ask the owl the way in
LATCH: lift the latch of the window
WALL: cling to the wall and inch along
HATCH: climb down through a hatch in the roof
[5] You find the ember in the hands of the thief: a boy king, shivering on his throne. The last fire in his castle has died, he says. Without the ember his people will freeze.
OFFER: offer to help him light a new fire
LISTEN: listen to his whole story
GIVE: give him your own warm cloak
WARN: warn him that the dragon is dying
[6a] He leads you to the great hearth. The chimney is packed with ice.
CLIMB: climb up and clear the ice
SPARK: strike a spark from flint
BOOK: search the old book of fires
PICK: break the ice with a pick
[6b] His mother and the dragon were friends once, he says. They lit this castle together every winter.
MUSIC: play the music his mother loved
LOCKET: ask to see the locket he is holding
KEY: take the key to her locked room
PLEDGE: pledge to save both the dragon and the castle
[6c] Nobody has been kind to him for a long time. He asks if he may come with you.
HELP: ask him to help you carry the ember
SMILE: smile and hold out your hand
WALK: walk beside him across the frozen hall
PACK: pack the ember in soft wool
[6d] The boy turns white. He never knew. He runs for the stairs with the ember.
KEEP: tell him to keep it close to his chest
LAMP: light the way with a lamp
ROPE: lower the ember to the courtyard on a rope
MARCH: order the snow guards to march ahead and clear the way
[7] The dragon lies in the courtyard, her eyes closing. The ember is down to a single red spark. The boy king looks at you.
COAX: coax the spark with slow, gentle breath
EQUAL: split it into two equal halves, one for her and one for the castle
QUICK: be quick and lay it on her tongue
MIX: mix it with the last ash from the castle hearth
[8a] The spark catches. Gold light runs through her scales, and the snow begins to melt.
BLAZE: light the castle hearth with one great blaze
JOIN: ask the boy king to join you in the valley
GAZE: gaze down as the valley turns green again
ZOOM: hold tight as she zooms into the clear sky (use the word exactly as "zoom")
[8b] Two fires wake at once: one in the dragon, one in the castle.
JEWEL: accept the red jewel the boy king gives you
ENJOY: enjoy the first warm feast in years
BRONZE: ring the bronze bell to tell both lands
HAZE: watch the winter haze lift from the hills
[8c] She swallows the spark. For a moment, nothing. Then she lifts her head and roars.
JUMP: jump onto her back and ride home
FROZEN: fly with her to thaw the frozen river
AMAZE: amaze the valley with the story of the boy king
COZY: sleep against her cozy side at last
[8d] The new flame burns blue and gold, like nothing anyone has seen.
DAZZLE: let it dazzle the whole night sky
TOPAZ: name it the topaz flame
JOY: shout for joy with the whole castle
WIZARD: send for the wizard who writes down wonders

## space
Title: The Silent Beacon. Want: relight the beacon that guides every ship home. Tone: quiet, vast, wondering.
[1] You are alone on the night watch when the beacon that guides every ship home goes dark. Twelve ships are still out there.
LOG: open the beacon's log and read its last message
CALL: call the missing ships
BAY: run to the launch bay
DIAL: turn the dial and listen for any signal
[2a] The last line in the log says: something is here. Below it is a row of strange symbols.
LOGIC: use logic to break the code
ODD: copy down the odd symbols
ADD: add up the numbers between them
FLAG: flag the message for the captain
[2b] One faint voice answers. They are drifting toward a field of ice.
AID: promise that aid is on its way
ICY: ask what the icy shapes look like
COOL: keep cool and ask for their position
GOLD: tell them to steer by the gold planet
[2c] The little scout ship Moth is still half repaired.
OIL: oil her stiff wing
COIL: fit a new power coil
LOAD: load the spare air tanks
FLY: fly her just as she is
[2d] Under the static there is a slow, deep knocking, over and over.
FOIL: wrap the aerial in foil to sharpen the sound
LAB: take the recording to the lab
DIG: dig through old recordings for a match
COLD: trace it to the cold side of a tiny moon
[3] The scout ship Moth carries you to the beacon, a tall lamp on a tiny moon. It is dark, and something enormous is wrapped around it.
SIDE: land on the far side, out of sight
TEST: test it with a flash of your lights
CLOSE: fly in close for a better look
FLOAT: cut the engine and float in
[4a] You step out into silence. The ground hums under your boots.
HATCH: open the hatch at the foot of the beacon
DUST: follow the long trail in the dust
WALL: feel your way along the beacon wall
LIGHT: switch on your helmet light
[4b] The shape flashes back with the very same pattern.
WAIT: wait and let it go first
BLUE: try a soft blue light
SHOW: show it a picture of your ship
HELLO: flash the code for hello
[4c] It is alive: a whale as big as a city, shimmering with stars. An old cable is caught around her tail.
TOUCH: touch her side very gently
CUT: cut the cable
GUIDE: guide the Moth in under her tail
HOLD: hold the cable still so it stops rubbing
[4d] You drift past an eye as big as a house. It turns to look at you.
HUSH: hush the radio
WIDE: open your arms wide to show you mean no harm
BOW: bow your head
SHADOW: drift back into the shadow of the beacon
[5] Now you understand. She is a star whale, and the beacon blinks in time with her lost calf's song. She has curled around it to keep it warm.
SING: sing the song back to her
FIND: promise to find her calf
WAVE: follow the faint sound wave from deep space
RADIO: radio the lost ships and ask what they have heard
[6a] She lifts her head and answers, so low that the Moth trembles.
HUM: hum along with her
PITCH: raise the pitch until it sounds like a calf
MUSIC: send her music out across the dark
SPEAK: speak to her through the ship's hull
[6b] Far beyond the beacon lies a ring of broken moons. A calf could be lost in there for years.
MAP: mark every echo on a map
PROBE: send a probe ahead
ROCKET: fire the spare rocket and go
COMET: follow the comet that passes through
[6c] The sound leads to a cracked moon. From inside comes a small, frightened cry.
KNOCK: knock gently on the rock
CLIMB: climb down into the crack
LAMP: lower a lamp on a line
PULL: pull the loose rocks away
[6d] A lost captain answers: something small has been following us, and it sounds sad.
TRACK: track their signal
KIND: ask them to be kind to it
SPEED: fly at full speed to meet them
HOME: ask them to lead it toward home
[7] There is the calf, small as a ship, tangled in a dead satellite. It shakes with fear whenever you come near.
EXACT: play the exact notes of its mother's song
QUICK: be quick and snip the wires
RELAX: dim your lights to help it relax
FIX: fix the satellite's arm so it swings open
[8a] The calf goes still, then sings back. Far away its mother rises, and the beacon shines free.
BLAZE: turn the beacon up to a full blaze
JOIN: join their song over the radio
GAZE: gaze as they swim away between the stars
DAZZLE: let twelve sets of ship lights dazzle you as they come home
[8b] The last wire snaps. The calf shoots out, loops around you and nudges your ship.
JET: race it to the beacon with your jet pack
ZIGZAG: zigzag home behind it
AMAZE: amaze twelve lost captains with the story
PRIZE: keep the snipped wire as your prize
[8c] The calf stops shaking. It leans against the Moth and falls asleep, free of the wires.
DOZE: let it doze while you tow it to its mother
BUZZ: buzz the station to say all is well
JOT: jot it all down in the log
HAZE: follow the silver haze of its mother's trail
[8d] The arm swings open and the calf slips free. Behind it the old satellite blinks awake: a second beacon.
ZONE: name this place the whale zone on every chart
JEWEL: watch it shine like a jewel in the dark
QUIZ: quiz the computer about who built it
FROZEN: guide the ships out of the frozen field by its light

## mystery
Title: The Bell That Walked. Want: find out how a huge bell vanished from a locked tower. Tone: clever, dry, full of real clues.
[1] On the town's birthday the great bell is gone from the clock tower. It weighs more than a car, and the tower door is still locked. You are the detective.
ALIBI: check the caretaker's alibi
CLAY: study the clay footprints on the stairs
OIL: sniff the oil spilled near the ropes
LADY: question the lady who heard a noise
[2a] The caretaker says he was at the bakery until midnight. His sleeves are covered in dust.
BAG: ask to see inside his bag
CALL: call the bakery to check his story
FOOL: tell him kindly that he does not fool you
DOG: see why his dog is growling at the cellar door
[2b] The footprints go up the stairs. None of them come down.
FOLD: fold paper over a print to copy its shape
GOLD: bag the gold thread caught on a nail
LID: lift the lid of a hatch in the floor
ODD: measure the odd, worn-down left boot
[2c] The drips of oil run to the middle of the floor and stop.
COIL: examine the fresh coil of rope
FALL: work out how far a bell would fall
LOGIC: use logic: if it never went out, it went down
DIAL: check what time the clock dial stopped
[2d] She heard a hammer, she says, deep under the street, at two in the morning.
COLD: feel for cold air between the stones
FOG: search the fog for wheel tracks
ALLY: make her your ally and lookout
OLD: borrow her old map of the town
[3] Every clue points down. In the tower cellar a cold draft blows from behind a heavy shelf.
TEST: tap and test the bricks for a hollow sound
CODE: try the town's birthday as a code on the lock
SLIDE: slide the shelf aside
FEEL: feel along the edge for a hidden catch
[4a] One brick sounds hollow. Behind it, steps lead down into the dark.
HOLE: shine your torch into the hole
WEB: notice the broken web: somebody passed today
DUST: check the dust for wheel marks
SHUT: wedge the door so it cannot shut
[4b] The lock clicks. Inside is a secret workshop, warm and empty.
HEAT: feel the heat of the stove to see how long they have been gone
BOWL: look at the two bowls on the table (use the word as "bowl")
COUCH: check the coat left on the couch
WHEEL: study the huge wooden wheel and its ropes
[4c] The shelf scrapes loudly. Far down the tunnel a lantern goes out, and somebody runs.
CHASE: chase the footsteps
WAIT: wait in silence until they think you have gone
SHOUT: shout that you only want to talk
HIDE: hide and see who comes back
[4d] A narrow passage opens and splits in two. Somewhere there is tapping.
FOLLOW: follow the tapping
LIGHT: head toward the faint light
ECHO: clap once and study the echo
GUIDE: unroll string to guide you back
[5] There hangs the bell, and beside it stands the old clock mender with a hammer. It has a crack, she says. If the mayor found out, it would be sold for scrap.
SOLVE: ask how she moved it, to solve the last puzzle
INSIDE: look inside the bell
RETURN: tell her it must return by noon
OFFER: offer to help her mend it
[6a] She smiles and shows you: a trapdoor under the bell, and a winch she built herself.
PULLEY: study the pulley that takes the weight
CRANK: turn the crank and feel it lift
MODEL: look at her little wooden model
TRICK: ask her to do the trick in reverse
[6b] Tiny words are carved inside, where nobody has looked for a hundred years.
POEM: read the poem aloud
NAME: look for a name
MARK: copy the maker's mark
KNEEL: kneel underneath to see the rest
[6c] She nods. But the party starts in two hours, and the crack is still there.
CLOCK: check the clock and count the minutes
PLAN: draw up a plan
TEAM: gather a team you can trust
MAYOR: find out when the mayor arrives
[6d] She hands you thick gloves. The metal must be glowing hot, so you do exactly as she says.
MELT: watch the bronze melt in the pot
PUMP: pump the bellows
STOKE: stoke the fire
HAMMER: pass her the small hammer
[7] Five minutes to noon. The bell is back in the tower, whole again. The mayor storms in and asks who took it.
EXPERT: say the mender is the one expert who could save it
QUIET: stay quiet and let the bell speak for itself
TEXT: show the mayor the text carved inside
FIX: tell the truth: it needed a fix, and it got one
[8a] The mayor looks at the mended crack for a long time. Then she gives the mender a key to the tower, for life.
JOIN: join the mender as her apprentice
BRONZE: polish the bronze until it shines
SEIZE: seize the rope and ring in noon
AMAZE: amaze the crowd by explaining the trick
[8b] The bell strikes twelve, clearer than anyone remembers. The mayor forgets to be angry.
GAZE: gaze up at the tower with the whole town
ENJOY: enjoy the party, case closed
JOT: jot the last line in your notebook
PUZZLE: open the next puzzle waiting in your letterbox
[8c] The mayor reads it twice. The bell was made by her own great-grandmother.
PLAZA: help her name the plaza after the bell maker
QUIZ: quiz her about her family
OBJECT: put the old hammer on show, the one object that explains it all
JOLLY: lead the crowd in a jolly birthday song
[8d] The mayor sighs, then laughs. She had guessed every rival town, and never a repair.
DOZEN: count the dozen strokes of noon beside her
BUZZ: listen to the news buzz around the square
JACKET: pin the detective's badge to your jacket
COZY: drink tea in the mender's cozy workshop

## spooky
Title: The Light at Nine. Want: help a ghost remember what she is waiting for. Tone: moonlit, gentle, a little sad, then warm. Never frightening; never describe a death.
[1] Every night at nine, a light crosses the windows of the empty house on the hill. Tonight it stops, and blinks at you three times.
FOG: walk up through the fog
DOG: take your brave old dog with you
CALL: call up to the window
OIL: fill your lantern with oil and signal back
[2a] A girl is walking beside you, grey as the fog. She is surprised that you can see her.
COLD: take her cold hand
BOO: ask if she is supposed to say boo
GLAD: tell her you are glad to meet her
LILY: pick her a white lily
[2b] Your dog wags at somebody who is not there, and trots off the path.
DIG: let the dog dig by the garden wall
BALL: throw back the ball that rolls out of the dark
ODD: follow the odd second set of paw prints
LOG: cross the stream on a log
[2c] Something whispers back: your own name.
BOLD: be bold and ask for its name
COAL: warm your lantern with a coal and go closer (use the word as "a glowing coal")
FLY: fly a paper bird up to the window
LOCAL: ask if it is the girl from the local story
[2d] The light answers with long and short flashes. It spells: help.
FLAG: wave a white flag to say you are coming
DAD: leave a note for Dad, then go
ADD: add up the flashes to find the next word
BAG: pack a bag with rope and candles
[3] A ghost girl named Elsie waits on the doorstep. She has forgotten something important, she says, and cannot leave until she finds it. The door opens by itself.
ATTIC: start in the attic
CLOSET: open the closet under the stairs
TABLE: go to the long table in the dining room
BED: look under her old bed
[4a] Paper moths stir in the attic. Something tall stands under a cloth.
DUST: wipe the dust from a trunk
CHEST: open the toy chest
SHEET: lift the sheet from the tall shape
LIGHT: hold your light up to the beams
[4b] The closet goes back much further than it should. The coats are whispering.
HAT: try on the tallest hat
WALL: knock on the back wall
TUG: tug the sleeve of the smallest coat
SHOE: pick up the single small shoe
[4c] The table is laid for a birthday. The candles have never been lit.
WISH: make a wish for Elsie
GUEST: read the guest cards
BOWL: look in the silver bowl
FLUTE: play the little flute beside a plate
[4d] Two yellow eyes look back at you. It is a ghost cat, and it starts to purr.
HUSH: hush, and let it come to you
FOLLOW: follow it straight through the curtain
TOUCH: let it touch its nose to your hand
DISH: find the dish with its name on
[5] Elsie remembers now. It was her birthday, and a storm came. Her little brother Tom ran out to find the cat. Did he ever get home? That is what she is waiting to know.
LETTER: look for a letter
VOICE: follow a small voice on the stairs
DIARY: open her diary
TOWN: ask at the town library, where a lamp still burns
[6a] There is a whole bundle, all addressed to Elsie. The handwriting grows neater every year.
STAMP: check the date on the newest stamp
OPEN: open the very last one
KEEP: keep them in order and read from the start
PAGE: find the page with a drawing on it
[6b] Laughter runs up the stairs: an old game of hide and seek, still going.
SEEK: call out that you are coming to seek
CREEP: creep up on tiptoe
KNOCK: knock on the wooden panel
PEEK: peek behind the curtain
[6c] The last page looks blank.
MOON: hold it up to the moon
LAMP: warm it gently over the lamp
PENCIL: rub a pencil softly across it
INK: look for dents where the ink has faded
[6d] The librarian brings out a photograph of an old man, smiling on this very hill.
NAME: ask his name
PHOTO: ask to borrow the photo
HOME: ask where his home was
SMILE: compare his smile with Elsie's
[7] Now you know. Tom got home safe. He grew old and happy, and every night at nine he set a light in the window so his sister could find her way. The clock strikes nine.
NEXT: tell Elsie everything that happened next
QUIET: sit with her in the quiet
BOX: give her the music box he mended for her
EXIT: walk her to the garden exit, where a small light is waiting
[8a] She laughs out loud, and the whole house seems to breathe out.
BLAZE: light every candle until the windows blaze
JOKE: tell her the joke Tom wrote in the margin
HAZE: wave as she fades into the morning haze
WALTZ: dance one slow waltz with her in the hall
[8b] Somebody small sits down on her other side. She does not need to turn her head to know.
DOZE: let the ghost cat doze in your lap
JOIN: watch them join hands
GAZE: gaze at the stars, all three of you
PUZZLE: help them finish the puzzle they left
[8c] It plays the birthday tune. One by one the candles light themselves.
JELLY: serve the birthday jelly at last
PRIZE: give her the prize for the longest game of hide and seek
ENJOY: enjoy a party one hundred years late
BREEZE: feel the breeze as she blows out the candles
[8d] A boy with a lantern is standing at the gate. Elsie starts to run.
ZERO: count down from ten to zero, as they always did
SEIZE: seize your own lantern and light the path
COZY: go home to your cozy bed, with one light still in the window
JOY: hear them both shout for joy

## everyday
Title: Captain. Want: get a lost dog back to his person. Tone: real, warm, rainy seaside town. No magic. The owner, Dan, is Deaf and uses ASL: treat that as ordinary and matter of fact, never as sad or as a problem to be pitied.
[1] On the way home in the rain you find a dog alone at the bus stop. His tag says CAPTAIN, but the phone number is worn away. He does not turn when you speak.
FOOD: offer him some food
LADY: ask the lady waiting for the bus
BAG: sit on your bag and let him come to you
DAD: phone your dad
[2a] He eats politely, then looks at your hands, not your face.
GOOD: tell him he is a good dog
BOY: ask the boy on the bike if he knows him
LOAF: buy a small loaf to share
OLD: look for a name on his old collar
[2b] She sees him every morning, she says, with a tall man in a yellow coat.
DAILY: ask which way they go on their daily walk
BAY: walk down to the bay to look
LOCAL: ask at the local shop
CALL: ask her to call if she sees the man
[2c] After a while he comes over, sits down and watches your hands.
DOG: let the dog sniff your sleeve
FOLD: fold your sweater into a dry bed
COLD: rub his cold ears dry
BALL: roll him a ball and see what he does
[2d] Dad comes with an umbrella and a big towel.
LOAD: load Captain into the back of the car
DIAL: dial the few digits you can read
ADD: add his photo to the lost pets page
FLAG: flag down the vet as she drives by
[3] The rain stops. Captain knows where he wants to go: he pulls you down to the ferry harbor. The last ferry comes in at seven.
BOAT: look in the boat shed
CAFE: ask in the harbor cafe
LIST: check the list of ferry passengers
GATE: wait beside the ferry gate
[4a] A yellow coat hangs on a hook in the boat shed, still wet.
HOLD: hold the sleeve down for Captain to sniff
LIGHT: switch on the light
WAIT: wait to see who comes for it
SHOUT: shout hello up the stairs
[4b] The waiter knows Captain at once. His owner always takes the window table, he says, and orders by pointing.
HOT: buy a hot chocolate and ask more
TWO: ask for a table for two, next to the window
SHOW: show him the tag
GUESS: guess which chair is his and look under it
[4c] One line says: Dan Costa, and dog. He went over to the island this morning. Captain must have missed the boat.
HOUSE: ask if anyone knows his house
WHO: ask who saw them this morning
CLUE: look for another clue in the list
DUE: check when his ferry is due back
[4d] The gatekeeper points to the sea. Captain's eyes follow her hand exactly.
BLUE: look out for the blue ferry
HUG: give Captain a hug while you wait
WATCH: watch what else his eyes follow
GUIDE: let Captain guide you along the pier
[5] You try something. You point at the ground, and Captain sits. You hold up a flat hand, and he stays. He knows signs, not spoken words. His owner must be Deaf. How will you get a message to him?
DRAW: draw a big poster he can see from the boat
SIGN: learn to sign the dog's name
VIDEO: make a video message
WRITE: write a note for the ticket window
[6a] The cafe lends you paper and every pen they have.
PAINT: paint Captain's name in huge letters
TAPE: tape it to the harbor wall
COPY: copy it for every lamp post
SMILE: draw his crooked smile
[6b] The librarian shows you the handshapes, one by one: C, A, P, T, A, I, N.
KEEP: keep going until your fingers remember
MIRROR: check your hands in the mirror
HELP: ask for the sign for help
BOOK: borrow the book of signs
[6c] Captain sits up straight, as if he knows he is on camera.
PHONE: prop the phone on a wall
SIMPLE: keep the message simple and add words on screen
FILM: film him by the ferry sign
LINK: send the link to the ferry crew
[6d] You want the note to be short and clear.
PLACE: say the exact place where you will be
MAP: draw a small map
KIND: end it with something kind
TICKET: write it on the back of a ticket
[7] Seven o'clock. The ferry docks, and the crowd pours off. At the back a tall man is searching every face. Captain starts to shake all over.
QUICK: be quick and take Captain to him
NEXT: go to the next gate, where the crowd is thin
BOX: stand on a box and wave both arms
EXIT: wait at the exit where everyone must pass
[8a] Captain reaches him first. Dan kneels and holds him, then looks up and signs thank you.
JOIN: join them for hot chocolate at the window table
ENJOY: enjoy the long walk home, the three of you
AMAZE: amaze him by spelling CAPTAIN on your fingers
PRIZE: let Captain choose you a prize: his second-best ball
[8b] There he is. Captain puts both paws on his coat. Dan spells his name for you: D, A, N.
JOT: jot down his number, in case Captain wanders again
DOZEN: learn a dozen new signs before dark
COZY: share a cozy corner of the cafe
ZIP: zip up your coat and walk them home
[8c] Dan sees your hands before anything else. He waves back with both of his.
JOKE: learn your first joke in sign
PIZZA: share a pizza on the harbor wall
BREEZE: sit in the sea breeze while Captain sleeps on your feet
GAZE: gaze at the lights coming on across the bay
[8d] He comes through last, and stops. Captain is sitting exactly where he should be, waiting.
JOG: jog along the sea wall with them both
SNOOZE: let Captain snooze on your feet while you talk with your hands
QUIZ: ask Dan to quiz you on your letters
HAZEL: meet them every Saturday under the hazel tree
