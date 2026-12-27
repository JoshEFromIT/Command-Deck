// Large things are built in small steps. Whatever builds one is a generator that stops between its
// parts. Here it goes on for about `ms`, so that the frames in the meantime still have their
// picture. Without a limit it is finished at once.
export function proceed(job,ms=Infinity){
 const end=performance.now()+ms;let step
 do step=job.next();while(!step.done&&performance.now()<end)
 return step
}
