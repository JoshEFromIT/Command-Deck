// The controls, as the help page shows them: what to press, what it does, and the same on a
// gamepad. The tests compare this with the bindings in controls.js, so a new key that nobody
// wrote down here fails the build instead of leaving the help out of date.
export const manual=[
 {name:'Orders and display',rows:[
  ['Tab','Orders wheel: everything the ship can do, while time slows','D▶'],
  ['Q  R','Pages of the wheel','LB  RB'],['1–9','Give an order on the wheel'],
  ['I','Display: quiet, clear or full'],
  ['\\','Layout: full view, or clamshell with the helm below the picture'],
  ['Alt Enter','Full screen, and back'],
  ['Esc','Pause and settings','Menu']],
  notes:['Quiet shows an instrument only when it matters. Clear leaves the view alone. Full keeps everything up.']},
 {name:'At the helm',rows:[
  ['W A S D','Steer','Left stick'],
  ['Arrows','Look around, or drag the view','Right stick'],
  ['Q  R','Thrust down and up. Or slide the lever','LB  RB'],
  [',  .','Side thrusters: slide her left and right'],['; /','Thrusters up and down'],
  ['F','Let the stick work the thrusters. Again to steer','D▼'],
  ['Shift','Hold to burn past full thrust','LT'],['⌫','Full stop'],
  ['V','Bridge or exterior','View'],
  ['=  −','Move the camera in and out. Pinch or scroll does the same'],
  ['J','Charge the hyperdrive. Again to stand down','RS'],
  ['H','Flight control: every place you can go','A'],
  ['C','Fly to the planet'],['O','Dock or undock'],['N','Missions'],
  ['Y','Ship systems','Y'],['0','Go to the damage'],['B','Leave the chair','B']]},
 {name:'In the air',rows:[
  ['F','Hover, or fly on','D▼'],
  [',  .','Turn her in the hover. Rudder in flight','LT  RT'],
  ['E  Enter','Landing by steps: fly the next step','A'],
  ['G','Landing gear','X'],['K','Heat shield','D▲'],
  ['L','Hold this height and course','D◀'],
  ['U','Autoland. On the ground, climb to orbit'],
  ['T','Arm the weapons, or make them safe','RS']],
  notes:['The right trigger is the air brake in flight.']},
 {name:'Weapons over a planet',rows:[
  ['Space','Arm the weapons. Then hold for the beams','RT'],
  ['C','Guided missile. Hold for a salvo of eight','X'],['Z','Torpedo. Hold to load two or three warheads','LS'],
  ['B','Rail gun: goes straight through several buildings','B'],
  ['X','Lock on to the next building ahead','LT']],
  notes:['The mouse aims, and a click pins the aim. On a touch screen, tap what you want to hit, and drag while firing to sweep the beams. Beams held on one spot draw together and cut faster.','A city is warned when you arm. Firing where people still are takes a second press.']},
 {name:'In a fight',rows:[
  ['Space','Hold to fire','RT'],['Z','Heavy torpedo','LS'],
  ['X','Lock on. In a battle, next target','X'],
  ['P','Shield boost','D▲'],['F','Auto fire','D▼'],
  ['L','Battle: choose what to aim at','LT'],['K','Battle: decoys'],
  ['G','Battle: move shield power around the ship'],['U','Battle: send security to boarders'],
  ['T','Combat menu']],
  notes:['Change thrust by 40 points to throw off a missile and by 50 for a torpedo.']},
 {name:'On foot',rows:[
  ['W A S D','Walk. Or tap the floor to go there','Left stick'],
  ['Shift','Jog'],['E  Enter','Use what is in front of you','A'],
  ['M','Map of the deck','D◀'],['1–9','Pick a deck in the lift']],
  notes:['Return to the chair on the bridge to fly again.']}
]
// The same for fingers. It comes first where the game is played on a touch screen.
export const gestures=[
 ['Stick','Steers, and walks. It comes to your thumb wherever you set it down near the ring.'],
 ['Lever','Thrust. In the hover up climbs and down sinks, and she keeps her height when you let go. It falls into a notch every ten percent. Push it over the striped stop to charge the hyperdrive, and pull it back out to stand down.'],
 ['Tap','A place on the floor to walk there, a console to use it, a building to aim at it, a ship to lock on to it.'],
 ['Drag the view','Looks around. Pinch with two fingers to come closer or draw back.'],
 ['Orders','Tap to open the wheel, then tap an order or slide to it and let go. Or hold Orders, slide straight to the one you want and lift your finger.'],
 ['Beams','Fire while you hold. Slide your thumb without lifting it and the beams draw across the ground.'],
 ['Missile, Torpedo','Hold Missile for a salvo of eight. Hold Torpedo to load two or three warheads: they go when you let go.'],
 ['Thrusters','In open space choose Thrusters on the wheel and the stick slides her sideways, up and down.'],
 ['Clamshell','For a phone held upright or half folded: the picture above, the helm below. The key with two halves switches it on and off. Drag the hinge to where the phone folds.'],
 ['Second display','Pick a page beside it, or leave the choice to the ship. Drag across it to look around. Tap it for what belongs to the page. Tap the map to walk there.']
]
export const topics=[
 ['Entry','Follow the planet marker and fly straight at it. A shallow glide keeps the hull cool. The heat shield takes the worst of it but wears down.'],
 ['Thrusters','Small jets round the hull move her sideways, up and down without turning her. She is heavy: they take a moment to get her going and as long to stop her. A hard slide throws off a missile. You can see them fire from the outside view.'],
 ['Landing','Slow down close to the ground and the lift jets take hold. In the hover the stick slides her and the lever sets how fast she climbs or sinks. Let go of the lever and she keeps her height. The rings on the flight panel show the pad under you.'],
 ['Landing by steps','Over the mark, into line, gear, thirty metres, ten metres, touchdown. The crew flies each step when you say so, or you fly it by hand and it counts the same. The lever cannot take her below the step she is on. Land by steps works anywhere level, and on water. Autoland stops for the steps too; switch that off under Landing in the settings and it goes straight down.'],
 ['City and ground','Beams cut, missiles hole and set alight, a torpedo brings a tower down and three warheads in one take the block with it. Missiles and torpedoes climb over whatever stands in the way. Buildings fall on their neighbours, fuel stores go up in chains and old streets burn from house to house. The damage stays until you choose Rebuild the city on the tactical page of the orders wheel. The armoury makes a missile every two or three seconds and a torpedo every twenty-two.'],
 ['Collisions','She is hard but not solid. A house gives way, a block of flats slows her, and a tall tower stops her unless she comes in fast. Walls tear her plating, the ground breaks her back, and water takes the speed out of her: come in flat and she skips, nose down and she goes under. The shields take part of every blow. The crew climb over whatever is in the way; hold the dive for a second to overrule them, or switch Collision guard off under Pause. The lift field has cells of its own, so Hover gets you out of almost anything.'],
 ['Shot camera','The view rides along with a torpedo, stays to watch what it does and then comes back to you. Any input brings you back at once. Shot camera in settings: torpedoes only, every shot, or off.'],
 ['Damage board','While a city is under fire a small board counts the lives lost, the people evacuated, the buildings and the property. It goes when nothing more is being lost, and × puts it away. Press it, or Damage report on the tactical page of the orders wheel, for the whole account: what was lost of each kind, and what each weapon did.'],
 ['Leaving','Raise the lever to lift off. Fly on, pull up and keep the thrust on until the air is gone, or choose Climb to orbit.'],
 ['Weather','Each world has weather of its own, from fair to a storm, and it comes and goes by itself. Gusts push her about near the ground; the crew hold her against them, and Autoland copes with the worst of it. Lightning looks for towers and now and then finds the ship, and the shields take it. Fire spreads through dry woods, fastest downwind, and rain puts it out. Above the cloud the sun is always shining. Choose the weather and the time of day yourself under Pause.'],
 ['Water','Hover over the sea and lower her onto it. Push to dive and pull back to surface. The hull is safe to about 770 m. Hover lifts her off again.'],
 ['Star chart','Seven systems. Pick one and the drive is set for the next jump toward it. Some need two. Concord keeps the harbour at Vesper, and Haven has relays at Lyra and Halcyon. Skim Goliath to refill the shield cells.'],
 ['Concord','Fly at the harbour city. Past the outer mark you can bring her in by hand or let Autodock do it. Stay in the lane through the gate and keep the speed down. Then walk off through the Deck 01 airlock.'],
 ['Heat','A drive above 85 °C loses thrust. Boosted cooling brings it down but slows the shields.'],
 ['Damage','Pick a section in Systems to repair it with a spare. On foot, isolate the fault at its panel first for a stronger repair. Follow damage in settings sends the camera to new damage by itself.'],
 ['Compartments','Darken, seal, evacuate or vent any deck, or jettison a section. Orders that can kill ask twice. Power you save goes to shields and engines.'],
 ['Decks','01–06 bridge, lounge, engineering, science, shuttles, tactical. 07 operations, 08 promenade, 09 arboretum, 10 cabins, 11 medical and research, 12 recreation, 13 cargo, 14 the reactor.']
]
