import type {Rarity,Tag} from '../../domain/museums'
export type AdminCard={id:string;title:string;description:string;rarity:Rarity;imageUrl:string;tags:string[];question:string;options:{id:string;label:string}[];correctOption:string;explanation:string}
export type AdminMuseum={id:string;slug:string;revision:number;name:string;shortName:string;description:string;address:string;latitude:number;longitude:number;kind:'gallery'|'city'|'kremlin';website:string;accessNote:string;status:string;quests:{id:string;title:string;description:string}[];cards:AdminCard[]}
export type MuseumItem=Pick<AdminMuseum,'id'|'name'|'status'>
export type Library={assets:string[];tags:Tag[]}
export const STATUSES:Record<string,string>={draft:'Черновик',review:'На проверке',published:'Опубликован',archived:'Архив'}
