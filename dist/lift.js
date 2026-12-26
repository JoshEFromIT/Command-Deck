// Leaving the ground: no menu and no script, the lift field takes the weight and she rises.
import {liftOff} from './aero.js'
export function rise(p){
 p.landed=false;p.airborne=true;liftOff(p.air,true)
}
