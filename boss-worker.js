import {compareRetries} from './boss-replay.js';

self.onmessage=({data:{profile,review}})=>{
  self.postMessage(compareRetries(profile,review));
};
