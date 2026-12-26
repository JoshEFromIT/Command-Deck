// What each station on the larger decks does. One entry per action name in the deck plans, so a
// new station is a row in floors.js and a function here; game.js only looks the name up.
import {line} from './company.js'
import {services} from './services.js'
export const scenes=['Room lights','Shore at dusk','High meadow','Northern ice','Red canyon']
const wait=(s,key,sec)=>{const last=s.duty?.[key]??-99;if(s.t-last<sec)return Math.ceil(sec-(s.t-last));(s.duty??={})[key]=s.t;return 0}
const creatures=['Drifters pulse in time with the ship’s engines. Nobody has worked out how they hear them.','The reef closes at 21:00 ship time, light or no light.','Vent worms from Caldera. They live at 380 °C and dislike being looked at.','The shoal has learned to follow the lunch rota.']
export const duties={...services,
 chat({s,p,o,sound}){sound('ok');s.say(o.who.name+' · '+line(o.who,s,p.deck),5)},
 status:({menu})=>menu('compartments'),compartments:({menu})=>menu('compartments'),hullview:({menu})=>menu('structure'),
 log:({menu})=>menu('log'),notices:({menu})=>menu('notices'),corestate:({menu,p})=>{menu('systems');p.channel='drive'},
 show({s,sound}){const n=wait(s,'show',90);if(n)return s.say('The next performance begins in '+n+' s');s.hab.cheer(7);s.hab.show=s.t;sound('radio');s.say('Tidal Light · The house lights go down',4)},
 livery({act}){act('livery')},
 harvest({s,sound}){const n=wait(s,'harvest',60);if(n)return s.say('Trays reseeded · Ready in '+n+' s');s.hab.food=Math.min(100,s.hab.food+9);s.hab.harvest++;s.hab.cheer(2);sound('ok');s.say('Greens picked · Food stores '+Math.round(s.hab.food)+'%',3)},
 rest({s,sound}){if(s.alert)return s.say('Nobody sleeps through a red alert');s.hab.hour=(s.hab.hour+2)%24;s.caffeine=Math.max(s.caffeine,30);sound('ok');s.say('Two hours pass · You feel rested',3)},
 treat({s,sound}){const f=s.frame;if(!f.wounded&&!s.hab.ill)return s.say('Beds are empty · Nobody to treat');if(s.hab.meds<4)return s.say('Medical stores are empty · Resupply in port');const n=wait(s,'treat',12);if(n)return s.say('Team is still working · '+n+' s');const k=Math.min(12,f.wounded);f.wounded-=k;for(let i=0;i<k;i++)f.post();s.hab.ill=Math.max(0,s.hab.ill-6);s.hab.meds-=4;sound('scan');s.say(k?k+' back on their feet · '+f.wounded+' still in care':'Residents treated',3.4)},
 specimen({s,sound}){s.study=(s.study??-1)+1;sound('scan');s.say(creatures[s.study%creatures.length],5)},
 workout({s,sound}){s.caffeine=Math.max(s.caffeine,45);s.hab.cheer(1);sound('ok');s.say('Five kilometres · You can walk faster for a while',3)},
 scene({s,sound}){s.hab.scene=((s.hab.scene??1)+1)%scenes.length;sound('ok');s.say(scenes[s.hab.scene],2.4)},
 hold({s,p,sound}){p.hold=!p.hold;sound('lift');s.say(p.hold?'Cargo doors opening · Pressure field holding':'Cargo doors closing',3)},
 crane({s,sound}){if(s.hab.crane&&s.t-s.hab.crane.t<26)return s.say('Crane is moving a load');s.hab.crane={t:s.t};sound('lift');s.say('Crane under way · Keep clear of the yellow lines',3)},
 restock({s}){s.say('Food '+Math.round(s.hab.food)+'% · Medical '+Math.round(s.hab.meds)+'% · '+s.parts+' spares · '+s.missiles+' missiles',4)},
 craft({s,sound}){if(s.parts>=8)return s.say('Spares locker is full');if(s.cells<12)return s.say('Not enough fuel cells');const n=wait(s,'craft',20);if(n)return s.say('Printer is running · '+n+' s');s.cells-=12;s.parts++;sound('weld');s.say('Spare part made · '+s.parts+' aboard',3)},
 core({s}){if(!s.core)return s.say(s.ejected?'The reactor is already gone':'Reactor stable · Ejection locked out');s.ejectCore()}
}
