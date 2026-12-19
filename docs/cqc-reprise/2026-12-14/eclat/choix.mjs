import {groups as onde} from '../onde/choix.mjs';
import {groups as flux} from '../flux/choix.mjs';

// Keep the costume order and stage assignments of the original action sheets.
const fox=onde.find(([name])=>name==='GRAY FOX');
const [, ...prototype]=flux.find(([name])=>name==='RAIDEN');
export const groups=[fox,['RAIDEN · Prototype',...prototype]];
