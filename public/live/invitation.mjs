import {socket} from './transport.mjs'
let watch=null,identity=null,invited=false
function mark(){
  const link=document.querySelector('#live-invite')
  if(link){
    link.textContent=invited?'LIVE · Jetzt der Klasse beitreten':'Klassenarena LIVE'
    link.classList.toggle('primary',invited)
  }
}
export function invitation(user){
 const token=user?.role==='pupil'&&document.querySelector('#live-invite')?user.token:null
 if(token!==identity){
   watch?.close();watch=null;identity=token;invited=false
   if(token){
     watch=socket(token,msg=>{
       if(msg.state&&identity===token){
         invited=['lobby','play','pause'].includes(msg.state.phase)
         mark()
       }
     },()=>{invited=false;mark()})
   }
 }
 mark()
}
