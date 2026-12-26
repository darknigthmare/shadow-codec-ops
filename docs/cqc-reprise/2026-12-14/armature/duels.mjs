import assert from 'node:assert/strict';
import {auditDuels} from '../controle-tenues/duels.mjs';
import {timings,rhythm,expected,totals} from './commandes.mjs';

// Each partition still chooses the opponent from the complete roster.
const args=process.argv.slice(2).map(Number);
const [start=0,stop=190]=args;
assert.ok([0,2].includes(args.length)&&[start,stop].every(Number.isInteger));
assert.ok(0<=start&&start<stop&&stop<=190);
await auditDuels({timings,catalog:'CQC_ARMATURE_ACTIONS',columns:1,rhythm,range:[start,stop],
  expected:args.length?totals(start,stop):expected});
