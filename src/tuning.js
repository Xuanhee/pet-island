// The parent panel writes the same numbers twice: into the child's save, and
// into the device settings. The device copy is a snapshot of the moment the
// parent pressed save, not a standing order, so reading it back on every tick
// would undo whatever the child earned in between. A wallet at 250 fell back to
// the stored 40 one second later, and experience never accumulated either.
//
// What the settings can carry is an *instruction*, so only a field the parent
// actually changed since the last read is applied. A field that merely differs
// from the save is stale and must be left alone.
export const tuningFields=['level','rewards','exp','coins','tickets']

export function createTuningSync(){
  let seen=null
  const pick=source=>{
    const values={}
    for(const name of tuningFields)values[name]=source[name]
    return values
  }
  return {
    // The parent's own write becomes the new baseline, so the next tick does
    // not read it back as a change and apply it over fresh earnings.
    note(values){seen=pick(values)},
    // Returns the fields the parent changed, or null when the settings hold no
    // instruction. The first read only records what is stored: at that point
    // the save is the truth, because one parent save wrote both copies.
    pull(state){
      if(!state||state.level==null)return null
      const next=pick(state),before=seen
      seen=next
      if(!before)return null
      const changed=tuningFields.filter(name=>before[name]!==next[name])
      if(!changed.length)return null
      return Object.fromEntries(changed.map(name=>[name,next[name]]))
    }
  }
}