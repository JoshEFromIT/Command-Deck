// What the districts of Concord do for a ship and her crew. The same command table as the
// ship's own stations (see duties.js): one entry per action named in districts.js.
import {stars,charted} from './stars.js'
import {stores} from './ship.js'
const wait=(s,key,sec)=>{const last=s.duty?.[key]??-999;if(s.t-last<sec)return Math.ceil(sec-(s.t-last));(s.duty??={})[key]=s.t;return 0}
export const services={
 transit:({menu})=>menu('transit'),citymap:({menu})=>menu('transit'),
 berths({s,p,sound}){sound('radio');s.say('Harbour guide · Berth 07 is yours, Captain. '+(s.frame.integrity<97?'The Foundry can see to that hull':stars[p.dest]?.hazard?'Mind '+p.dest+', the Observatory has a warning out':'Next car to anywhere leaves in a minute'),5)},
 trade({s,sound}){
  if(s.cells<20)return s.say('Trader · Come back with twenty fuel cells to spare')
  if(s.parts>=stores.parts)return s.say('Trader · Your lockers are full of spares already')
  s.cells-=20;s.parts++;sound('ok');s.say('Traded 20 fuel cells for a spare · '+s.parts+' of '+stores.parts,3)
 },
 provisions({s,sound}){if(s.hab.food>=99)return s.say('Pantries aboard are full');s.hab.food=Math.min(100,s.hab.food+30);s.hab.cheer(3);sound('ok');s.say('Fresh food sent to berth 07 · Stores '+Math.round(s.hab.food)+'%',3)},
 leave({s,sound}){const n=wait(s,'leave',180);if(n)return s.say('The last party is still ashore · '+n+' s');s.hab.cheer(16);s.hab.hour=(s.hab.hour+3)%24;sound('ok');s.say('Shore leave · Three hours pass, and nobody wants to come back',4)},
 starchart:({menu})=>menu('chart'),brief:({menu})=>menu('missions'),
 recruit({s,sound,inside}){
  const n=s.frame.enlist(),more=s.hab.welcome();if(!n&&!more)return s.say('Personnel · Your company is complete')
  inside.people.muster(s.frame);sound('radio');s.say([n&&n+' new crew',more&&more+' new residents'].filter(Boolean).join(' and ')+' report aboard · The names of the lost are on the wall',5)
 },
 review({s,sound}){sound('radio');const h=s.hab;s.say(h.dead>12?'The council wants to know why '+h.dead+' residents died in your care':h.morale>80?'The council is pleased · Your people speak well of you':'The council asks for patience, and for less smoke',5)},
 inspect({s,sound}){sound('ok');s.say('Survey runabout, slip four · Plating '+(68+Math.floor(s.hab.hour))+'% complete',4)},
 refit({s,sound,inside}){
  if(!s.refit())return s.say('Yard · Nothing on her we would change')
  inside.people.muster(s.frame);sound('weld');s.say('Full refit · Eight hours in the yard, and she is whole again',5)
 },
 spares({s,sound}){if(s.parts>=stores.parts&&s.missiles>=stores.missiles)return s.say('Yard stores · You are carrying all you can');s.parts=stores.parts;s.missiles=stores.missiles;sound('ok');s.say('Spares and missiles topped up',3)},
 admit({s,sound,inside}){const f=s.frame,n=f.wounded+s.hab.ill;if(!n)return s.say('Asclepia · We have beds, if you ever need them');f.wounded=0;s.hab.ill=0;s.hab.cheer(6);inside.people.muster(f);sound('ok');s.say(n+' patients taken in · They will be back at their posts within the day',5)},
 medstores({s,sound}){if(s.hab.meds>=99)return s.say('Your sickbay is fully stocked');s.hab.meds=100;s.filters=Math.max(s.filters,2);s.reserve=Math.max(s.reserve,stores.reserve);sound('ok');s.say('Medical stores and reserve air loaded',3)},
 wellness({s,sound}){s.hab.cheer(1);s.caffeine=Math.max(s.caffeine,20);sound('ok');s.say('Water, leaves, somebody laughing · You breathe out',4)},
 gaze({s,sound}){s.gazed=(s.gazed||0)+1;const k=charted[s.gazed%charted.length];sound('scan');s.say(k+' · '+stars[k].star+' · '+stars[k].note,6)},
 forecast({s,p,sound}){sound('radio');const odd=charted.filter(k=>stars[k].hazard),k=odd[((s.forecasts=(s.forecasts||0)+1))%odd.length];if(p.sky)p.sky.due=Math.max(p.sky.due,60);s.say('Star weather · '+k+' · '+stars[k].note,6)},
 publish({s,p,sound}){
  const n=p.visited?.size||0,fresh=n-(s.published||0);if(fresh<=0)return s.say('Observatory · Nothing new since last time. '+(n<charted.length?charted.length-n+' systems left to visit':'You have seen them all'),4)
  s.published=n;s.parts=Math.min(stores.parts,s.parts+fresh);s.cells=Math.min(stores.cells,s.cells+30*fresh);sound('ok');s.say('Survey data from '+fresh+(fresh>1?' systems':' system')+' · Paid in spares and fuel cells',5)
 }
}
