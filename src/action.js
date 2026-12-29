// Some action values contain their own separator, for example a pet or a gear slot.
export function parseAction(value){
  const at=value.indexOf(':')
  return at<0?[value,undefined]:[value.slice(0,at),value.slice(at+1)]
}
