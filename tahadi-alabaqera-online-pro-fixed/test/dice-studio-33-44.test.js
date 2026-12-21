import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('dice studio retains the actual online game and equipped dice',()=>{
 const html=read('public/dice.html'),js=read('public/assets/js/instant-play-v33-12.js'),css=read('public/assets/css/theme-v34.css');
 for(const id of ['diceGoal','diceGoalFill','diceMyScore','die','dieOpp','roll','bank','players','winnerOverlay'])assert.equal([...html.matchAll(new RegExp('id="'+id+'"','g'))].length,1,id);
 for(const part of ['send("dice_roll")','send("dice_bank")','skinDie($("#die")','skinDie($("#dieOpp")','renderDiceLeaderboard','state.players[me()]?.score'])assert.ok(html.includes(part),part);
 for(const skin of ['dice-porcelain','dice-crystal','dice-obsidian'])assert.ok(html.includes('data-dice-lobby-skin="'+skin+'"'));
 assert.ok(html.includes('window.BS_DICE.mount(die)')); assert.ok(html.includes('window.BS_DICE.set(die, value)'));
 assert.ok(css.includes('body.game-dice #game .duel-pair .die.pro-die'));
 assert.ok(html.includes('instant-play-v33-12.js?v='+JSON.parse(read('package.json')).version+'-lobby4'));
});
