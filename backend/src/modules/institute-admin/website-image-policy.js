export const WEBSITE_IMAGE_LIMIT = 5 * 1024 * 1024;
export function websiteImageFormat(bytes){
 if(!Buffer.isBuffer(bytes)||bytes.length<12||bytes.length>WEBSITE_IMAGE_LIMIT)return null;
 if(bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff&&bytes.at(-2)===0xff&&bytes.at(-1)===0xd9)return 'jpg';
 if(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&bytes.subarray(12,16).toString()==='IHDR')return 'png';
 return null;
}
export const websiteImageFolder = instituteId => {
 if(typeof instituteId!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(instituteId))throw new Error('Invalid institution ID');
 return `edumanage/website-public/${instituteId}`;
};
export function publishedCover(sections=[]){
 for(const row of sections){if(row.published!==true||!row.title?.startsWith('Home:'))continue;
 const [url,...caption]=row.content.split('|');if(websiteContentError('Home',row.content)===null)return {url:url.trim(),caption:caption.join('|').trim()};}
 return null;
}
import {websiteContentError} from './website-policy.js';
