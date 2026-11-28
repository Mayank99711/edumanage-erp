import {HttpError} from '../../shared/errors.js';
// Intake is restricted to the first semester of a degree. Transfers and later
// semester promotion need a separate approved academic workflow.
export async function validateCollegeIntake(db,instituteId,sessionId,semesterId){
 const semester=await db.collegeSemester.findFirst({where:{id:semesterId,instituteId,sessionId,number:1,session:{active:true,closed:false}},include:{degree:true}});
 if(!semester)throw new HttpError(400,'INVALID_COLLEGE_SEMESTER','Select an available first semester in this institution and session');
 return semester;
}
export async function collegeIntakeOptions(db,instituteId,mode){
 if(mode!=='COLLEGE')return [];
 return db.collegeSemester.findMany({where:{instituteId,number:1,session:{active:true,closed:false}},select:{id:true,sessionId:true,number:true,degree:{select:{name:true,code:true}},startOn:true,endOn:true},orderBy:[{startOn:'desc'},{id:'asc'}]});
}
