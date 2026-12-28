import {trainingMatch,duration,hz} from './training.js';

self.onmessage=({data:{profile,jobs}})=>{
  for(const {mode,presets} of jobs){
    const match=trainingMatch(profile,presets[0],mode);
    self.postMessage({presets,report:match.step(duration*hz)});
  }
};
