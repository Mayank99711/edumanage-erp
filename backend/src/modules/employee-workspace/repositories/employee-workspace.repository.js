// Employee identity and role projection; callers must supply authenticated tenant context.
export function employeeWorkspaceRepository(db) {
  return {
    findActive(instituteId, membershipId, userId) {
      return db.employee.findFirst({where:{instituteId,membershipId,active:true,OR:[{branchId:null},{branch:{active:true}}],membership:{status:'ACTIVE',userId:userId,user:{status:'ACTIVE',emailVerifiedAt:{not:null}}}},select:{id:true,mediaKey:true,employeeCode:true,department:true,designation:true,joiningDate:true,branch:{select:{name:true}},membership:{select:{institute:{select:{name:true,mediaKey:true}},assignedRoles:{where:{instituteId,role:{active:true,instituteId}},select:{role:{select:{name:true,permissions:{select:{permission:{select:{code:true}}}}}}}}}}}});
    }
  };
}
