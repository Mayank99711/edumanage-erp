export const MAX_PHOTOS=20;
export const MAX_BYTES=5*1024*1024;
export function photoFileError(file){return !file||!['image/jpeg','image/png'].includes(file.type)||file.size<=0||file.size>MAX_BYTES?'Choose a JPEG or PNG image up to 5 MB.':null;}
export function captionError(value){return !value.trim()||value.trim().length>200||/[\r\n|]/.test(value)?'Enter a caption up to 200 characters without line breaks or |.':null;}
export function serializePhotos(photos){return photos.map(p=>`${p.url} | ${p.caption.trim()}`).join('\n');}
export function mergePhoto(photos,photo,{cover=false,index=null}={}){if(cover)return [photo];if(index!==null){if(index<0||index>=photos.length)throw Error('Photo no longer exists.');return photos.map((p,i)=>i===index?photo:p);}if(photos.length>=MAX_PHOTOS)throw Error('Gallery section limit reached.');return [...photos,photo];}
export function suggestedCaption(name=''){return name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').replace(/[\r\n|]/g,' ').trim().slice(0,200)||'Institution photograph';}
