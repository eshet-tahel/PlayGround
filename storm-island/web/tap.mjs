// A second finger must work while the first controls the joystick.
export function bindTap(button,run){
 button.addEventListener('pointerdown',event=>{
  if(event.button!==0)return
  event.preventDefault()
  event.stopPropagation()
  run()
 })
 button.addEventListener('click',event=>{
  // Keyboard, assistive activation and explicit .click() have no pointer count.
  if(event.detail===0||typeof PointerEvent==='undefined')run()
  else event.preventDefault()
 })
}
