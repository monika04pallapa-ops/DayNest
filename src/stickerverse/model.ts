import { getLocalDateStr } from '../lib/dateUtils';
import type { Task } from '../types';
export const themes = [
 ['Snowy Paws & New Beginnings','#c9e5fa','Snowball Kitty|Cozy Whiskers|Cocoa Kitty|Snowy Pawprints|Little Snowcat|Midnight Meow|Frosty Friends|Sankranti Kitty|Dream Big Kitty|New Year Wishes|Snow Globe Kitty|Guardian of New Beginnings'],
 ['Little Hearts & Lovely Days','#f8c9dc','Heart Bunny|Teddy Hug|Love Letter|Rosebud|Pink Bow|Sweet Capybara|Friendship Bears|Heart Cake|Cupid Kitty|Lovebirds|Rose Crown|Eternal Heart Capybara'],
 ['Bloom & Colour','#d5eac0','Daisy|Tulip|Butterfly|Spring Frog|Ladybug|Rainbow|Blossom Bunny|Colour Splash|Flower Basket|Garden Kitty|Holi Bunny|Rainbow Blossom Bunny'],
 ['April Showers & Little Wonders','#c5d9f4','Umbrella|Cloud|Raindrop|Rain Boot|Puddle Duck|Little Frog|Raincoat Kitty|Rainbow|Earth Day Leaf|Cloud Bunny|Rainy Bear|Rainbow Rain Frog'],
 ['Ocean Dreams','#bde7e8','Baby Whale|Dolphin|Turtle|Jellyfish|Starfish|Shell|Ocean Kitty|Coral|Sea Bunny|Mother Whale|Pearl Shell|Pearl Princess Whale'],
 ['Sunshine & Sweet Treats','#f9e0a9','Ice Cream|Watermelon|Lemonade|Sunshine|Sunglasses|Mango|Beach Bear|Summer Kitty|Sandcastle|Sweet Sundae|Sun Bunny|Sunshine Capybara'],
 ['Little Picnic Adventures','#f4cbd0','Picnic Basket|Strawberry|Sandwich|Daisy|Little Bear|Jam Jar|Picnic Bunny|Gingham Bow|Tea Cup|Berry Cake|Picnic Kitty|Strawberry Picnic Bear'],
 ['Stars, Dreams & Togetherness','#d9cef8','Moon|Star|Planet|Cloud|Dream Kitty|Alien|Astronaut Cat|Friendship Bracelet|Tricolour Ribbon|Star Bunny|Galaxy Bear|Celestial Dream Kitty'],
 ['Enchanted Little Forest','#d4e5c4','Fox|Mushroom|Squirrel|Leaf|Acorn|Forest Flower|Woodland Bunny|Tiny Cottage|Forest Bear|Magic Mushroom|Autumn Kitty|Enchanted Forest Fox'],
 ['Spooky Little Magic','#f4cda9','Ghost|Black Cat|Pumpkin|Bat|Witch Hat|Candy|Potion|Moon Kitty|Ghost Bunny|Pumpkin Bear|Magic Broom|Moonlight Witch Kitty'],
 ['Cozy Lights & Gratitude','#e9d2ba','Cocoa|Sweater|Teddy|Book|Autumn Leaf|Tea|Reading Kitty|Candle|Warm Bunny|Fairy Lights|Cozy Bear|Golden Lantern Bear'],
 ['Winter Wishes & Christmas Magic','#d4e8f7','Penguin|Snowman|Reindeer|Christmas Tree|Gift|Snowflake|Winter Kitty|Gingerbread|Holiday Bunny|Christmas Bear|Snow Globe|Christmas Wish Penguin']
] as const;
export const milestones = [1,2,3,5,7,10,7,14,14,18,21,25];
export const streakIndices = [2,6,8,10];
export const rarity = (i:number) => i<6?'Common':i<9?'Rare':i<11?'Epic':'Legendary';
export const monthKey = () => getLocalDateStr().slice(0,7);
export const themeFor = (key:string) => themes[Number(key.slice(5,7))-1];
export const labelFor = (i:number) => `${milestones[i]} ${streakIndices.includes(i)?'consecutive productive':'productive'} day${milestones[i]===1?'':'s'}`;
export type Piece = {id:string; kind:'sticker'|'text'|'tape'|'doodle'; value:string; x:number;y:number;size:number;angle:number};
export type Art = {background:string; pieces:Piece[]};
export type Collection = {days:string[]; unlocked:number[]; art?:Art};
export type Store = Record<string,Collection>;
export const empty = ():Collection => ({days:[],unlocked:[]});
export const blank = ():Art => ({background:'#fff5e7',pieces:[]});
export function progress(days:string[]) { let longest=0, run=0, prev=''; for(const d of [...new Set(days)].sort()){const date=new Date(d+'T12:00:00');date.setDate(date.getDate()-1);run=getLocalDateStr(date)===prev?run+1:1;longest=Math.max(longest,run);prev=d;} return {count:new Set(days).size,longest}; }
export function observe(store:Store,tasks:Task[],today=getLocalDateStr()):Store {const key=today.slice(0,7), old=store[key]??empty(); const scheduled=tasks.filter(t=>t.due_date===today); if(!scheduled.length||!scheduled.every(t=>t.is_completed&&t.completed_at&&Number.isFinite(Date.parse(t.completed_at))&&getLocalDateStr(new Date(t.completed_at))<=today)||!scheduled.some(t=>t.completed_at&&getLocalDateStr(new Date(t.completed_at))===today))return store; const days=[...new Set([...old.days,today])];const p=progress(days);const unlocked=[...new Set([...old.unlocked,...milestones.flatMap((n,i)=>(streakIndices.includes(i)?p.longest:p.count)>=n?[i]:[])])];return {...store,[key]:{...old,days,unlocked}};}

// Recover eligible productive days from retained task records, including days
// when the Stickerverse page was not open. Never revoke existing rewards.
export function recoverRewards(store: Store, tasks: Task[], today = getLocalDateStr()): Store {
  const dates = [...new Set(tasks.map(t => t.due_date).filter((d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= today))].sort();
  return dates.reduce((state, day) => observe(state, tasks, day), store);
}
