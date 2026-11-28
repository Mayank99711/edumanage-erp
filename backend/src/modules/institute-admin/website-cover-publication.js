// Must execute in the same serializable transaction as publication of the new cover.
export function competingCovers(instituteId,id){return {instituteId,id:{not:id},published:true,title:{startsWith:'Home:'}};}
export async function retireOtherCovers(tx,instituteId,id,audit){
 const where=competingCovers(instituteId,id);
 const rows=await tx.publicSection.findMany({where,select:{id:true}});
 for(const row of rows){const changed=await tx.publicSection.updateMany({where:{...where,id:row.id},data:{published:false}});if(changed.count!==1)throw Error('Concurrent cover publication; retry.');await audit(row.id);}
 return rows.length;
}

export function publishedGalleryScope(instituteId,id,expected){return {instituteId,id,published:true,title:expected.title,content:expected.content,displayOrder:expected.displayOrder};}
