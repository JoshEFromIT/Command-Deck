import {T,V,mesh,oval,pipe,finish,ink,ivory,silver,gold,amber,box,PI,tau} from './art.js'
export function tailoring(chest,arms,division,i){
 pipe(chest,division,[-.15,.456,-.085],[.15,.456,-.085],.011)
 for(let j of [-1,1]){
   pipe(chest,division,[.056*j,.526,.06],[.156*j,.455,.092],.011)
   pipe(chest,division,[.056*j,.526,-.06],[.156*j,.455,-.092],.011)
 }
 pipe(chest,ink,[0,.07,.113],[0,.51,.101],.005)
 pipe(chest,silver,[0,.174,.119],[0,.42,.139],.002)
 box(chest,amber,0,.043,.131,.062,.044,.01)
 box(chest,ink,-.074,.374,.123,.079,.05,.018)
 box(chest,silver,-.074,.382,.135,.062,.012,.005)
 for(let j=0;j<=i%3;j++)box(chest,division,-.094+.016*j,.362,.134,.009,.01,.004)
}
